// Package sshserver implements an embedded pure-Go Git SSH server for refweir.dev.
// It authenticates Git clients against public keys enrolled in SQLite and trusted
// SSH Certificate Authorities, executing Git transport commands in bare repositories.
package sshserver

import (
	"bytes"
	"context"
	"crypto/ed25519"
	"crypto/rand"
	"encoding/json"
	"encoding/pem"
	"errors"
	"fmt"
	"io"
	"net"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"sync"
	"time"

	"golang.org/x/crypto/ssh"
	"refweir.dev/internal/audit"
	"refweir.dev/internal/gitstore"
	"refweir.dev/internal/metrics"
	"refweir.dev/internal/store"
)

// Server is an embedded Git SSH server.
type Server struct {
	addr        string
	store       *store.DB
	git         *gitstore.Store
	hostKeyPath string
	listener    net.Listener
	sshConfig   *ssh.ServerConfig
	quit        chan struct{}
	wg          sync.WaitGroup
	sem         chan struct{}
	onPushHook  func(ctx context.Context, repoID, ownerSlug, repoName string)
}

// SetPushHook registers a callback invoked after a successful git-receive-pack push over SSH.
func (s *Server) SetPushHook(hook func(ctx context.Context, repoID, ownerSlug, repoName string)) {
	s.onPushHook = hook
}

// New constructs an embedded SSH server.
func New(addr string, db *store.DB, git *gitstore.Store, hostKeyPath string) (*Server, error) {
	s := &Server{
		addr:        addr,
		store:       db,
		git:         git,
		hostKeyPath: hostKeyPath,
		quit:        make(chan struct{}),
		sem:         make(chan struct{}, 64),
	}

	signer, err := s.getOrCreateHostKey()
	if err != nil {
		return nil, fmt.Errorf("ssh: load host key: %w", err)
	}

	config := &ssh.ServerConfig{
		PublicKeyCallback: func(conn ssh.ConnMetadata, key ssh.PublicKey) (*ssh.Permissions, error) {
			fingerprint := ssh.FingerprintSHA256(key)
			ctx := context.Background()

			// 1. Look up user by public key fingerprint
			sshKey, user, err := s.store.GetSSHKeyByFingerprint(ctx, fingerprint)
			if err == nil {
				if user.Status == "suspended" {
					return nil, errors.New("ssh: user account suspended")
				}
				return &ssh.Permissions{
					Extensions: map[string]string{
						"user_id":     user.ID,
						"user_email":  user.Email,
						"key_id":      sshKey.ID,
						"fingerprint": fingerprint,
					},
				}, nil
			}

			// 1b. Look up deploy key by public key fingerprint
			deployKey, depRepo, err := s.store.GetDeployKeyByFingerprint(ctx, fingerprint)
			if err == nil {
				return &ssh.Permissions{
					Extensions: map[string]string{
						"deploy_key_id": deployKey.ID,
						"repo_id":       depRepo.ID,
						"read_only":     fmt.Sprintf("%t", deployKey.ReadOnly),
						"fingerprint":   fingerprint,
					},
				}, nil
			}

			// 2. Check trusted SSH Certificate Authorities
			// If key is an OpenSSH certificate, check against enrolled CAs with cryptographic verification
			cert, ok := key.(*ssh.Certificate)
			if ok && cert != nil {
				if cert.CertType != ssh.UserCert {
					return nil, fmt.Errorf("ssh: certificate is not a user cert (type %d)", cert.CertType)
				}
				caFingerprint := ssh.FingerprintSHA256(cert.SignatureKey)
				caList, caErr := s.store.ListAllSSHCAs(ctx)
				if caErr == nil {
					for _, ca := range caList {
						if strings.TrimSpace(ca.Fingerprint) == caFingerprint {
							checker := &ssh.CertChecker{
								IsUserAuthority: func(auth ssh.PublicKey) bool {
									return bytes.Equal(auth.Marshal(), cert.SignatureKey.Marshal())
								},
							}
							principal := conn.User()
							if len(cert.ValidPrincipals) > 0 {
								// If connecting as standard 'git' transport user, select the certificate's principal
								if principal == "git" || principal == "" {
									principal = cert.ValidPrincipals[0]
								}
							}
							if err := checker.CheckCert(principal, cert); err != nil {
								return nil, fmt.Errorf("ssh: certificate verification failed: %w", err)
							}
							return &ssh.Permissions{
								Extensions: map[string]string{
									"user_id":     "ca_user_" + principal,
									"user_email":  principal,
									"fingerprint": caFingerprint,
								},
							}, nil
						}
					}
				}
			}

			return nil, fmt.Errorf("ssh: unauthorized key %s", fingerprint)
		},
		Config: ssh.Config{
			Ciphers: []string{
				"chacha20-poly1305@openssh.com",
				"aes128-gcm@openssh.com",
				"aes256-gcm@openssh.com",
				"aes128-ctr",
				"aes192-ctr",
				"aes256-ctr",
			},
			KeyExchanges: []string{
				"curve25519-sha256",
				"curve25519-sha256@libssh.org",
				"ecdh-sha2-nistp256",
				"ecdh-sha2-nistp384",
				"ecdh-sha2-nistp521",
				"diffie-hellman-group14-sha256",
			},
			MACs: []string{
				"hmac-sha2-256-etm@openssh.com",
				"hmac-sha2-512-etm@openssh.com",
				"hmac-sha2-256",
				"hmac-sha2-512",
			},
		},
		ServerVersion: "SSH-2.0-refweir.dev",
	}
	config.AddHostKey(signer)
	s.sshConfig = config

	return s, nil
}

