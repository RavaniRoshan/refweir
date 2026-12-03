// Package gittransport implements authenticated Git Smart-HTTP transfer protocols
// (upload-pack, receive-pack) for refweir.dev repositories.
package gittransport

import (
	"bufio"
	"bytes"
	"context"
	"crypto/ed25519"
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"strconv"
	"strings"
	"sync"
	"time"

	"refweir.dev/internal/audit"
	"refweir.dev/internal/auth"
	"refweir.dev/internal/gitlfs"
	"refweir.dev/internal/gitstore"
	"refweir.dev/internal/metrics"
	"refweir.dev/internal/store"
	"refweir.dev/pkg/agentlease"
)

// Server implements authenticated Git Smart HTTP transport for refweir.dev repositories.
// It maps /{owner}/{repo}.git and /{owner}/{repo} to bare git repositories in gitstore,
// authenticates callers against SQLite credentials (API keys and access tokens),
// verifies repository permissions (read vs write), and delegates packfile streaming
// to the official git-http-backend.
type Server struct {
	store       *store.DB
	git         *gitstore.Store
	lfs         *gitlfs.Server
	backendPath string
	sem         chan struct{}
	leaseSecret []byte
	leasePubKey ed25519.PublicKey
	onPushHook  func(ctx context.Context, repoID, ownerSlug, repoName string)

	// cfgMu guards leasePubKey and onPushHook, which are set at boot but read
	// from request handlers while the server is already serving.
	cfgMu sync.RWMutex
}

// SetPushHook registers a callback invoked after a successful git-receive-pack push.
func (s *Server) SetPushHook(hook func(ctx context.Context, repoID, ownerSlug, repoName string)) {
	s.cfgMu.Lock()
	defer s.cfgMu.Unlock()
	s.onPushHook = hook
}

// SetLeasePublicKey sets the Ed25519 public key used to verify asymmetric capability leases.
func (s *Server) SetLeasePublicKey(pub ed25519.PublicKey) {
	s.cfgMu.Lock()
	defer s.cfgMu.Unlock()
	s.leasePubKey = pub
}

// NewServer returns an initialized Git Smart HTTP transport Server.
func NewServer(store *store.DB, git *gitstore.Store, lfs ...*gitlfs.Server) *Server {
	var lfsServer *gitlfs.Server
	if len(lfs) > 0 {
		lfsServer = lfs[0]
	}
	return &Server{
		store:       store,
		git:         git,
		lfs:         lfsServer,
		backendPath: findGitBackend(),
		sem:         make(chan struct{}, 64),
	}
}

// SetLeaseSecret sets the signing secret used to verify agent capability leases.
func (s *Server) SetLeaseSecret(secret []byte) {
	s.leaseSecret = secret
}

// SetLFS sets the Git LFS server instance.
func (s *Server) SetLFS(lfs *gitlfs.Server) {
	s.lfs = lfs
}

func findGitBackend() string {
	out, err := exec.Command("git", "--exec-path").Output()
	if err == nil {
		p := filepath.Join(strings.TrimSpace(string(out)), "git-http-backend")
		if _, err := os.Stat(p); err == nil {
			return p
		}
	}
	for _, candidate := range []string{
		"/usr/lib/git-core/git-http-backend",
		"/usr/libexec/git-core/git-http-backend",
		"/usr/local/libexec/git-core/git-http-backend",
	} {
		if _, err := os.Stat(candidate); err == nil {
			return candidate
		}
	}
	return "git-http-backend"
}

