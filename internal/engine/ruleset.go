// Package engine provides policy evaluation, branch/tag protection ruleset checking,
// and mergeability gate validation for refweir.dev.
package engine

import (
	"context"
	"fmt"
	"path/filepath"
	"strings"

	"github.com/RavaniRoshan/refweir/internal/store"
)

// MergeBlocker describes a condition preventing a pull request from being merged.
type MergeBlocker struct {
	Kind              string             `json:"kind"`
	Message           string             `json:"message"`
	RequiredApprovals *RequiredApprovals `json:"requiredApprovals,omitempty"`
	RequiredChecks    *RequiredChecks    `json:"requiredChecks,omitempty"`
}

// RequiredApprovals summarizes approval count requirements and current state.
type RequiredApprovals struct {
	RequiredCount int `json:"requiredCount"`
	ApprovedCount int `json:"approvedCount"`
}

// RequiredChecks summarizes required check runs and overall state.
type RequiredChecks struct {
	State  string         `json:"state"`
	Checks []CheckDetails `json:"checks"`
}

// CheckDetails holds details for an individual status check run.
type CheckDetails struct {
	Name     string         `json:"name"`
	CheckRun map[string]any `json:"checkRun,omitempty"`
}

// EvaluationResult contains the outcome of evaluating rulesets against a pull request or ref.
type EvaluationResult struct {
	Allowed  bool
	Verdict  string // "mergeable" | "blocked"
	Blockers []MergeBlocker
}

// PushBlocker describes a condition preventing a push or direct commit to a ref.
type PushBlocker struct {
	Kind    string `json:"kind"`
	Message string `json:"message"`
}

// PushEvaluationResult contains the outcome of evaluating rulesets against a push or direct commit.
type PushEvaluationResult struct {
	Allowed  bool
	Verdict  string // "allowed" | "blocked"
	Blockers []PushBlocker
}

// MergeEvaluationOptions contains optional contextual arguments for evaluating rulesets on a PR or merge attempt.
type MergeEvaluationOptions struct {
	MergeMethod          string // "merge", "squash", "rebase"
	CommitsSigned        *bool  // if set, true means all commits have verified signatures
	UnsignedCommitsCount int    // count of unsigned or invalid commits
}

// EvaluateMerge evaluates merge protection rulesets for a target pull request.
func EvaluateMerge(
	ctx context.Context,
	rulesets []store.Ruleset,
	defaultBranch string,
	baseRef string,
	actingUserID string,
	actingAppID string,
	approvedReviewCount int,
	checkRuns []store.CheckRun,
) EvaluationResult {
	return EvaluateMergeWithOptions(ctx, rulesets, defaultBranch, baseRef, actingUserID, actingAppID, approvedReviewCount, checkRuns, MergeEvaluationOptions{})
}

