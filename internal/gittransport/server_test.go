package gittransport

import (
	"context"
	"crypto/ed25519"
	"net/http"
	"net/http/httptest"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"testing"
	"time"

	"refweir.dev/internal/auth"
	"refweir.dev/internal/gitstore"
	"refweir.dev/internal/store"
	"refweir.dev/pkg/agentlease"
	"refweir.dev/pkg/idgen"

	"github.com/go-git/go-git/v6/plumbing/object"
)

func TestGitSmartHTTPProtocolAndClonePush(t *testing.T) {
	ctx := context.Background()
	db, err := store.Open(":memory:")
	if err != nil {
		t.Fatalf("store.Open: %v", err)
	}
	defer db.Close()

	gitDir := filepath.Join(t.TempDir(), "git")
	git, err := gitstore.New(gitDir)
	if err != nil {
		t.Fatalf("gitstore.New: %v", err)
	}

	// 1. Seed user & namespace
	userID := idgen.NewUser()
	if _, err := db.UpsertUserByEmail(ctx, "dev@refweir.dev", func() string { return userID }); err != nil {
		t.Fatal(err)
	}
	nsID := idgen.NewNS()
	if err := db.CreateNamespace(ctx, store.Namespace{
		ID:          nsID,
		Slug:        "myteam",
		Type:        "user",
		Name:        "My Team",
		OwnerUserID: userID,
	}); err != nil {
		t.Fatal(err)
	}

	// 2. Seed repo in store and initialize in gitstore
	repoID := idgen.NewRepo()
	if err := db.CreateRepo(ctx, store.Repo{
		ID:            repoID,
		NamespaceID:   nsID,
		Name:          "demo-repo",
		FullName:      "myteam/demo-repo",
		DefaultBranch: "main",
		Visibility:    "private",
	}); err != nil {
		t.Fatal(err)
	}

	_, err = git.Init("myteam", "demo-repo", "main")
	if err != nil {
		t.Fatalf("git.Init: %v", err)
	}
	// Create an initial commit in the bare repo so HEAD is valid
	sig := object.Signature{Name: "Dev", Email: "dev@refweir.dev", When: time.Now()}
	_, err = git.WriteFiles("myteam", "demo-repo", "main", []gitstore.FileChange{
		{Path: "README.md", Content: "# Demo Repo\n"},
	}, sig, "Initial commit")
	if err != nil {
		t.Fatalf("WriteFiles: %v", err)
	}

	// 3. Create API key for user
	rawKey, prefix, hash, err := auth.GenerateAPIKey()
	if err != nil {
		t.Fatal(err)
	}
	if err := db.CreateAPIKey(ctx, store.APIKey{
		ID:        idgen.New("key"),
		UserID:    userID,
		KeyHash:   hash,
		KeyPrefix: prefix,
		Name:      "dev-key",
		Scopes:    "*",
	}); err != nil {
		t.Fatal(err)
	}

	// 4. Start HTTP test server
	gitHandler := NewServer(db, git)
	srv := httptest.NewServer(gitHandler)
	defer srv.Close()

	// 5. Test unauthenticated request -> 401
	unauthReq, _ := http.NewRequest(http.MethodGet, srv.URL+"/myteam/demo-repo.git/info/refs?service=git-upload-pack", nil)
	unauthResp, err := http.DefaultClient.Do(unauthReq)
	if err != nil {
		t.Fatal(err)
	}
	defer unauthResp.Body.Close()
	if unauthResp.StatusCode != http.StatusUnauthorized {
		t.Fatalf("unauthenticated status = %d, want 401", unauthResp.StatusCode)
	}
	if !strings.Contains(unauthResp.Header.Get("WWW-Authenticate"), "Basic") {
		t.Fatalf("missing Basic auth header: %s", unauthResp.Header.Get("WWW-Authenticate"))
	}

	// 6. Test nonexistent repo -> 404
	missingReq, _ := http.NewRequest(http.MethodGet, srv.URL+"/myteam/no-such-repo.git/info/refs?service=git-upload-pack", nil)
	missingReq.SetBasicAuth("dev", rawKey)
	missingResp, err := http.DefaultClient.Do(missingReq)
	if err != nil {
		t.Fatal(err)
	}
	defer missingResp.Body.Close()
	if missingResp.StatusCode != http.StatusNotFound {
		t.Fatalf("missing repo status = %d, want 404", missingResp.StatusCode)
	}

	// 7. Test authenticated info/refs protocol response
	infoReq, _ := http.NewRequest(http.MethodGet, srv.URL+"/myteam/demo-repo.git/info/refs?service=git-upload-pack", nil)
	infoReq.SetBasicAuth("dev", rawKey)
	infoResp, err := http.DefaultClient.Do(infoReq)
	if err != nil {
		t.Fatal(err)
	}
	defer infoResp.Body.Close()
	if infoResp.StatusCode != http.StatusOK {
		t.Fatalf("authenticated info/refs status = %d, want 200", infoResp.StatusCode)
	}
	contentType := infoResp.Header.Get("Content-Type")
	if contentType != "application/x-git-upload-pack-advertisement" {
		t.Fatalf("unexpected content-type: %s", contentType)
	}

	// 8. Test real `git clone` using system git binary
	cloneDir := filepath.Join(t.TempDir(), "cloned")
	authCloneURL := strings.Replace(srv.URL, "http://", "http://dev:"+rawKey+"@", 1) + "/myteam/demo-repo.git"

	cmd := exec.Command("git", "clone", authCloneURL, cloneDir)
	if out, err := cmd.CombinedOutput(); err != nil {
		t.Fatalf("git clone failed: %v\nOutput: %s", err, string(out))
	}

	// Verify cloned file exists
	readmeContent, err := os.ReadFile(filepath.Join(cloneDir, "README.md"))
	if err != nil {
		t.Fatalf("read cloned README.md: %v", err)
	}
	if string(readmeContent) != "# Demo Repo\n" {
		t.Fatalf("unexpected README content: %s", string(readmeContent))
	}

	// 9. Test real `git commit` and `git push`
	newFilePath := filepath.Join(cloneDir, "feature.txt")
	if err := os.WriteFile(newFilePath, []byte("built with refweir.dev\n"), 0o644); err != nil {
		t.Fatal(err)
	}

	gitExec := func(args ...string) {
		t.Helper()
		c := exec.Command("git", args...)
		c.Dir = cloneDir
		c.Env = append(os.Environ(),
			"GIT_AUTHOR_NAME=Dev",
			"GIT_AUTHOR_EMAIL=dev@refweir.dev",
			"GIT_COMMITTER_NAME=Dev",
			"GIT_COMMITTER_EMAIL=dev@refweir.dev",
		)
		if out, err := c.CombinedOutput(); err != nil {
			t.Fatalf("git %s failed: %v\nOutput: %s", args[0], err, string(out))
		}
	}

	gitExec("checkout", "-B", "main")
	gitExec("add", "feature.txt")
	gitExec("commit", "-m", "add feature.txt")
	gitExec("push", "origin", "main")

	// 10. Verify commit was written into refweir.dev bare repo on disk
	fileBytes, _, _, _, err := git.ReadFileAtPath("myteam", "demo-repo", "main", "feature.txt")
	if err != nil {
		t.Fatalf("ReadFileAtPath in bare repo: %v", err)
	}
	if string(fileBytes) != "built with refweir.dev\n" {
		t.Fatalf("unexpected file in bare repo: %s", string(fileBytes))
	}

	// 11. Test unauthorized write denial (user with only read access)
	readerUserID := idgen.NewUser()
	_ = db.CreateNamespace(ctx, store.Namespace{
		ID:          idgen.NewNS(),
		Slug:        "reader-ns",
		Type:        "user",
		Name:        "Reader",
		OwnerUserID: readerUserID,
	})
	readerRawKey, readerPrefix, readerHash, _ := auth.GenerateAPIKey()
	_ = db.CreateAPIKey(ctx, store.APIKey{
		ID:        idgen.New("key"),
		UserID:    readerUserID,
		KeyHash:   readerHash,
		KeyPrefix: readerPrefix,
		Name:      "reader-key",
		Scopes:    "*",
	})
	// Grant read permission only on repo
	_ = db.CreateAccessToken(ctx, store.AccessToken{
		ID:        idgen.New("tok"),
		TokenHash: "dummy",
		UserID:    readerUserID,
		TokenType: "user",
		Scopes:    "*",
		ExpiresAt: time.Now().Add(time.Hour).Format(time.RFC3339),
	})
	_, _ = db.UpsertGrant(ctx, store.Grant{
		ID:            idgen.New("grant"),
		Scope:         "repository",
		NamespaceID:   nsID,
		RepoID:        repoID,
		PrincipalKind: "user",
		UserID:        readerUserID,
		Permission:    "read",
	})

	// Try push with reader credentials
	unauthPushURL := strings.Replace(srv.URL, "http://", "http://reader:"+readerRawKey+"@", 1) + "/myteam/demo-repo.git"
	denyCmd := exec.Command("git", "push", unauthPushURL, "main")
	denyCmd.Dir = cloneDir
	denyOut, err := denyCmd.CombinedOutput()
	if err == nil {
		t.Fatalf("expected push to be denied for read-only user, but succeeded: %s", string(denyOut))
	}
}

