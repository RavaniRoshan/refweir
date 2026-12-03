package security

import (
	"bytes"
	"strings"
	"testing"

	"refweir.dev/internal/audit"
)

func TestPreReceiveHookRejection(t *testing.T) {
	// Simulate input to hook where git diff would return diff content
	// If input is empty lines, hook should pass cleanly
	input := bytes.NewBufferString("\n")
	var stderr bytes.Buffer

	err := PreReceiveHook(input, &stderr)
	if err != nil {
		t.Fatalf("expected nil error on empty input, got: %v", err)
	}

	// Test ScanFile directly
	dummyKey := "AKIA" + "1234567890ABCDEF"
	sampleCodeWithSecret := []byte("package main\n\nconst AWS_KEY = \"" + dummyKey + "\"\n")
	violations := DefaultScanner.ScanFile("main.go", sampleCodeWithSecret)
	if len(violations) != 1 {
		t.Fatalf("expected 1 violation, got %d", len(violations))
	}
	if violations[0].PatternID != "aws-access-key" {
		t.Errorf("expected aws-access-key pattern, got %s", violations[0].PatternID)
	}

	rejectionMsg := FormatPushRejection(violations)
	if !strings.Contains(rejectionMsg, "PUSH REJECTED") {
		t.Errorf("expected rejection header, got: %s", rejectionMsg)
	}
}

func TestPreReceiveHook_ProtectedBranchProtection(t *testing.T) {
	// Attempting to delete protected default branch refs/heads/main
	input := bytes.NewBufferString("1111111111111111111111111111111111111111 0000000000000000000000000000000000000000 refs/heads/main\n")
	var stderr bytes.Buffer
	err := PreReceiveHook(input, &stderr)
	if err == nil {
		t.Fatalf("expected error rejecting deletion of protected branch main, got nil")
	}
	if !strings.Contains(stderr.String(), "GH006") {
		t.Errorf("expected GH006 error code in stderr, got: %s", stderr.String())
	}

	// Deleting a feature branch should not trigger the protected branch deletion error
	inputFeat := bytes.NewBufferString("1111111111111111111111111111111111111111 0000000000000000000000000000000000000000 refs/heads/feature-x\n")
	var stderrFeat bytes.Buffer
	errFeat := PreReceiveHook(inputFeat, &stderrFeat)
	if errFeat != nil {
		t.Fatalf("expected feature branch deletion to succeed without error, got: %v", errFeat)
	}
}