func (s *Server) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	clean := strings.Trim(r.URL.Path, "/")
	parts := strings.Split(clean, "/")
	if len(parts) < 2 {
		http.NotFound(w, r)
		return
	}

	ownerSlug := parts[0]
	repoPart := parts[1]
	repoName := strings.TrimSuffix(repoPart, ".git")

	subPath := ""
	if len(parts) > 2 {
		subPath = "/" + strings.Join(parts[2:], "/")
	}

	isUpload := strings.HasSuffix(r.URL.Path, "/git-upload-pack") || r.URL.Query().Get("service") == "git-upload-pack"
	isReceive := strings.HasSuffix(r.URL.Path, "/git-receive-pack") || r.URL.Query().Get("service") == "git-receive-pack"
	isLFS := strings.Contains(r.URL.Path, "/info/lfs")
	if !isUpload && !isReceive && !isLFS && !strings.HasSuffix(r.URL.Path, "/info/refs") && !strings.HasSuffix(r.URL.Path, "/HEAD") {
		http.NotFound(w, r)
		return
	}

	ctx := r.Context()
	repo, err := s.store.GetRepo(ctx, ownerSlug, repoName)
	if err != nil {
		if errors.Is(err, store.ErrNotFound) {
			http.NotFound(w, r)
			return
		}
		http.Error(w, "internal server error", http.StatusInternalServerError)
		return
	}

	userID, activeLease, activeLeaseToken, err := s.authenticate(ctx, r, &repo)
	if err != nil {
		// Git probes /info/refs without credentials first; only audit failures on
		// an actual push POST or when a lease credential was presented.
		if isReceive && (r.Method == http.MethodPost || activeLease != nil) {
			ev := audit.Event{
				Actor:     "unknown",
				ActorType: "system",
				Action:    "git.push_rejected",
				Resource:  ownerSlug + "/" + repoName,
				ClientIP:  r.RemoteAddr,
				Severity:  audit.SeverityWarning,
				Details:   "Push rejected before receive-pack: " + err.Error(),
			}
			if activeLease != nil {
				ev.Actor = "agent:" + activeLease.AgentID
				ev.ActorType = "agent"
				ev.Metadata = map[string]interface{}{
					"leaseId":         activeLease.ID,
					"agentId":         activeLease.AgentID,
					"leaseRepoId":     activeLease.RepoID,
					"leaseExpiresAt":  activeLease.ExpiresAt.Format(time.RFC3339),
					"credentialState": err.Error(),
				}
			}
			_ = audit.Log(ev)
		}
		w.Header().Set("WWW-Authenticate", `Basic realm="refweir.dev"`)
		msg := "Authentication required"
		if err != nil && (activeLease != nil || strings.Contains(err.Error(), "lease") || strings.Contains(err.Error(), "suspended") || strings.Contains(err.Error(), "revoked") || strings.Contains(err.Error(), "expired")) {
			msg = "Authentication required: " + err.Error()
		}
		http.Error(w, msg, http.StatusUnauthorized)
		return
	}

	isLFSWrite := r.Method == http.MethodPut || r.Method == http.MethodDelete
	if isLFS && r.Method == http.MethodPost {
		if strings.HasSuffix(r.URL.Path, "/verify") || strings.Contains(r.URL.Path, "/locks") {
			isLFSWrite = true
		} else if strings.HasSuffix(r.URL.Path, "/objects/batch") {
			bodyBytes, _ := io.ReadAll(r.Body)
			r.Body = io.NopCloser(bytes.NewReader(bodyBytes))
			var peek struct {
				Operation string `json:"operation"`
			}
			_ = json.Unmarshal(bodyBytes, &peek)
			if peek.Operation == "upload" {
				isLFSWrite = true
			}
		}
	}

	needsWrite := isReceive || isLFSWrite
	if needsWrite && repo.Archived {
		http.Error(w, "Repository is archived and read-only", http.StatusForbidden)
		return
	}
	var allowed bool
	if activeLease != nil {
		allowed = true // cryptographically validated for repo in validateLease
	} else {
		allowed, err = s.store.CheckRepoAccess(ctx, repo, userID, needsWrite)
	}
	if err != nil || !allowed {
		http.Error(w, "Access denied", http.StatusForbidden)
		return
	}

	if isLFS {
		if s.lfs == nil {
			http.Error(w, "Git LFS is not enabled on this server", http.StatusNotImplemented)
			return
		}
		idx := strings.Index(r.URL.Path, "/info/lfs")
		lfsPath := strings.TrimPrefix(r.URL.Path[idx+len("/info/lfs"):], "/")
		s.lfs.HandleLFS(w, r, ownerSlug, repoName, lfsPath, userID)
		return
	}

	metrics.DefaultRegistry.IncGitTransfers()

	if isReceive && r.Method == http.MethodPost {
		_ = gitstore.EnsureHooks(filepath.Join(s.git.Root(), ownerSlug, repoName+".git"))
		ev := audit.Event{
			Actor:     userID,
			ActorType: "user",
			Action:    "git.receive_pack",
			Resource:  ownerSlug + "/" + repoName,
			ClientIP:  r.RemoteAddr,
			Severity:  audit.SeverityInfo,
			Details:   "Incoming git push / receive-pack operation",
		}
		if activeLease != nil {
			ev.ActorType = "agent"
			ev.Details = "Incoming agent push / receive-pack operation under capability lease"
			ev.Metadata = map[string]interface{}{
				"leaseId":               activeLease.ID,
				"agentId":               activeLease.AgentID,
				"leaseRepoId":           activeLease.RepoID,
				"allowedRefPrefixes":    activeLease.AllowedRefPrefixes,
				"disallowedRefPrefixes": activeLease.DisallowedRefPrefixes,
				"leaseExpiresAt":        activeLease.ExpiresAt.Format(time.RFC3339),
			}
		}
		_ = audit.Log(ev)
	}

	s.execBackend(w, r, repo.ID, ownerSlug, repoName, subPath, userID, activeLease, activeLeaseToken)
}