func TestGitSmartHTTP_AgentLeaseEnforcement(t *testing.T) {
	ctx := context.Background()
	db, err := store.Open(":memory:")
	if err != nil {
		t.Fatalf("store.Open: %v", err)
	}
	defer db.Close()

	gitDir := filepath.Join(t.TempDir(), "git")
	git, err := gitstore.New(gitDir)
	if err != nil {
		t.Fatalf("gitstore.New: %v", err)
	}

	// Build refweird for pre-receive hook execution
	refweirdBin := filepath.Join(t.TempDir(), "refweird")
	buildCmd := exec.Command("go", "build", "-o", refweirdBin, "refweir.dev/cmd/refweird")
	if out, err := buildCmd.CombinedOutput(); err != nil {
		t.Fatalf("build refweird: %v\nOutput: %s", err, string(out))
	}
	t.Setenv("REFWEIRD_PATH", refweirdBin)

	// 1. Seed user & namespace
	userID := idgen.NewUser()
	if _, err := db.UpsertUserByEmail(ctx, "admin@refweir.dev", func() string { return userID }); err != nil {
		t.Fatal(err)
	}
	nsID := idgen.NewNS()
	if err := db.CreateNamespace(ctx, store.Namespace{
		ID:          nsID,
		Slug:        "agentteam",
		Type:        "user",
		Name:        "Agent Team",
		OwnerUserID: userID,
	}); err != nil {
		t.Fatal(err)
	}

	// 2. Seed repo
	repoID := idgen.NewRepo()
	if err := db.CreateRepo(ctx, store.Repo{
		ID:            repoID,
		NamespaceID:   nsID,
		Name:          "agent-repo",
		FullName:      "agentteam/agent-repo",
		DefaultBranch: "main",
		Visibility:    "private",
	}); err != nil {
		t.Fatal(err)
	}
	if _, err := git.Init("agentteam", "agent-repo", "main"); err != nil {
		t.Fatal(err)
	}
	sig := object.Signature{Name: "Admin", Email: "admin@refweir.dev", When: time.Now().UTC()}
	if _, err := git.WriteFiles("agentteam", "agent-repo", "main", []gitstore.FileChange{
		{Path: "README.md", Content: "# Agent Repo\n"},
	}, sig, "Initial commit"); err != nil {
		t.Fatal(err)
	}

	leaseSecret := []byte("agent-signing-secret-key-12345678")
	gitHandler := NewServer(db, git)
	gitHandler.SetLeaseSecret(leaseSecret)
	srv := httptest.NewServer(gitHandler)
	defer srv.Close()

	// 3. Issue valid capability lease
	tok, lease, err := agentlease.Issue(leaseSecret, "agent-007", repoID, []string{"refs/heads/agent/"}, []string{"refs/heads/main"}, 15*time.Minute)
	if err != nil {
		t.Fatalf("issue lease: %v", err)
	}

	// 4. Test real git clone with lease token as Basic Auth password
	cloneDir := filepath.Join(t.TempDir(), "cloned-agent")
	authCloneURL := strings.Replace(srv.URL, "http://", "http://agent:"+tok+"@", 1) + "/agentteam/agent-repo.git"

	cmd := exec.Command("git", "clone", authCloneURL, cloneDir)
	if out, err := cmd.CombinedOutput(); err != nil {
		t.Fatalf("git clone under lease failed: %v\nOutput: %s", err, string(out))
	}

	gitExec := func(dir string, args ...string) (string, error) {
		c := exec.Command("git", args...)
		c.Dir = dir
		c.Env = append(os.Environ(),
			"GIT_AUTHOR_NAME=Agent007",
			"GIT_AUTHOR_EMAIL=agent007@refweir.dev",
			"GIT_COMMITTER_NAME=Agent007",
			"GIT_COMMITTER_EMAIL=agent007@refweir.dev",
		)
		out, err := c.CombinedOutput()
		return string(out), err
	}

	// 5. Create feature on refs/heads/agent/patch-1 and push -> MUST SUCCEED
	_, _ = gitExec(cloneDir, "checkout", "-b", "agent/patch-1")
	if err := os.WriteFile(filepath.Join(cloneDir, "agent_work.txt"), []byte("agent work\n"), 0o644); err != nil {
		t.Fatal(err)
	}
	_, _ = gitExec(cloneDir, "add", "agent_work.txt")
	_, _ = gitExec(cloneDir, "commit", "-m", "agent patch")
	out, err := gitExec(cloneDir, "push", "origin", "agent/patch-1:refs/heads/agent/patch-1")
	if err != nil {
		t.Fatalf("push to refs/heads/agent/patch-1 failed: %v\nOutput: %s", err, out)
	}

	// 6. Push to refs/heads/main -> MUST FAIL with lease denial
	out, err = gitExec(cloneDir, "push", "origin", "agent/patch-1:refs/heads/main")
	if err == nil {
		t.Fatalf("expected push to refs/heads/main to be rejected under lease, but succeeded: %s", out)
	}
	if !strings.Contains(out, "lease scope denies") {
		t.Fatalf("expected lease denial error in push output, got: %s", out)
	}

	// 7. Expired lease -> MUST FAIL with 401
	expiredTok, _, _ := agentlease.Issue(leaseSecret, "agent-007", repoID, []string{"refs/heads/agent/"}, nil, -1*time.Minute)
	expiredURL := strings.Replace(srv.URL, "http://", "http://agent:"+expiredTok+"@", 1) + "/agentteam/agent-repo.git"
	out, err = gitExec(cloneDir, "push", expiredURL, "agent/patch-1:refs/heads/agent/patch-2")
	if err == nil {
		t.Fatalf("expected push with expired lease to fail, but succeeded: %s", out)
	}

	// 8. Revoked lease -> MUST FAIL with 401
	if err := db.RevokeAgentLease(ctx, lease.ID, "agent-007", repoID, "task cancelled"); err != nil {
		t.Fatalf("revoke lease: %v", err)
	}
	out, err = gitExec(cloneDir, "push", authCloneURL, "agent/patch-1:refs/heads/agent/patch-3")
	if err == nil {
		t.Fatalf("expected push with revoked lease to fail, but succeeded: %s", out)
	}

	// 9. Asymmetric Ed25519 capability lease push -> MUST SUCCEED
	pub, priv, err := ed25519.GenerateKey(nil)
	if err != nil {
		t.Fatalf("generate ed25519 key: %v", err)
	}
	gitHandler.SetLeasePublicKey(pub)

	edTok, _, err := agentlease.IssueEd25519(priv, "agent-ed", repoID, []string{"refs/heads/agent/"}, []string{"refs/heads/main"}, 15*time.Minute)
	if err != nil {
		t.Fatalf("issue ed25519 lease: %v", err)
	}
	edCloneURL := strings.Replace(srv.URL, "http://", "http://agent:"+edTok+"@", 1) + "/agentteam/agent-repo.git"
	out, err = gitExec(cloneDir, "push", edCloneURL, "agent/patch-1:refs/heads/agent/patch-ed")
	if err != nil {
		t.Fatalf("push under ed25519 lease failed: %v\nOutput: %s", err, out)
	}
}