func TestPreReceiveHook_AgentLeaseEnforcement(t *testing.T) {
	t.Setenv("REFWEIR_LEASE_TOKEN", "dummy.jwt.token")
	t.Setenv("REFWEIR_LEASE_ALLOWED_REFS", "refs/heads/agent/")
	t.Setenv("REFWEIR_LEASE_DISALLOWED_REFS", "refs/heads/main,refs/heads/master")
	t.Setenv("REFWEIR_LEASE_EXPIRES_AT", "2099-01-01T00:00:00Z")

	// 1. Push to refs/heads/agent/branch passes
	inputValid := bytes.NewBufferString("1111111111111111111111111111111111111111 2222222222222222222222222222222222222222 refs/heads/agent/feature-fix\n")
	var stderrValid bytes.Buffer
	if err := PreReceiveHook(inputValid, &stderrValid); err != nil {
		t.Fatalf("expected valid agent lease push to pass, got: %v (stderr: %s)", err, stderrValid.String())
	}

	// 2. Push to refs/heads/main under lease fails
	inputMain := bytes.NewBufferString("1111111111111111111111111111111111111111 2222222222222222222222222222222222222222 refs/heads/main\n")
	var stderrMain bytes.Buffer
	if err := PreReceiveHook(inputMain, &stderrMain); err == nil {
		t.Fatal("expected lease push to main to be rejected, but got nil error")
	} else if !strings.Contains(stderrMain.String(), "lease scope denies") {
		t.Fatalf("expected lease denial error, got: %s", stderrMain.String())
	}

	// 3. Push to refs/heads/user-branch (outside allowed prefixes) fails
	inputOther := bytes.NewBufferString("1111111111111111111111111111111111111111 2222222222222222222222222222222222222222 refs/heads/user-branch\n")
	var stderrOther bytes.Buffer
	if err := PreReceiveHook(inputOther, &stderrOther); err == nil {
		t.Fatal("expected lease push to unauthorized ref to be rejected, but got nil error")
	} else if !strings.Contains(stderrOther.String(), "lease scope denies") {
		t.Fatalf("expected lease denial error, got: %s", stderrOther.String())
	}

	// 4. Ref deletion under lease fails
	inputDel := bytes.NewBufferString("1111111111111111111111111111111111111111 0000000000000000000000000000000000000000 refs/heads/agent/feature-fix\n")
	var stderrDel bytes.Buffer
	if err := PreReceiveHook(inputDel, &stderrDel); err == nil {
		t.Fatal("expected lease ref deletion to be rejected, got nil error")
	} else if !strings.Contains(stderrDel.String(), "lease scope denies") {
		t.Fatalf("expected deletion prohibited error, got: %s", stderrDel.String())
	}

	// 5. Expired lease fails
	t.Setenv("REFWEIR_LEASE_EXPIRES_AT", "2020-01-01T00:00:00Z")
	inputExpired := bytes.NewBufferString("1111111111111111111111111111111111111111 2222222222222222222222222222222222222222 refs/heads/agent/feature-fix\n")
	var stderrExpired bytes.Buffer
	if err := PreReceiveHook(inputExpired, &stderrExpired); err == nil {
		t.Fatal("expected expired lease push to be rejected, got nil error")
	} else if !strings.Contains(stderrExpired.String(), "lease scope denies") {
		t.Fatalf("expected lease has expired error, got: %s", stderrExpired.String())
	}
}

func TestPreReceiveHook_AuditsLeaseAndProtectedBranchRejections(t *testing.T) {
	var auditBuf bytes.Buffer
	prevLogger := audit.DefaultLogger
	audit.SetDefaultLogger(audit.NewLogger(&auditBuf))
	t.Cleanup(func() { audit.SetDefaultLogger(prevLogger) })

	t.Setenv("REFWEIR_LEASE_TOKEN", "dummy.jwt.token")
	t.Setenv("REFWEIR_LEASE_ID", "lease-audit-1")
	t.Setenv("REFWEIR_LEASE_AGENT_ID", "agent-audit")
	t.Setenv("REFWEIR_LEASE_ALLOWED_REFS", "refs/heads/agent/")
	t.Setenv("REFWEIR_LEASE_DISALLOWED_REFS", "refs/heads/main")
	t.Setenv("REFWEIR_LEASE_EXPIRES_AT", "2099-01-01T00:00:00Z")

	// Lease rejection must be recorded with actor, lease, and ref metadata.
	inputMain := bytes.NewBufferString("1111111111111111111111111111111111111111 2222222222222222222222222222222222222222 refs/heads/main\n")
	var stderrMain bytes.Buffer
	if err := PreReceiveHook(inputMain, &stderrMain); err == nil {
		t.Fatal("expected lease push to main to be rejected")
	}
	out := auditBuf.String()
	for _, want := range []string{"agent.lease_rejected", "agent-audit", "lease-audit-1", "refs/heads/main", "warning"} {
		if !strings.Contains(out, want) {
			t.Fatalf("expected audit event to contain %q, got: %s", want, out)
		}
	}

	// Protected-branch rejection outside a lease must also be audited.
	t.Setenv("REFWEIR_LEASE_TOKEN", "")
	t.Setenv("REFWEIR_LEASE_ID", "")
	auditBuf.Reset()
	inputDelete := bytes.NewBufferString("1111111111111111111111111111111111111111 0000000000000000000000000000000000000000 refs/heads/main\n")
	var stderrDelete bytes.Buffer
	if err := PreReceiveHook(inputDelete, &stderrDelete); err == nil {
		t.Fatal("expected protected branch deletion to be rejected")
	}
	if !strings.Contains(auditBuf.String(), "security.protected_branch_blocked") {
		t.Fatalf("expected protected branch audit event, got: %s", auditBuf.String())
	}
}