func (s *Server) getEnforcer() *agentlease.Enforcer {
	s.cfgMu.RLock()
	pub := s.leasePubKey
	s.cfgMu.RUnlock()
	return agentlease.NewEnforcer(s.leaseSecret, pub, func(repoID, leaseID string) bool {
		revoked, _ := s.store.IsLeaseRevoked(context.Background(), repoID, leaseID)
		return revoked
	})
}

func (s *Server) verifyLease(candidate string) (*agentlease.Lease, error) {
	return s.getEnforcer().VerifyToken(candidate)
}

func (s *Server) authenticate(ctx context.Context, r *http.Request, repo *store.Repo) (string, *agentlease.Lease, string, error) {
	// 1. Basic Auth (standard Git credential helper or capability lease)
	if user, pass, ok := r.BasicAuth(); ok {
		for _, candidate := range []string{pass, user} {
			lease, lerr := s.verifyLease(candidate)
			if lerr == nil {
				if leaseErr := s.validateLease(ctx, repo, lease); leaseErr != nil {
					return "", lease, candidate, leaseErr
				}
				return "agent:" + lease.AgentID, lease, candidate, nil
			}
			// Keep the decoded lease so a rejected push can be attributed.
			if errors.Is(lerr, agentlease.ErrExpiredLease) && lease != nil {
				return "", lease, candidate, lerr
			}
		}
		if id, err := s.checkCredential(ctx, pass); err == nil {
			if s.isUserSuspended(ctx, id) {
				return "", nil, "", errors.New("user account is suspended")
			}
			return id, nil, "", nil
		}
		if id, err := s.checkCredential(ctx, user); err == nil {
			if s.isUserSuspended(ctx, id) {
				return "", nil, "", errors.New("user account is suspended")
			}
			return id, nil, "", nil
		}
		u, err := s.store.GetUserByLogin(ctx, user)
		if err != nil {
			u, err = s.store.GetUserByEmail(ctx, user)
		}
		if err == nil && u.PasswordHash != "" && auth.CheckPassword(u.PasswordHash, pass) {
			if u.Status == "suspended" {
				return "", nil, "", errors.New("user account is suspended")
			}
			return u.ID, nil, "", nil
		}
	}

	// 2. Bearer Auth
	authHeader := r.Header.Get("Authorization")
	if strings.HasPrefix(authHeader, "Bearer ") {
		tok := strings.TrimSpace(strings.TrimPrefix(authHeader, "Bearer "))
		lease, lerr := s.verifyLease(tok)
		if lerr == nil {
			if leaseErr := s.validateLease(ctx, repo, lease); leaseErr != nil {
				return "", lease, tok, leaseErr
			}
			return "agent:" + lease.AgentID, lease, tok, nil
		}
		if errors.Is(lerr, agentlease.ErrExpiredLease) && lease != nil {
			return "", lease, tok, lerr
		}
		if id, err := s.checkCredential(ctx, tok); err == nil {
			if s.isUserSuspended(ctx, id) {
				return "", nil, "", errors.New("user account is suspended")
			}
			return id, nil, "", nil
		}
		if sess, _, err := s.store.GetSessionByHash(ctx, auth.HashCredential(tok)); err == nil {
			exp, err := time.Parse(time.RFC3339, sess.ExpiresAt)
			if err == nil && time.Now().Before(exp) {
				if s.isUserSuspended(ctx, sess.UserID) {
					return "", nil, "", errors.New("user account is suspended")
				}
				return sess.UserID, nil, "", nil
			}
		}
	}

	// 3. Web session cookie
	if cookie, err := r.Cookie("refweir_session"); err == nil && cookie.Value != "" {
		if sess, _, err := s.store.GetSessionByHash(ctx, auth.HashCredential(cookie.Value)); err == nil {
			exp, err := time.Parse(time.RFC3339, sess.ExpiresAt)
			if err == nil && time.Now().Before(exp) {
				if s.isUserSuspended(ctx, sess.UserID) {
					return "", nil, "", errors.New("user account is suspended")
				}
				return sess.UserID, nil, "", nil
			}
		}
	}

	return "", nil, "", errors.New("unauthenticated")
}