func TestGitTransport_PushEventHookTriggered(t *testing.T) {
	ctx := context.Background()
	db, err := store.Open(":memory:")
	if err != nil {
		t.Fatalf("store.Open: %v", err)
	}
	defer db.Close()

	gitDir := filepath.Join(t.TempDir(), "git")
	git, err := gitstore.New(gitDir)
	if err != nil {
		t.Fatalf("gitstore.New: %v", err)
	}

	userID := idgen.NewUser()
	_ = db.CreateUserWithPassword(ctx, store.User{ID: userID, Login: "pusher", Email: "pusher@refweir.dev"})
	nsID := idgen.NewNS()
	_ = db.CreateNamespace(ctx, store.Namespace{ID: nsID, Slug: "hookteam", Type: "user", Name: "Hook Team", OwnerUserID: userID})
	repoID := idgen.NewRepo()
	_ = db.CreateRepo(ctx, store.Repo{ID: repoID, NamespaceID: nsID, Name: "hook-repo", FullName: "hookteam/hook-repo", DefaultBranch: "main"})

	// Init bare git repo with initial commit
	if _, err := git.Init("hookteam", "hook-repo", "main"); err != nil {
		t.Fatal(err)
	}
	sig := object.Signature{Name: "Pusher", Email: "pusher@refweir.dev", When: time.Now()}
	if _, err := git.WriteFiles("hookteam", "hook-repo", "main", []gitstore.FileChange{
		{Path: "README.md", Content: "# Hook Repo\n"},
	}, sig, "initial commit"); err != nil {
		t.Fatal(err)
	}

	rawKey, prefix, hash, _ := auth.GenerateAPIKey()
	_ = db.CreateAPIKey(ctx, store.APIKey{
		ID:        idgen.New("key"),
		UserID:    userID,
		KeyHash:   hash,
		KeyPrefix: prefix,
		Name:      "pusher-key",
		Scopes:    "*",
	})

	hookCalled := make(chan string, 1)
	srv := NewServer(db, git, nil)
	srv.SetPushHook(func(ctx context.Context, gotRepoID, ownerSlug, repoName string) {
		hookCalled <- gotRepoID
	})

	ts := httptest.NewServer(srv)
	defer ts.Close()

	cloneURL := strings.Replace(ts.URL, "http://", "http://pusher:"+rawKey+"@", 1) + "/hookteam/hook-repo.git"
	cloneDir := filepath.Join(t.TempDir(), "local-clone")
	cmd := exec.Command("git", "clone", cloneURL, cloneDir)
	if out, err := cmd.CombinedOutput(); err != nil {
		t.Fatalf("clone failed: %v: %s", err, string(out))
	}

	// Make a commit and push
	if err := os.WriteFile(filepath.Join(cloneDir, "file.txt"), []byte("hook test\n"), 0o644); err != nil {
		t.Fatal(err)
	}
	cAdd := exec.Command("git", "add", "file.txt")
	cAdd.Dir = cloneDir
	_ = cAdd.Run()

	cCommit := exec.Command("git", "-c", "user.name=Pusher", "-c", "user.email=pusher@refweir.dev", "commit", "-m", "push hook test")
	cCommit.Dir = cloneDir
	_ = cCommit.Run()

	cPush := exec.Command("git", "push", "origin", "main")
	cPush.Dir = cloneDir
	if out, err := cPush.CombinedOutput(); err != nil {
		t.Fatalf("push failed: %v: %s", err, string(out))
	}

	select {
	case calledID := <-hookCalled:
		if calledID != repoID {
			t.Errorf("got repoID %q, want %q", calledID, repoID)
		}
	case <-time.After(3 * time.Second):
		t.Fatal("timed out waiting for OnPushHook to be called after git push")
	}
}