// EvaluateMergeWithOptions evaluates merge protection rulesets for a target pull request,
// including linear history and commit signature constraints.
func EvaluateMergeWithOptions(
	ctx context.Context,
	rulesets []store.Ruleset,
	defaultBranch string,
	baseRef string,
	actingUserID string,
	actingAppID string,
	approvedReviewCount int,
	checkRuns []store.CheckRun,
	opts MergeEvaluationOptions,
) EvaluationResult {
	var blockers []MergeBlocker

	for _, rs := range rulesets {
		if rs.Enforcement != "active" {
			continue
		}
		if rs.Kind != "merge_branch" {
			continue
		}

		if !refApplies(baseRef, rs.IncludedRefNames, rs.ExcludedRefNames, defaultBranch) {
			continue
		}

		if canBypass(rs.BypassActors, actingUserID, actingAppID, true) {
			continue
		}

		for _, rule := range rs.Rules {
			switch rule.RuleType {
			case "pull_request":
				reqApprovals := 1
				if rawCount, ok := rule.Parameters["requiredApprovingReviewCount"]; ok {
					switch v := rawCount.(type) {
					case float64:
						reqApprovals = int(v)
					case int:
						reqApprovals = v
					}
				}
				if approvedReviewCount < reqApprovals {
					blockers = append(blockers, MergeBlocker{
						Kind:    "required_approvals",
						Message: fmt.Sprintf("Approving review count is %d; %d required. Request reviews and wait for the required approvals.", approvedReviewCount, reqApprovals),
						RequiredApprovals: &RequiredApprovals{
							RequiredCount: reqApprovals,
							ApprovedCount: approvedReviewCount,
						},
					})
				}

			case "require_linear_history":
				if opts.MergeMethod != "" && opts.MergeMethod != "squash" && opts.MergeMethod != "rebase" {
					blockers = append(blockers, MergeBlocker{
						Kind:    "require_linear_history",
						Message: "Linear history is required. Merge commits are not allowed; use squash or rebase merge.",
					})
				}

			case "require_signed_commits":
				if opts.UnsignedCommitsCount > 0 || (opts.CommitsSigned != nil && !*opts.CommitsSigned) {
					blockers = append(blockers, MergeBlocker{
						Kind:    "require_signed_commits",
						Message: fmt.Sprintf("Commits must be cryptographically signed (%d unsigned or invalid commits detected).", max(1, opts.UnsignedCommitsCount)),
					})
				}

			case "require_status_checks":
				rawChecks, ok := rule.Parameters["requiredChecks"]
				if !ok {
					continue
				}
				checkList, ok := rawChecks.([]any)
				if !ok || len(checkList) == 0 {
					continue
				}

				var missing []CheckDetails
				for _, rc := range checkList {
					m, ok := rc.(map[string]any)
					if !ok {
						continue
					}
					checkName, _ := m["name"].(string)
					if checkName == "" {
						checkName, _ = m["context"].(string)
					}
					groupKey, _ := m["groupKey"].(string)
					runKey, _ := m["runKey"].(string)

					passed := false
					var matchedRun *store.CheckRun
					for _, cr := range checkRuns {
						// Match on runKey or groupKey or name
						keyMatch := false
						if runKey != "" && cr.Key == runKey {
							keyMatch = true
						} else if runKey == "" && groupKey != "" && cr.Key == groupKey {
							keyMatch = true
						} else if checkName != "" && cr.Name == checkName {
							keyMatch = true
						}

						if keyMatch {
							matchedRun = &cr
							if cr.Status == "completed" && (cr.Conclusion == "success" || cr.Conclusion == "neutral" || cr.Conclusion == "skipped") {
								passed = true
							}
							break
						}
					}

					if !passed {
						name := checkName
						if name == "" {
							name = runKey
						}
						if name == "" {
							name = groupKey
						}
						cd := CheckDetails{Name: name}
						if matchedRun != nil {
							cd.CheckRun = map[string]any{
								"id":         matchedRun.ID,
								"name":       matchedRun.Name,
								"status":     matchedRun.Status,
								"conclusion": matchedRun.Conclusion,
							}
						}
						missing = append(missing, cd)
					}
				}

				if len(missing) > 0 {
					blockers = append(blockers, MergeBlocker{
						Kind:    "required_checks",
						Message: "Required status checks are pending or failing. Wait for checks to finish or fix the failing checks.",
						RequiredChecks: &RequiredChecks{
							State:  "pending",
							Checks: missing,
						},
					})
				}
			}
		}
	}

	if len(blockers) > 0 {
		return EvaluationResult{
			Allowed:  false,
			Verdict:  "blocked",
			Blockers: blockers,
		}
	}

	return EvaluationResult{
		Allowed: true,
		Verdict: "mergeable",
	}
}

func refApplies(refName string, included, excluded []string, defaultBranch string) bool {
	// Canonicalize
	canon := refName
	if !strings.HasPrefix(canon, "refs/") {
		canon = "refs/heads/" + canon
	}

	incMatch := false
	for _, inc := range included {
		if refMatches(canon, inc, defaultBranch) {
			incMatch = true
			break
		}
	}
	if !incMatch && len(included) > 0 {
		return false
	}

	for _, exc := range excluded {
		if refMatches(canon, exc, defaultBranch) {
			return false
		}
	}

	return true
}

func refMatches(canonRef, pattern, defaultBranch string) bool {
	if pattern == "~ALL" {
		return true
	}
	if pattern == "~DEFAULT_BRANCH" {
		return canonRef == "refs/heads/"+defaultBranch
	}

	patCanon := pattern
	if !strings.HasPrefix(patCanon, "refs/") {
		patCanon = "refs/heads/" + patCanon
	}

	if patCanon == canonRef {
		return true
	}

	matched, err := filepath.Match(patCanon, canonRef)
	if err == nil && matched {
		return true
	}
	return false
}

func canBypass(actors []store.RulesetBypassActor, actingUserID, actingAppID string, isPR bool) bool {
	for _, a := range actors {
		if a.BypassMode == "always" || (isPR && a.BypassMode == "pull_request_only") {
			if a.User != nil && a.User.ID != "" && a.User.ID == actingUserID {
				return true
			}
			if a.App != nil && a.App.ID != "" && a.App.ID == actingAppID {
				return true
			}
		}
	}
	return false
}

// Engine evaluates rulesets and policies.
type Engine struct {
	db *store.DB
}

// New creates a new ruleset Engine.
func New(db *store.DB) *Engine {
	return &Engine{db: db}
}

