package cli

import (
	"bytes"
	"fmt"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestCLI_ConformanceCommand(t *testing.T) {
	var seenSession bool
	var seenLegacyUser bool
	ts := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		if r.URL.Path == "/v1/origin/user" {
			seenLegacyUser = true
			w.WriteHeader(http.StatusNotFound)
			return
		}
		if r.URL.Path == "/api/v1/auth/session" {
			seenSession = true
			w.WriteHeader(http.StatusOK)
			fmt.Fprintln(w, `{"authenticated": true}`)
			return
		}
		if r.URL.Path == "/auth/exchange_user_api_key" {
			w.WriteHeader(http.StatusOK)
			fmt.Fprintln(w, `{"accessToken": "tok_exchanged_123"}`)
			return
		}
		if strings.HasPrefix(r.URL.Path, "/v1/origin/") && r.Header.Get("Authorization") != "Bearer tok_exchanged_123" {
			w.WriteHeader(http.StatusUnauthorized)
			fmt.Fprintln(w, `{"error": "must exchange key_ first"}`)
			return
		}
		if r.URL.Path == "/mcp/readonly" {
			// Readonly sandbox returns isError: true on write attempts
			fmt.Fprintln(w, `{"jsonrpc":"2.0","id":3,"result":{"content":[{"type":"text","text":"read-only sandbox"}],"isError":true}}`)
			return
		}
		w.WriteHeader(http.StatusOK)
		fmt.Fprintln(w, `{"ok": true}`)
	}))
	defer ts.Close()

	var stdout, stderr bytes.Buffer
	c := &CLI{
		Endpoint: ts.URL,
		Token:    "key_test_token_12345",
		Stdout:   &stdout,
		Stderr:   &stderr,
	}

	err := c.Run([]string{"conformance", "--endpoint", ts.URL, "--token", "key_test", "--repo", "acme/demo"})
	if err != nil {
		t.Fatalf("run conformance failed: %v", err)
	}

	out := stdout.String()
	if !seenSession || seenLegacyUser {
		t.Errorf("expected GetCurrentUser to call /api/v1/auth/session (seenSession=%v, seenLegacyUser=%v)", seenSession, seenLegacyUser)
	}
	if !strings.Contains(out, "| Operation | Method | Route | Conformance | Latency |") {
		t.Errorf("expected markdown table header in conformance output, got:\n%s", out)
	}
	if !strings.Contains(out, "Conformance Score: 13 / 13 operations verified (100.0%)") {
		t.Errorf("expected 13 / 13 Conformance Score summary, got:\n%s", out)
	}
}