// Start begins accepting Git SSH connections in the background.
func (s *Server) Start() error {
	l, err := net.Listen("tcp", s.addr)
	if err != nil {
		return fmt.Errorf("ssh: listen %s: %w", s.addr, err)
	}
	s.listener = l

	s.wg.Add(1)
	go s.acceptLoop()
	return nil
}

// Addr returns the listener address.
func (s *Server) Addr() net.Addr {
	if s.listener != nil {
		return s.listener.Addr()
	}
	return nil
}

// Close stops the SSH listener and waits for active connections.
func (s *Server) Close() error {
	close(s.quit)
	if s.listener != nil {
		_ = s.listener.Close()
	}
	s.wg.Wait()
	return nil
}

func (s *Server) acceptLoop() {
	defer s.wg.Done()
	for {
		conn, err := s.listener.Accept()
		if err != nil {
			select {
			case <-s.quit:
				return
			default:
				continue
			}
		}

		s.wg.Add(1)
		go func(c net.Conn) {
			defer s.wg.Done()
			s.handleConn(c)
		}(conn)
	}
}

func (s *Server) handleConn(netConn net.Conn) {
	defer netConn.Close()

	if tc, ok := netConn.(*net.TCPConn); ok {
		_ = tc.SetKeepAlive(true)
		_ = tc.SetKeepAlivePeriod(30 * time.Second)
	}

	// Enforce 30s handshake deadline to prevent unauthenticated resource exhaustion
	_ = netConn.SetDeadline(time.Now().Add(30 * time.Second))
	sshConn, chans, reqs, err := ssh.NewServerConn(netConn, s.sshConfig)
	if err != nil {
		return
	}
	// Reset deadline for streaming Git sessions
	_ = netConn.SetDeadline(time.Time{})
	defer sshConn.Close()

	go ssh.DiscardRequests(reqs)

	for newChannel := range chans {
		if newChannel.ChannelType() != "session" {
			_ = newChannel.Reject(ssh.UnknownChannelType, "only session channels supported")
			continue
		}

		channel, requests, err := newChannel.Accept()
		if err != nil {
			return
		}

		go s.handleSession(sshConn, channel, requests)
	}
}

func (s *Server) handleSession(conn *ssh.ServerConn, channel ssh.Channel, requests <-chan *ssh.Request) {
	defer channel.Close()

	var gitProtocol string
	for req := range requests {
		switch req.Type {
		case "env":
			var envReq struct {
				Name  string
				Value string
			}
			if err := ssh.Unmarshal(req.Payload, &envReq); err == nil {
				if envReq.Name == "GIT_PROTOCOL" {
					gitProtocol = envReq.Value
				}
				_ = req.Reply(true, nil)
			} else {
				_ = req.Reply(false, nil)
			}
		case "exec":
			var payload struct {
				Command string
			}
			if err := ssh.Unmarshal(req.Payload, &payload); err != nil {
				_ = req.Reply(false, nil)
				return
			}
			_ = req.Reply(true, nil)
			s.executeGitCommand(conn, channel, payload.Command, gitProtocol)
			return

		default:
			_ = req.Reply(false, nil)
		}
	}
}