// RequiredReviewCount returns the required approving review count for a target ref based on rulesets.
func (e *Engine) RequiredReviewCount(ctx context.Context, repoID, baseRef string) int {
	if e == nil || e.db == nil {
		return 0
	}
	repo, err := e.db.GetRepoByID(ctx, repoID)
	if err != nil {
		return 0
	}
	rulesets, err := e.db.ListRulesets(ctx, repoID)
	if err != nil {
		return 0
	}
	maxReq := 0
	for _, rs := range rulesets {
		if rs.Enforcement != "active" || rs.Kind != "merge_branch" {
			continue
		}
		if !refApplies(baseRef, rs.IncludedRefNames, rs.ExcludedRefNames, repo.DefaultBranch) {
			continue
		}
		for _, rule := range rs.Rules {
			if rule.RuleType == "pull_request" {
				reqApprovals := 1
				if rawCount, ok := rule.Parameters["requiredApprovingReviewCount"]; ok {
					switch v := rawCount.(type) {
					case float64:
						reqApprovals = int(v)
					case int:
						reqApprovals = v
					}
				}
				if reqApprovals > maxReq {
					maxReq = reqApprovals
				}
			}
		}
	}
	return maxReq
}

// EvaluateMerge evaluates merge protection rulesets for a target pull request.
func (e *Engine) EvaluateMerge(
	ctx context.Context,
	rulesets []store.Ruleset,
	defaultBranch string,
	baseRef string,
	actingUserID string,
	actingAppID string,
	approvedReviewCount int,
	checkRuns []store.CheckRun,
) EvaluationResult {
	return EvaluateMerge(ctx, rulesets, defaultBranch, baseRef, actingUserID, actingAppID, approvedReviewCount, checkRuns)
}

// EvaluateMergeWithOptions evaluates merge protection rulesets for a target pull request with options.
func (e *Engine) EvaluateMergeWithOptions(
	ctx context.Context,
	rulesets []store.Ruleset,
	defaultBranch string,
	baseRef string,
	actingUserID string,
	actingAppID string,
	approvedReviewCount int,
	checkRuns []store.CheckRun,
	opts MergeEvaluationOptions,
) EvaluationResult {
	return EvaluateMergeWithOptions(ctx, rulesets, defaultBranch, baseRef, actingUserID, actingAppID, approvedReviewCount, checkRuns, opts)
}

// EvaluatePush evaluates push protection rulesets for a target ref (e.g. refs/heads/main).
func EvaluatePush(
	ctx context.Context,
	rulesets []store.Ruleset,
	defaultBranch string,
	targetRef string,
	actingUserID string,
	actingAppID string,
	isDeletion bool,
	isForcePush bool,
) PushEvaluationResult {
	var blockers []PushBlocker

	for _, rs := range rulesets {
		if rs.Enforcement != "active" {
			continue
		}
		if rs.Kind != "push_branch" && rs.Kind != "merge_branch" && rs.Kind != "push_repository" {
			continue
		}

		if !refApplies(targetRef, rs.IncludedRefNames, rs.ExcludedRefNames, defaultBranch) {
			continue
		}

		if canBypass(rs.BypassActors, actingUserID, actingAppID, false) {
			continue
		}

		for _, rule := range rs.Rules {
			switch rule.RuleType {
			case "pull_request":
				blockers = append(blockers, PushBlocker{
					Kind:    "pull_request_required",
					Message: fmt.Sprintf("Direct pushes to %s are blocked. Changes must be made through a pull request.", targetRef),
				})

			case "block_deletions", "deletion":
				if isDeletion {
					blockers = append(blockers, PushBlocker{
						Kind:    "block_deletions",
						Message: fmt.Sprintf("Deletion of protected ref %s is prohibited.", targetRef),
					})
				}

			case "block_force_pushes", "non_fast_forward":
				if isForcePush {
					blockers = append(blockers, PushBlocker{
						Kind:    "block_force_pushes",
						Message: fmt.Sprintf("Force pushes (non-fast-forward updates) to protected ref %s are prohibited.", targetRef),
					})
				}
			}
		}
	}

	allowed := len(blockers) == 0
	verdict := "allowed"
	if !allowed {
		verdict = "blocked"
	}

	return PushEvaluationResult{
		Allowed:  allowed,
		Verdict:  verdict,
		Blockers: blockers,
	}
}

// EvaluatePush evaluates push protection rulesets for a target ref.
func (e *Engine) EvaluatePush(
	ctx context.Context,
	rulesets []store.Ruleset,
	defaultBranch string,
	targetRef string,
	actingUserID string,
	actingAppID string,
	isDeletion bool,
	isForcePush bool,
) PushEvaluationResult {
	return EvaluatePush(ctx, rulesets, defaultBranch, targetRef, actingUserID, actingAppID, isDeletion, isForcePush)
}
