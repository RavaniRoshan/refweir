package security

import (
	"bufio"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"os"
	"os/exec"
	"regexp"
	"strings"
	"time"

	"refweir.dev/internal/audit"
	"refweir.dev/internal/engine"
	"refweir.dev/internal/metrics"
	"refweir.dev/internal/store"
)

var revRegex = regexp.MustCompile(`^[0-9a-fA-F]{40,64}$`)

// PreReceiveHook processes standard Git pre-receive input lines:
// <old-rev> <new-rev> <ref-name>
// It diffs commits and rejects any push containing detected secrets.
func PreReceiveHook(r io.Reader, stderr io.Writer) error {
	ctx, cancel := context.WithTimeout(context.Background(), 15*time.Second)
	defer cancel()

	scanner := bufio.NewScanner(r)
	var allViolations []SecretViolation

	leaseID := os.Getenv("REFWEIR_LEASE_ID")
	leaseAgent := os.Getenv("REFWEIR_LEASE_AGENT_ID")
	leaseActive := os.Getenv("REFWEIR_LEASE_TOKEN") != "" || leaseID != ""

	actor := "git-client"
	actorType := "user"
	if leaseActive {
		actor = leaseAgent
		if actor == "" {
			actor = "agent:unknown"
		}
		actorType = "agent"
	}

	var rulesets []store.Ruleset
	if rsJSON := os.Getenv("REFWEIR_RULESETS_JSON"); rsJSON != "" {
		_ = json.Unmarshal([]byte(rsJSON), &rulesets)
	}
	defaultBranch := os.Getenv("REFWEIR_DEFAULT_BRANCH")
	if defaultBranch == "" {
		defaultBranch = "main"
	}

	auditRejection := func(action, refName, details string) {
		ev := audit.Event{
			Actor:     actor,
			ActorType: actorType,
			Action:    action,
			Resource:  refName,
			Severity:  audit.SeverityWarning,
			Details:   details,
		}
		if leaseID != "" {
			ev.Metadata = map[string]interface{}{"leaseId": leaseID}
		}
		_ = audit.Log(ev)
	}

	for scanner.Scan() {
		line := strings.TrimSpace(scanner.Text())
		if line == "" {
			continue
		}
		parts := strings.Fields(line)
		if len(parts) < 3 {
			continue
		}
		oldRev, newRev, refName := parts[0], parts[1], parts[2]

		if !revRegex.MatchString(oldRev) || !revRegex.MatchString(newRev) {
			fmt.Fprintf(stderr, "remote: error: Invalid git revision format\n")
			return fmt.Errorf("invalid git revision format: %s..%s", oldRev, newRev)
		}

		// Agent capability lease enforcement
		if leaseActive {
			if expStr := os.Getenv("REFWEIR_LEASE_EXPIRES_AT"); expStr != "" {
				if exp, err := time.Parse(time.RFC3339, expStr); err == nil && time.Now().UTC().After(exp) {
					auditRejection("agent.lease_rejected", refName, "Lease expired before push was processed")
					fmt.Fprintf(stderr, "remote: refweir: lease scope denies ref %s (capability lease expired at %s)\n", refName, expStr)
					return fmt.Errorf("agent capability lease expired")
				}
			}

			// Path traversal check
			if strings.Contains(refName, "..") || strings.Contains(refName, `\`) || strings.Contains(refName, "//") {
				auditRejection("agent.lease_rejected", refName, "Ref contains path traversal characters")
				fmt.Fprintf(stderr, "remote: refweir: lease scope denies ref %s (invalid path characters)\n", refName)
				return fmt.Errorf("agent capability lease ref path traversal prohibited: %s", refName)
			}

			// Disallowed ref prefixes (e.g. main, master)
			if disallowedStr := os.Getenv("REFWEIR_LEASE_DISALLOWED_REFS"); disallowedStr != "" {
				disallowed := strings.Split(disallowedStr, ",")
				for _, dis := range disallowed {
					if dis != "" && matchRefPrefix(refName, dis) {
						auditRejection("agent.lease_rejected", refName, "Lease prohibited modification of disallowed ref prefix "+dis)
						fmt.Fprintf(stderr, "remote: refweir: lease scope denies ref %s (matches disallowed prefix %s)\n", refName, dis)
						return fmt.Errorf("agent capability lease ref prohibited: %s", refName)
					}
				}
			}

			// Allowed ref prefixes (default: refs/heads/agent/)
			allowedStr := os.Getenv("REFWEIR_LEASE_ALLOWED_REFS")
			if allowedStr == "" {
				allowedStr = "refs/heads/agent/"
			}
			allowed := strings.Split(allowedStr, ",")
			permitted := false
			for _, allow := range allowed {
				if allow != "" && matchRefPrefix(refName, allow) {
					permitted = true
					break
				}
			}
			if !permitted {
				auditRejection("agent.lease_rejected", refName, "Ref is outside the lease's allowed prefixes")
				fmt.Fprintf(stderr, "remote: refweir: lease scope denies ref %s (permitted prefixes: %s)\n", refName, allowedStr)
				return fmt.Errorf("agent capability lease ref violation: %s", refName)
			}

			// Agents under lease cannot delete refs
			if strings.Trim(newRev, "0") == "" {
				auditRejection("agent.lease_rejected", refName, "Lease does not permit deleting refs")
				fmt.Fprintf(stderr, "remote: refweir: lease scope denies ref %s\n", refName)
				fmt.Fprintf(stderr, "remote: error: GH007: Agent capability lease does not permit deleting refs\n")
				return fmt.Errorf("agent capability lease deletion prohibited")
			}
		}

		isDeletion := strings.Trim(newRev, "0") == ""
		isForcePush := false
		if !isDeletion && strings.Trim(oldRev, "0") != "" {
			ancestorCheck := exec.CommandContext(ctx, "git", "merge-base", "--is-ancestor", "--", oldRev, newRev) // #nosec G204 -- git subprocess invoked with repository-scoped, validated paths
			if err := ancestorCheck.Run(); err != nil {
				isForcePush = true
			}
		}

		if len(rulesets) > 0 {
			pushEval := engine.EvaluatePush(ctx, rulesets, defaultBranch, refName, actor, "", isDeletion, isForcePush)
			if !pushEval.Allowed {
				auditRejection("security.ruleset_push_blocked", refName, pushEval.Blockers[0].Message)
				fmt.Fprintf(stderr, "remote: error: GH006: Protected branch update failed for %s\n", refName)
				fmt.Fprintf(stderr, "remote: error: %s\n", pushEval.Blockers[0].Message)
				return fmt.Errorf("ruleset push violation: %s", pushEval.Blockers[0].Message)
			}
		}

		// Ref deletion: all zeros
		if isDeletion {
			if refName == "refs/heads/main" || refName == "refs/heads/master" {
				auditRejection("security.protected_branch_blocked", refName, "Deletion of protected default branch was blocked")
				fmt.Fprintf(stderr, "remote: error: GH006: Protected branch update failed for %s\n", refName)
				fmt.Fprintf(stderr, "remote: error: Deletion of protected default branch is prohibited\n")
				return fmt.Errorf("protected branch deletion rejected")
			}
			continue
		}

		// Force-push detection (non-fast-forward) on protected default branches
		if isForcePush && (refName == "refs/heads/main" || refName == "refs/heads/master") {
			auditRejection("security.protected_branch_blocked", refName, "Non-fast-forward update to protected default branch was blocked")
			fmt.Fprintf(stderr, "remote: error: GH006: Protected branch update failed for %s\n", refName)
			fmt.Fprintf(stderr, "remote: error: Force-push (non-fast-forward update) to protected branch is not permitted\n")
			return fmt.Errorf("protected branch force-push rejected")
		}

		var cmd *exec.Cmd
		if strings.Trim(oldRev, "0") == "" {
			// New branch/ref: diff against Git's canonical empty tree hash
			cmd = exec.CommandContext(ctx, "git", "diff", "--", "4b825dc642cb6eb9a060e54bf8d69288fbee4904", newRev) // #nosec G204 -- git subprocess invoked with repository-scoped, validated paths
		} else {
			cmd = exec.CommandContext(ctx, "git", "diff", "--", oldRev, newRev) // #nosec G204 -- git subprocess invoked with repository-scoped, validated paths
		}

		diffOut, err := cmd.Output()
		if err != nil {
			// Fallback to git log -p if diff against empty tree fails
			cmd = exec.CommandContext(ctx, "git", "log", "-p", "-n", "25", newRev) // #nosec G204 -- git subprocess invoked with repository-scoped, validated paths
			diffOut, _ = cmd.Output()
		}

		if len(diffOut) > 0 {
			violations := DefaultScanner.ScanDiff(refName, diffOut)
			allViolations = append(allViolations, violations...)
		}
	}

	if len(allViolations) > 0 {
		metrics.DefaultRegistry.IncSecretPushBlocks()
		ev := audit.Event{
			Actor:     actor,
			ActorType: actorType,
			Action:    "security.secret_push_blocked",
			Resource:  allViolations[0].Path,
			Severity:  audit.SeverityCritical,
			Details:   fmt.Sprintf("Blocked push containing %d detected secret(s)", len(allViolations)),
		}
		if leaseID != "" {
			ev.Metadata = map[string]interface{}{"leaseId": leaseID}
		}
		_ = audit.Log(ev)
		fmt.Fprintln(stderr, FormatPushRejection(allViolations))
		return fmt.Errorf("push rejected: sensitive credentials detected")
	}

	return nil
}

func matchRefPrefix(refName, prefix string) bool {
	if refName == prefix {
		return true
	}
	if !strings.HasSuffix(prefix, "/") {
		prefix = prefix + "/"
	}
	return strings.HasPrefix(refName, prefix)
}