func TestPreReceiveHook_RulesetEvaluation(t *testing.T) {
	rsJSON := `[
		{
			"enforcement": "active",
			"kind": "push_branch",
			"includedRefNames": ["refs/heads/main"],
			"rules": [{"ruleType": "pull_request"}]
		},
		{
			"enforcement": "active",
			"kind": "push_branch",
			"includedRefNames": ["refs/heads/release/*"],
			"rules": [{"ruleType": "block_deletions"}]
		}
	]`
	t.Setenv("REFWEIR_RULESETS_JSON", rsJSON)
	t.Setenv("REFWEIR_DEFAULT_BRANCH", "main")
	t.Setenv("REFWEIR_LEASE_TOKEN", "")
	t.Setenv("REFWEIR_LEASE_ID", "")

	// 1. Direct push to main blocked by pull_request rule
	inputMain := bytes.NewBufferString("1111111111111111111111111111111111111111 2222222222222222222222222222222222222222 refs/heads/main\n")
	var stderrMain bytes.Buffer
	if err := PreReceiveHook(inputMain, &stderrMain); err == nil {
		t.Fatal("expected direct push to main to be rejected by ruleset")
	} else if !strings.Contains(stderrMain.String(), "GH006") || !strings.Contains(stderrMain.String(), "Direct pushes to refs/heads/main are blocked") {
		t.Fatalf("unexpected stderr output: %s", stderrMain.String())
	}

	// 2. Deletion of release branch blocked by block_deletions rule
	inputDel := bytes.NewBufferString("1111111111111111111111111111111111111111 0000000000000000000000000000000000000000 refs/heads/release/v1.0\n")
	var stderrDel bytes.Buffer
	if err := PreReceiveHook(inputDel, &stderrDel); err == nil {
		t.Fatal("expected deletion of release/v1.0 to be rejected by ruleset")
	} else if !strings.Contains(stderrDel.String(), "Deletion of protected ref refs/heads/release/v1.0 is prohibited") {
		t.Fatalf("unexpected stderr output: %s", stderrDel.String())
	}
}

func TestFormatPushRejection_RefweirBrand(t *testing.T) {
	msg := FormatPushRejection([]SecretViolation{
		{Path: "app.go", LineNumber: 12, Description: "API key", PatternID: "test-key", Snippet: "sk_t...1234"},
	})
	if strings.Contains(msg, "EXIST.IO") {
		t.Errorf("FormatPushRejection contains legacy brand: %s", msg)
	}
	if !strings.Contains(msg, "[REFWEIR SECURITY: PUSH REJECTED]") {
		t.Errorf("FormatPushRejection missing Refweir header: %s", msg)
	}
}

func TestPreReceiveHook_DeletionUnderLeaseIncludesGH007(t *testing.T) {
	t.Setenv("REFWEIR_LEASE_TOKEN", "dummy.jwt.token")
	t.Setenv("REFWEIR_LEASE_ALLOWED_REFS", "refs/heads/agent/")
	t.Setenv("REFWEIR_LEASE_EXPIRES_AT", "2099-01-01T00:00:00Z")

	input := bytes.NewBufferString("1111111111111111111111111111111111111111 0000000000000000000000000000000000000000 refs/heads/agent/fix\n")
	var stderr bytes.Buffer
	err := PreReceiveHook(input, &stderr)
	if err == nil {
		t.Fatal("expected ref deletion under lease to be rejected")
	}
	if !strings.Contains(stderr.String(), "GH007") {
		t.Errorf("stderr = %q, want GH007 code for lease deletion refusal", stderr.String())
	}
}