func TestGitSmartHTTP_ExpiredLeaseReturnsSpecificReason(t *testing.T) {
	ctx := context.Background()
	db, err := store.Open(":memory:")
	if err != nil {
		t.Fatalf("store.Open: %v", err)
	}
	defer db.Close()

	git, err := gitstore.New(filepath.Join(t.TempDir(), "git"))
	if err != nil {
		t.Fatalf("gitstore.New: %v", err)
	}

	nsID := idgen.NewNS()
	_ = db.CreateNamespace(ctx, store.Namespace{ID: nsID, Slug: "acme", Type: "user", Name: "Acme"})
	repoID := idgen.NewRepo()
	_ = db.CreateRepo(ctx, store.Repo{ID: repoID, NamespaceID: nsID, Name: "demo", FullName: "acme/demo", DefaultBranch: "main"})

	leaseSecret := []byte("agent-signing-secret-key-12345678")
	gitHandler := NewServer(db, git)
	gitHandler.SetLeaseSecret(leaseSecret)

	expiredTok, _, err := agentlease.Issue(leaseSecret, "agent-1", repoID, []string{"refs/heads/agent/"}, nil, -2*time.Minute)
	if err != nil {
		t.Fatalf("Issue expired lease: %v", err)
	}

	req := httptest.NewRequest(http.MethodGet, "/acme/demo.git/info/refs?service=git-receive-pack", nil)
	req.SetBasicAuth("agent", expiredTok)
	rec := httptest.NewRecorder()
	gitHandler.ServeHTTP(rec, req)

	if rec.Code != http.StatusUnauthorized {
		t.Fatalf("status = %d, want 401", rec.Code)
	}
	if !strings.Contains(strings.ToLower(rec.Body.String()), "expired") {
		t.Errorf("401 body = %q, want specific expired lease reason", rec.Body.String())
	}
}