func (s *Server) executeGitCommand(conn *ssh.ServerConn, channel ssh.Channel, rawCmd string, gitProtocol string) {
	sessionCtx, cancel := context.WithCancel(context.Background())
	defer cancel()

	parts := strings.Fields(rawCmd)
	if len(parts) < 2 {
		fmt.Fprintf(channel.Stderr(), "refweir.dev: invalid git command %q\n", rawCmd)
		sendExitStatus(channel, 1)
		return
	}

	subCmd := parts[0]
	repoPath := strings.Trim(parts[1], "'\"")
	repoPath = strings.TrimPrefix(repoPath, "/")
	repoPath = strings.TrimSuffix(repoPath, ".git")

	pathParts := strings.Split(repoPath, "/")
	if len(pathParts) != 2 {
		fmt.Fprintf(channel.Stderr(), "refweir.dev: invalid repository path %q\n", repoPath)
		sendExitStatus(channel, 1)
		return
	}
	ownerSlug, repoName := pathParts[0], pathParts[1]

	isReceive := subCmd == "git-receive-pack"
	isUpload := subCmd == "git-upload-pack"
	if !isReceive && !isUpload {
		fmt.Fprintf(channel.Stderr(), "refweir.dev: unsupported command %q\n", subCmd)
		sendExitStatus(channel, 1)
		return
	}

	ctx := context.Background()
	repo, err := s.store.GetRepo(ctx, ownerSlug, repoName)
	if err != nil {
		fmt.Fprintf(channel.Stderr(), "refweir.dev: repository %s/%s not found\n", ownerSlug, repoName)
		sendExitStatus(channel, 1)
		return
	}

	if isReceive && repo.Archived {
		fmt.Fprintf(channel.Stderr(), "refweir.dev: repository %s/%s is archived and read-only\n", ownerSlug, repoName)
		sendExitStatus(channel, 1)
		return
	}

	userID := conn.Permissions.Extensions["user_id"]
	deployKeyID := conn.Permissions.Extensions["deploy_key_id"]
	if deployKeyID != "" {
		userID = "deploy_key:" + deployKeyID
		boundRepoID := conn.Permissions.Extensions["repo_id"]
		if boundRepoID != repo.ID {
			fmt.Fprintf(channel.Stderr(), "refweir.dev: deploy key is not authorized for repository %s/%s\n", ownerSlug, repoName)
			sendExitStatus(channel, 1)
			return
		}
		if isReceive && conn.Permissions.Extensions["read_only"] == "true" {
			fmt.Fprintf(channel.Stderr(), "refweir.dev: deploy key does not have write access to repository %s/%s\n", ownerSlug, repoName)
			sendExitStatus(channel, 1)
			return
		}
		_ = s.store.TouchDeployKey(ctx, deployKeyID)
	} else {
		allowed, err := s.store.CheckRepoAccess(ctx, repo, userID, isReceive)
		if err != nil || !allowed {
			fmt.Fprintf(channel.Stderr(), "refweir.dev: access denied to %s/%s\n", ownerSlug, repoName)
			sendExitStatus(channel, 1)
			return
		}
	}

	targetDir := filepath.Join(s.git.Root(), ownerSlug, repoName+".git")
	if isReceive {
		_ = gitstore.EnsureHooks(targetDir)
		actor := conn.Permissions.Extensions["user_email"]
		actorType := "user"
		if deployKeyID != "" {
			actor = "deploy_key:" + deployKeyID
			actorType = "deploy_key"
		}
		_ = audit.Log(audit.Event{
			Actor:     actor,
			ActorType: actorType,
			Action:    "git.ssh_push",
			Resource:  ownerSlug + "/" + repoName,
			ClientIP:  conn.RemoteAddr().String(),
			Severity:  audit.SeverityInfo,
			Details:   "Incoming SSH git push transfer",
		})
	}

	metrics.DefaultRegistry.IncGitTransfers()

	select {
	case s.sem <- struct{}{}:
		defer func() { <-s.sem }()
	default:
		fmt.Fprintf(channel.Stderr(), "refweir.dev: server busy: git concurrency limit reached\n")
		sendExitStatus(channel, 1)
		return
	}

	cmd := exec.CommandContext(sessionCtx, subCmd, targetDir) // #nosec G204 -- git subprocess invoked with repository-scoped, validated paths
	cmd.Dir = targetDir
	env := append(os.Environ(),
		"GIT_PROJECT_ROOT="+s.git.Root(),
		"REMOTE_USER="+userID,
		"SSH_CONNECTION="+conn.RemoteAddr().String(),
	)
	if gitProtocol != "" {
		env = append(env, "GIT_PROTOCOL="+gitProtocol)
	}
	if refweirdPath := os.Getenv("REFWEIRD_PATH"); refweirdPath != "" {
		env = append(env, "REFWEIRD_PATH="+refweirdPath)
	}
	if repo.ID != "" && s.store != nil {
		if rulesets, err := s.store.ListRulesets(sessionCtx, repo.ID); err == nil && len(rulesets) > 0 {
			if rsBytes, err := json.Marshal(rulesets); err == nil {
				env = append(env, "REFWEIR_RULESETS_JSON="+string(rsBytes))
			}
		}
		if repo.DefaultBranch != "" {
			env = append(env, "REFWEIR_DEFAULT_BRANCH="+repo.DefaultBranch)
		}
	}
	cmd.Env = env

	stdin, err := cmd.StdinPipe()
	if err != nil {
		fmt.Fprintf(channel.Stderr(), "refweir.dev: stdin error: %v\n", err)
		sendExitStatus(channel, 1)
		return
	}
	stdout, err := cmd.StdoutPipe()
	if err != nil {
		_ = stdin.Close()
		fmt.Fprintf(channel.Stderr(), "refweir.dev: stdout error: %v\n", err)
		sendExitStatus(channel, 1)
		return
	}
	cmd.Stderr = channel.Stderr()

	if err := cmd.Start(); err != nil {
		_ = stdin.Close()
		_ = stdout.Close()
		fmt.Fprintf(channel.Stderr(), "refweir.dev: failed to start %s: %v\n", subCmd, err)
		sendExitStatus(channel, 1)
		return
	}

	copyDone := make(chan struct{})
	go func() {
		defer close(copyDone)
		_, _ = io.Copy(stdin, channel)
		_ = stdin.Close()
	}()

	_, _ = io.Copy(channel, stdout)
	_ = stdout.Close()
	<-copyDone

	waitErr := cmd.Wait()

	exitCode := 0
	if waitErr != nil {
		if exitErr, ok := waitErr.(*exec.ExitError); ok {
			exitCode = exitErr.ExitCode()
		} else {
			exitCode = 1
		}
	}
	if isReceive && exitCode == 0 && s.onPushHook != nil {
		s.onPushHook(sessionCtx, repo.ID, ownerSlug, repoName)
	}
	sendExitStatus(channel, exitCode)
}

func sendExitStatus(channel ssh.Channel, status int) {
	var payload struct {
		ExitStatus uint32
	}
	payload.ExitStatus = uint32(status) // #nosec G115 -- value is a non-negative length or timestamp bounded by its source
	_, _ = channel.SendRequest("exit-status", false, ssh.Marshal(payload))
}

func (s *Server) getOrCreateHostKey() (ssh.Signer, error) {
	if s.hostKeyPath != "" {
		if data, err := os.ReadFile(s.hostKeyPath); err == nil {
			return ssh.ParsePrivateKey(data)
		}
	}

	// Generate ephemeral/persisted Ed25519 host key
	_, priv, err := ed25519.GenerateKey(rand.Reader)
	if err != nil {
		return nil, err
	}

	bytes, err := ssh.MarshalPrivateKey(priv, "")
	if err != nil {
		return nil, err
	}

	if s.hostKeyPath != "" {
		_ = os.MkdirAll(filepath.Dir(s.hostKeyPath), 0700)
		pemBlock := pem.EncodeToMemory(bytes)
		_ = os.WriteFile(s.hostKeyPath, pemBlock, 0600)
	}

	return ssh.NewSignerFromKey(priv)
}