func (s *Server) isUserSuspended(ctx context.Context, userID string) bool {
	if s.store == nil || userID == "" || strings.HasPrefix(userID, "agent:") {
		return false
	}
	u, err := s.store.GetUser(ctx, userID)
	return err == nil && u.Status == "suspended"
}

func (s *Server) validateLease(ctx context.Context, repo *store.Repo, lease *agentlease.Lease) error {
	if lease.RepoID != "*" && repo != nil && lease.RepoID != repo.ID && lease.RepoID != repo.FullName {
		return errors.New("lease does not grant access to this repository")
	}
	if s.store != nil {
		revRepoID := lease.RepoID
		if repo != nil && repo.ID != "" {
			revRepoID = repo.ID
		}
		revoked, err := s.store.IsLeaseRevoked(ctx, lease.ID, revRepoID)
		if err == nil && revoked {
			return agentlease.ErrRevokedLease
		}
		if lease.RepoID != "" && lease.RepoID != revRepoID {
			if revoked, err := s.store.IsLeaseRevoked(ctx, lease.ID, lease.RepoID); err == nil && revoked {
				return agentlease.ErrRevokedLease
			}
		}
	}
	return nil
}

func (s *Server) checkCredential(ctx context.Context, cred string) (string, error) {
	if cred == "" {
		return "", errors.New("empty credential")
	}
	hash := auth.HashCredential(cred)

	// Check access tokens
	tok, err := s.store.GetAccessTokenByHash(ctx, hash)
	if err == nil {
		if tok.RevokedAt.Valid && tok.RevokedAt.String != "" {
			return "", errors.New("token revoked")
		}
		exp, err := time.Parse(time.RFC3339, tok.ExpiresAt)
		if err == nil && time.Now().After(exp) {
			return "", errors.New("token expired")
		}
		return tok.UserID, nil
	}

	// Check API keys
	key, err := s.store.GetAPIKeyByHash(ctx, hash)
	if err == nil {
		if key.RevokedAt.Valid && key.RevokedAt.String != "" {
			return "", errors.New("key revoked")
		}
		if key.ExpiresAt.Valid && key.ExpiresAt.String != "" {
			exp, err := time.Parse(time.RFC3339, key.ExpiresAt.String)
			if err == nil && time.Now().After(exp) {
				return "", errors.New("key expired")
			}
		}
		_ = s.store.TouchAPIKey(ctx, key.ID)
		return key.UserID, nil
	}

	return "", errors.New("invalid credential")
}