func TestGitSmartHTTP_RelativeGitStoreRootWorks(t *testing.T) {
	ctx := context.Background()
	work := t.TempDir()
	t.Chdir(work)

	db, err := store.Open(":memory:")
	if err != nil {
		t.Fatalf("store.Open: %v", err)
	}
	defer db.Close()

	git, err := gitstore.New("./data/git")
	if err != nil {
		t.Fatalf("gitstore.New: %v", err)
	}

	userID := idgen.NewUser()
	_ = db.CreateUserWithPassword(ctx, store.User{ID: userID, Login: "reldev", Email: "rel@refweir.dev"})
	rawKey, prefix, hash, _ := auth.GenerateAPIKey()
	_ = db.CreateAPIKey(ctx, store.APIKey{
		ID: idgen.New("key"), UserID: userID, KeyHash: hash, KeyPrefix: prefix, Name: "rel-key", Scopes: "*",
	})
	nsID := idgen.NewNS()
	_ = db.CreateNamespace(ctx, store.Namespace{ID: nsID, Slug: "acme", Type: "user", Name: "Acme", OwnerUserID: userID})
	repoID := idgen.NewRepo()
	_ = db.CreateRepo(ctx, store.Repo{ID: repoID, NamespaceID: nsID, Name: "demo", FullName: "acme/demo", DefaultBranch: "main", Visibility: "public"})
	if _, err := git.Init("acme", "demo", "main"); err != nil {
		t.Fatal(err)
	}
	sig := object.Signature{Name: "Dev", Email: "dev@refweir.dev", When: time.Now().UTC()}
	if _, err := git.WriteFiles("acme", "demo", "main", []gitstore.FileChange{{Path: "README.md", Content: "# Hi\n"}}, sig, "init"); err != nil {
		t.Fatal(err)
	}

	gitHandler := NewServer(db, git)
	srv := httptest.NewServer(gitHandler)
	defer srv.Close()

	cloneURL := strings.Replace(srv.URL, "http://", "http://reldev:"+rawKey+"@", 1) + "/acme/demo.git"
	cloneDir := filepath.Join(t.TempDir(), "clone")
	cmd := exec.Command("git", "clone", cloneURL, cloneDir)
	cmd.Env = append(os.Environ(), "GIT_TERMINAL_PROMPT=0")
	if out, err := cmd.CombinedOutput(); err != nil {
		t.Fatalf("git clone with relative store root failed: %v\n%s", err, string(out))
	}
}

