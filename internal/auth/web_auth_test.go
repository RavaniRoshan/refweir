package auth

import (
	"bytes"
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"refweir.dev/internal/store"
)

func TestWebAuthLifecycle(t *testing.T) {
	db, err := store.Open(":memory:")
	if err != nil {
		t.Fatalf("Open: %v", err)
	}
	defer db.Close()

	// 1. Register first user (should automatically become "admin")
	regPayload := `{"email": "founder@refweir.dev", "login": "founder", "name": "Lead Architect", "password": "SuperSecretPassword123!"}`
	req := httptest.NewRequest(http.MethodPost, "/api/v1/auth/register", bytes.NewBufferString(regPayload))
	rec := httptest.NewRecorder()
	RegisterHandler(db).ServeHTTP(rec, req)

	if rec.Code != http.StatusCreated {
		t.Fatalf("register status = %d; body=%s", rec.Code, rec.Body.String())
	}

	var regResp struct {
		User         UserProfileDTO `json:"user"`
		SessionToken string         `json:"sessionToken"`
		CSRFToken    string         `json:"csrfToken"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &regResp); err != nil {
		t.Fatalf("unmarshal register: %v", err)
	}
	if regResp.User.Role != "admin" {
		t.Errorf("expected first user to be admin, got %s", regResp.User.Role)
	}
	if regResp.SessionToken == "" || regResp.CSRFToken == "" {
		t.Errorf("expected non-empty tokens in register response")
	}

	// 2. Check Session
	sessReq := httptest.NewRequest(http.MethodGet, "/api/v1/auth/session", nil)
	sessReq.AddCookie(&http.Cookie{Name: SessionCookieName, Value: regResp.SessionToken})
	sessRec := httptest.NewRecorder()
	SessionHandler(db).ServeHTTP(sessRec, sessReq)

	if sessRec.Code != http.StatusOK {
		t.Fatalf("session check status = %d; body=%s", sessRec.Code, sessRec.Body.String())
	}

	// 3. Login with correct password
	loginPayload := `{"email": "founder@refweir.dev", "password": "SuperSecretPassword123!"}`
	loginReq := httptest.NewRequest(http.MethodPost, "/api/v1/auth/login", bytes.NewBufferString(loginPayload))
	loginRec := httptest.NewRecorder()
	LoginHandler(db).ServeHTTP(loginRec, loginReq)

	if loginRec.Code != http.StatusOK {
		t.Fatalf("login status = %d; body=%s", loginRec.Code, loginRec.Body.String())
	}

	// 4. Login with bad password
	badLoginPayload := `{"email": "founder@refweir.dev", "password": "wrong-password"}`
	badReq := httptest.NewRequest(http.MethodPost, "/api/v1/auth/login", bytes.NewBufferString(badLoginPayload))
	badRec := httptest.NewRecorder()
	LoginHandler(db).ServeHTTP(badRec, badReq)

	if badRec.Code != http.StatusUnauthorized {
		t.Fatalf("expected 401 Unauthorized on bad password, got %d", badRec.Code)
	}

	// 5. Admin List Users: Unauthenticated attempt MUST be rejected
	unauthReq := httptest.NewRequest(http.MethodGet, "/api/v1/admin/users", nil)
	unauthRec := httptest.NewRecorder()
	AdminListUsersHandler(db).ServeHTTP(unauthRec, unauthReq)
	if unauthRec.Code != http.StatusUnauthorized {
		t.Fatalf("expected 401 Unauthorized on unauthenticated admin request, got %d", unauthRec.Code)
	}

	// 5b. Admin List Users: Authenticated with admin session cookie
	adminReq := httptest.NewRequest(http.MethodGet, "/api/v1/admin/users", nil)
	adminReq.AddCookie(&http.Cookie{Name: SessionCookieName, Value: regResp.SessionToken})
	adminRec := httptest.NewRecorder()
	AdminListUsersHandler(db).ServeHTTP(adminRec, adminReq)

	if adminRec.Code != http.StatusOK {
		t.Fatalf("admin list users status = %d", adminRec.Code)
	}
	var adminListResp struct {
		Users []UserProfileDTO `json:"users"`
	}
	_ = json.Unmarshal(adminRec.Body.Bytes(), &adminListResp)
	if len(adminListResp.Users) != 1 || adminListResp.Users[0].Login != "founder" {
		t.Errorf("expected 1 user named founder, got %+v", adminListResp.Users)
	}

	// 6. User Token Generation: Unauthenticated attempt MUST be rejected
	unauthTokReq := httptest.NewRequest(http.MethodPost, "/api/v1/user/tokens", bytes.NewBufferString(`{"name": "test-key"}`))
	unauthTokRec := httptest.NewRecorder()
	UserCreateTokenHandler(db).ServeHTTP(unauthTokRec, unauthTokReq)
	if unauthTokRec.Code != http.StatusUnauthorized {
		t.Fatalf("expected 401 Unauthorized for unauthenticated token creation, got %d", unauthTokRec.Code)
	}

	// 7. Logout
	logoutReq := httptest.NewRequest(http.MethodPost, "/api/v1/auth/logout", nil)
	logoutReq.AddCookie(&http.Cookie{Name: SessionCookieName, Value: regResp.SessionToken})
	logoutRec := httptest.NewRecorder()
	LogoutHandler(db).ServeHTTP(logoutRec, logoutReq)

	if logoutRec.Code != http.StatusNoContent {
		t.Fatalf("logout status = %d", logoutRec.Code)
	}
}

func TestSessionHandler_AcceptsAPIKeyBearer(t *testing.T) {
	db, err := store.Open(":memory:")
	if err != nil {
		t.Fatalf("Open: %v", err)
	}
	defer db.Close()

	ctx := context.Background()
	if err := db.CreateUserWithPassword(ctx, store.User{
		ID:     "usr-sess-key",
		Email:  "alice@refweir.dev",
		Login:  "alice",
		Name:   "Alice",
		Role:   "admin",
		Status: "active",
	}); err != nil {
		t.Fatalf("CreateUserWithPassword: %v", err)
	}

	rawKey, prefix, hash, err := GenerateAPIKey()
	if err != nil {
		t.Fatalf("GenerateAPIKey: %v", err)
	}
	if err := db.CreateAPIKey(ctx, store.APIKey{
		ID:        "key-sess-1",
		UserID:    "usr-sess-key",
		KeyHash:   hash,
		KeyPrefix: prefix,
		Name:      "cli-key",
		Scopes:    "*",
		CreatedAt: time.Now().UTC().Format(time.RFC3339Nano),
	}); err != nil {
		t.Fatalf("CreateAPIKey: %v", err)
	}

	req := httptest.NewRequest(http.MethodGet, "/api/v1/auth/session", nil)
	req.Header.Set("Authorization", "Bearer "+rawKey)
	rec := httptest.NewRecorder()
	SessionHandler(db).ServeHTTP(rec, req)

	if rec.Code != http.StatusOK {
		t.Fatalf("SessionHandler(Bearer API key) = %d (%s), want 200", rec.Code, rec.Body.String())
	}

	var resp struct {
		Authenticated bool           `json:"authenticated"`
		User          UserProfileDTO `json:"user"`
	}
	if err := json.NewDecoder(rec.Body).Decode(&resp); err != nil {
		t.Fatalf("decode: %v", err)
	}
	if !resp.Authenticated || resp.User.Login != "alice" {
		t.Fatalf("unexpected session response: %+v", resp)
	}

	// Revoked API key must be rejected.
	if err := db.RevokeAPIKey(ctx, "key-sess-1"); err != nil {
		t.Fatalf("RevokeAPIKey: %v", err)
	}
	revReq := httptest.NewRequest(http.MethodGet, "/api/v1/auth/session", nil)
	revReq.Header.Set("Authorization", "Bearer "+rawKey)
	revRec := httptest.NewRecorder()
	SessionHandler(db).ServeHTTP(revRec, revReq)
	if revRec.Code != http.StatusUnauthorized {
		t.Fatalf("SessionHandler(revoked key) = %d, want 401", revRec.Code)
	}
}

func TestTokenLoginHandler(t *testing.T) {
	db, err := store.Open(":memory:")
	if err != nil {
		t.Fatalf("Open: %v", err)
	}
	defer db.Close()

	ctx := context.Background()
	if err := db.CreateUserWithPassword(ctx, store.User{
		ID:     "usr-tok-login",
		Email:  "bob@refweir.dev",
		Login:  "bob",
		Name:   "Bob",
		Role:   "admin",
		Status: "active",
	}); err != nil {
		t.Fatalf("CreateUserWithPassword: %v", err)
	}

	rawKey, prefix, hash, err := GenerateAPIKey()
	if err != nil {
		t.Fatalf("GenerateAPIKey: %v", err)
	}
	if err := db.CreateAPIKey(ctx, store.APIKey{
		ID:        "key-login-1",
		UserID:    "usr-tok-login",
		KeyHash:   hash,
		KeyPrefix: prefix,
		Name:      "bootstrap",
		Scopes:    "*",
		CreatedAt: time.Now().UTC().Format(time.RFC3339Nano),
	}); err != nil {
		t.Fatalf("CreateAPIKey: %v", err)
	}

	// Valid token login creates a web session cookie + CSRF token.
	body, _ := json.Marshal(map[string]string{"token": rawKey})
	req := httptest.NewRequest(http.MethodPost, "/api/v1/auth/token-login", bytes.NewReader(body))
	rec := httptest.NewRecorder()
	TokenLoginHandler(db).ServeHTTP(rec, req)

	if rec.Code != http.StatusOK {
		t.Fatalf("TokenLoginHandler valid = %d (%s), want 200", rec.Code, rec.Body.String())
	}

	var loginResp struct {
		User         UserProfileDTO `json:"user"`
		SessionToken string         `json:"sessionToken"`
		CSRFToken    string         `json:"csrfToken"`
	}
	if err := json.NewDecoder(rec.Body).Decode(&loginResp); err != nil {
		t.Fatalf("decode: %v", err)
	}
	if loginResp.User.Login != "bob" || loginResp.SessionToken == "" || loginResp.CSRFToken == "" {
		t.Fatalf("incomplete token-login response: %+v", loginResp)
	}

	var sessionCookie *http.Cookie
	for _, c := range rec.Result().Cookies() {
		if c.Name == SessionCookieName && c.Value != "" {
			sessionCookie = c
			break
		}
	}
	if sessionCookie == nil {
		t.Fatal("expected Set-Cookie for session after token-login")
	}

	// Cookie returned by token-login authenticates SessionHandler.
	sessReq := httptest.NewRequest(http.MethodGet, "/api/v1/auth/session", nil)
	sessReq.AddCookie(sessionCookie)
	sessRec := httptest.NewRecorder()
	SessionHandler(db).ServeHTTP(sessRec, sessReq)
	if sessRec.Code != http.StatusOK {
		t.Fatalf("SessionHandler(cookie from token-login) = %d, want 200", sessRec.Code)
	}

	// Invalid token must return 401.
	badReq := httptest.NewRequest(http.MethodPost, "/api/v1/auth/token-login", bytes.NewBufferString(`{"token":"key_invalid"}`))
	badRec := httptest.NewRecorder()
	TokenLoginHandler(db).ServeHTTP(badRec, badReq)
	if badRec.Code != http.StatusUnauthorized {
		t.Fatalf("TokenLoginHandler invalid = %d, want 401", badRec.Code)
	}

	// Revoked key must also return 401.
	if err := db.RevokeAPIKey(ctx, "key-login-1"); err != nil {
		t.Fatalf("RevokeAPIKey: %v", err)
	}
	revReq := httptest.NewRequest(http.MethodPost, "/api/v1/auth/token-login", bytes.NewReader(body))
	revRec := httptest.NewRecorder()
	TokenLoginHandler(db).ServeHTTP(revRec, revReq)
	if revRec.Code != http.StatusUnauthorized {
		t.Fatalf("TokenLoginHandler revoked = %d, want 401", revRec.Code)
	}
}