func (s *Server) execBackend(w http.ResponseWriter, r *http.Request, repoID, ownerSlug, repoName, subPath, userID string, activeLease *agentlease.Lease, activeLeaseToken string) {
	select {
	case s.sem <- struct{}{}:
		defer func() { <-s.sem }()
	default:
		http.Error(w, "server busy: git concurrency limit reached", http.StatusServiceUnavailable)
		return
	}

	pathInfo := "/" + ownerSlug + "/" + repoName + ".git" + subPath

	cmd := exec.CommandContext(r.Context(), s.backendPath) // #nosec G204 -- git subprocess invoked with repository-scoped, validated paths
	cmd.Dir = s.git.Root()
	cmd.Env = append(os.Environ(),
		"GIT_PROJECT_ROOT="+s.git.Root(),
		"GIT_HTTP_EXPORT_ALL=1",
		"PATH_INFO="+pathInfo,
		"REMOTE_USER="+userID,
		"REMOTE_ADDR="+r.RemoteAddr,
		"CONTENT_TYPE="+r.Header.Get("Content-Type"),
		"QUERY_STRING="+r.URL.RawQuery,
		"REQUEST_METHOD="+r.Method,
	)
	if proto := r.Header.Get("Git-Protocol"); proto != "" {
		cmd.Env = append(cmd.Env, "GIT_PROTOCOL="+proto)
	}
	if activeLease != nil {
		cmd.Env = append(cmd.Env,
			"REFWEIR_LEASE_TOKEN="+activeLeaseToken,
			"REFWEIR_LEASE_ID="+activeLease.ID,
			"REFWEIR_LEASE_AGENT_ID="+activeLease.AgentID,
			"REFWEIR_LEASE_REPO_ID="+activeLease.RepoID,
			"REFWEIR_LEASE_ALLOWED_REFS="+strings.Join(activeLease.AllowedRefPrefixes, ","),
			"REFWEIR_LEASE_DISALLOWED_REFS="+strings.Join(activeLease.DisallowedRefPrefixes, ","),
			"REFWEIR_LEASE_EXPIRES_AT="+activeLease.ExpiresAt.Format(time.RFC3339),
		)
	}
	if refweirdPath := os.Getenv("REFWEIRD_PATH"); refweirdPath != "" {
		cmd.Env = append(cmd.Env, "REFWEIRD_PATH="+refweirdPath)
	}
	if repoID != "" && s.store != nil {
		if rulesets, err := s.store.ListRulesets(r.Context(), repoID); err == nil && len(rulesets) > 0 {
			if rsBytes, err := json.Marshal(rulesets); err == nil {
				cmd.Env = append(cmd.Env, "REFWEIR_RULESETS_JSON="+string(rsBytes))
			}
		}
		if repo, err := s.store.GetRepoByID(r.Context(), repoID); err == nil && repo.DefaultBranch != "" {
			cmd.Env = append(cmd.Env, "REFWEIR_DEFAULT_BRANCH="+repo.DefaultBranch)
		}
	}
	if strings.Contains(subPath, "git-receive-pack") {
		cmd.Stdin = http.MaxBytesReader(w, r.Body, 512*1024*1024)
	} else {
		cmd.Stdin = r.Body
	}

	stdout, err := cmd.StdoutPipe()
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}
	defer stdout.Close()

	var stderrBuf bytes.Buffer
	cmd.Stderr = &stderrBuf

	if err := cmd.Start(); err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	reader := bufio.NewReader(stdout)
	statusCode := http.StatusOK
	headersParsed := false

	// Parse and forward CGI headers
	for {
		line, err := reader.ReadString('\n')
		if err != nil {
			break
		}
		line = strings.TrimRight(line, "\r\n")
		if line == "" {
			headersParsed = true
			break
		}

		parts := strings.SplitN(line, ":", 2)
		if len(parts) != 2 {
			continue
		}
		k := strings.TrimSpace(parts[0])
		v := strings.TrimSpace(parts[1])

		if strings.EqualFold(k, "Status") {
			statusParts := strings.Fields(v)
			if len(statusParts) > 0 {
				if code, err := strconv.Atoi(statusParts[0]); err == nil {
					statusCode = code
				}
			}
		} else {
			w.Header().Add(k, v)
		}
	}

	if !headersParsed {
		_ = cmd.Wait()
		errMsg := strings.TrimSpace(stderrBuf.String())
		if errMsg == "" {
			errMsg = "git backend terminated unexpectedly before writing headers"
		}
		http.Error(w, errMsg, http.StatusInternalServerError)
		return
	}

	w.WriteHeader(statusCode)
	_, _ = io.Copy(w, reader)
	waitErr := cmd.Wait()
	if subPath == "/git-receive-pack" && statusCode == http.StatusOK && waitErr == nil {
		s.cfgMu.RLock()
		hook := s.onPushHook
		s.cfgMu.RUnlock()
		if hook != nil {
			hook(r.Context(), repoID, ownerSlug, repoName)
		}
	}
}