func TestGitSmartHTTP_LeaseMatchesRepoFullNameAndArchivedRevocation(t *testing.T) {
	ctx := context.Background()
	db, err := store.Open(":memory:")
	if err != nil {
		t.Fatalf("store.Open: %v", err)
	}
	defer db.Close()

	git, err := gitstore.New(filepath.Join(t.TempDir(), "git"))
	if err != nil {
		t.Fatalf("gitstore.New: %v", err)
	}

	refweirdBin := filepath.Join(t.TempDir(), "refweird")
	if out, err := exec.Command("go", "build", "-o", refweirdBin, "refweir.dev/cmd/refweird").CombinedOutput(); err != nil {
		t.Fatalf("build refweird: %v\n%s", err, string(out))
	}
	t.Setenv("REFWEIRD_PATH", refweirdBin)

	userID := idgen.NewUser()
	_ = db.CreateUserWithPassword(ctx, store.User{ID: userID, Login: "acme", Email: "acme@refweir.dev"})
	nsID := idgen.NewNS()
	_ = db.CreateNamespace(ctx, store.Namespace{ID: nsID, Slug: "acme", Type: "user", Name: "Acme", OwnerUserID: userID})
	otherNSID := idgen.NewNS()
	_ = db.CreateNamespace(ctx, store.Namespace{ID: otherNSID, Slug: "other", Type: "user", Name: "Other", OwnerUserID: userID})

	repoID := idgen.NewRepo()
	_ = db.CreateRepo(ctx, store.Repo{
		ID:            repoID,
		NamespaceID:   nsID,
		Name:          "demo",
		FullName:      "acme/demo",
		DefaultBranch: "main",
		Visibility:    "public",
	})
	otherRepoID := idgen.NewRepo()
	_ = db.CreateRepo(ctx, store.Repo{
		ID:            otherRepoID,
		NamespaceID:   otherNSID,
		Name:          "repo",
		FullName:      "other/repo",
		DefaultBranch: "main",
		Visibility:    "public",
	})

	sig := object.Signature{Name: "Acme", Email: "acme@refweir.dev", When: time.Now().UTC()}
	if _, err := git.Init("acme", "demo", "main"); err != nil {
		t.Fatal(err)
	}
	if _, err := git.WriteFiles("acme", "demo", "main", []gitstore.FileChange{{Path: "README.md", Content: "# Demo\n"}}, sig, "init"); err != nil {
		t.Fatal(err)
	}
	if _, err := git.Init("other", "repo", "main"); err != nil {
		t.Fatal(err)
	}
	if _, err := git.WriteFiles("other", "repo", "main", []gitstore.FileChange{{Path: "README.md", Content: "# Other\n"}}, sig, "init"); err != nil {
		t.Fatal(err)
	}

	leaseSecret := []byte("agent-signing-secret-key-12345678")
	gitHandler := NewServer(db, git)
	gitHandler.SetLeaseSecret(leaseSecret)
	srv := httptest.NewServer(gitHandler)
	defer srv.Close()

	// Issue a capability lease using owner/repo full name (as `refweir lease issue -R acme/demo` does).
	tok, _, err := agentlease.Issue(leaseSecret, "agent-1", "acme/demo", []string{"refs/heads/agent/"}, nil, 15*time.Minute)
	if err != nil {
		t.Fatalf("Issue lease: %v", err)
	}

	// 1. Cloning acme/demo.git with lease.RepoID == "acme/demo" MUST succeed.
	cloneDir := filepath.Join(t.TempDir(), "clone")
	cloneURL := strings.Replace(srv.URL, "http://", "http://agent:"+tok+"@", 1) + "/acme/demo.git"
	cloneCmd := exec.Command("git", "clone", cloneURL, cloneDir)
	cloneCmd.Env = append(os.Environ(), "GIT_TERMINAL_PROMPT=0")
	if out, err := cloneCmd.CombinedOutput(); err != nil {
		t.Fatalf("git clone with FullName lease failed: %v\n%s", err, string(out))
	}

	// 2. Pushing under refs/heads/agent/... MUST succeed.
	gitExec := func(args ...string) (string, error) {
		c := exec.Command("git", args...)
		c.Dir = cloneDir
		c.Env = append(os.Environ(),
			"GIT_TERMINAL_PROMPT=0",
			"GIT_AUTHOR_NAME=Agent1",
			"GIT_AUTHOR_EMAIL=agent1@refweir.dev",
			"GIT_COMMITTER_NAME=Agent1",
			"GIT_COMMITTER_EMAIL=agent1@refweir.dev",
		)
		out, err := c.CombinedOutput()
		return string(out), err
	}
	if out, err := gitExec("checkout", "-b", "agent/fix-1"); err != nil {
		t.Fatalf("git checkout: %v\n%s", err, out)
	}
	if err := os.WriteFile(filepath.Join(cloneDir, "patch.txt"), []byte("hello\n"), 0o644); err != nil {
		t.Fatal(err)
	}
	if out, err := gitExec("add", "patch.txt"); err != nil {
		t.Fatalf("git add: %v\n%s", err, out)
	}
	if out, err := gitExec("commit", "-m", "agent fix"); err != nil {
		t.Fatalf("git commit: %v\n%s", err, out)
	}
	if out, err := gitExec("push", "origin", "agent/fix-1:refs/heads/agent/fix-1"); err != nil {
		t.Fatalf("git push under FullName lease failed: %v\n%s", err, out)
	}

	// 3. Another repository (other/repo) MUST still be rejected.
	otherReq := httptest.NewRequest(http.MethodGet, "/other/repo.git/info/refs?service=git-upload-pack", nil)
	otherReq.SetBasicAuth("agent", tok)
	otherRec := httptest.NewRecorder()
	gitHandler.ServeHTTP(otherRec, otherReq)
	if otherRec.Code != http.StatusUnauthorized {
		t.Fatalf("other/repo status = %d, want 401 (%s)", otherRec.Code, otherRec.Body.String())
	}

	// 4. Revoking by canonical repo:<repo.ID> marker (used on repo archival) MUST block the FullName lease too.
	if err := db.RevokeAgentLease(ctx, "repo:"+repoID, "system", repoID, "repository archived"); err != nil {
		t.Fatalf("RevokeAgentLease: %v", err)
	}
	if out, err := gitExec("push", "origin", "agent/fix-1:refs/heads/agent/fix-2"); err == nil {
		t.Fatalf("expected push to fail after repo:<repo.ID> revocation, succeeded: %s", out)
	}
	revokedReq := httptest.NewRequest(http.MethodGet, "/acme/demo.git/info/refs?service=git-upload-pack", nil)
	revokedReq.SetBasicAuth("agent", tok)
	revokedRec := httptest.NewRecorder()
	gitHandler.ServeHTTP(revokedRec, revokedReq)
	if revokedRec.Code != http.StatusUnauthorized {
		t.Fatalf("revoked repo lease status = %d, want 401 (%s)", revokedRec.Code, revokedRec.Body.String())
	}
}
