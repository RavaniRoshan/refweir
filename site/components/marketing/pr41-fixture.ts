/**
 * Shared fixture for PR #41 across the hero verdict card and the guided review.
 * Every value is invented demo data matching Refweir's documented capability
 * lease hook (`internal/security/hook.go`) and merge ruleset engine
 * (`internal/engine/ruleset.go`). Nothing here calls the network.
 */

export type CheckState = 'pass' | 'stale' | 'blocked';

export interface FixtureDiffLine {
  line: number | null;
  kind: 'meta' | 'ctx' | 'add' | 'del';
  text: string;
  whitespaceOnly?: boolean;
}

export const PR41_FIXTURE = {
  repo: 'acme/checkout-service',
  repoUrl: 'http://localhost:8080/acme/checkout-service',
  cloneUrl: 'http://localhost:8080/acme/checkout-service.git',
  prNumber: 41,
  prTitle: 'Guard the refund path when the order is already captured',
  agent: 'claude-code',
  session: 'session 4c1e',
  authorLabel: 'agent/claude-code',
  reviewer: 'r.ravani',
  lease: {
    id: 'AG_7F3C_A91',
    scope: 'refs/heads/agent/refund-guard',
    allowedPrefix: 'refs/heads/agent/*',
    issuedAt: '14:02',
    expiresAt: '15:02',
    ttlLabel: '90 min TTL',
    remainingLabel: '43 min left',
    refProbes: [
      {
        ref: 'refs/heads/agent/refund-guard',
        allowed: true,
        outcome: 'allowed',
        explanation: 'Matches lease AG_7F3C_A91 (refs/heads/agent/*). Push reaches git-receive-pack.',
      },
      {
        ref: 'refs/heads/main',
        allowed: false,
        outcome: 'refused',
        explanation:
          'Outside lease AG_7F3C_A91. Rejected by pre-receive hook: refweir: lease scope denies ref refs/heads/main.',
      },
      {
        ref: 'refs/tags/v2.0.0',
        allowed: false,
        outcome: 'refused',
        explanation:
          'Outside lease AG_7F3C_A91. Tag creation is not in the granted ref prefix.',
      },
    ],
  },
  branch: 'agent/refund-guard',
  fullBranchRef: 'refs/heads/agent/refund-guard',
  baseBranch: 'main',
  baseSha: '4c1e8a2',
  headSha: '9f2c1ab',
  priorHeadSha: '3f8a1c0',
  commitCount: 3,
  pushLines: [
    { text: '$ git push origin agent/refund-guard', tone: 'cmd' as const },
    {
      text: 'remote: lease AG_7F3C_A91 · 88 min left · refs/heads/agent/refund-guard',
      tone: 'dim' as const,
    },
    { text: 'To http://localhost:8080/acme/checkout-service.git', tone: 'out' as const },
    {
      text: '   4c1e8a2..9f2c1ab  agent/refund-guard -> agent/refund-guard',
      tone: 'ok' as const,
    },
    { text: '3 commits accepted · recorded against lease AG_7F3C_A91', tone: 'dim' as const },
  ],
  refusedPushLines: [
    { text: '$ git push origin main', tone: 'cmd' as const },
    { text: 'remote: refweir: lease scope denies ref refs/heads/main', tone: 'err' as const },
    {
      text: 'remote: lease AG_7F3C_A91 only permits refs/heads/agent/refund-guard',
      tone: 'dim' as const,
    },
    { text: 'To http://localhost:8080/acme/checkout-service.git', tone: 'out' as const },
    { text: ' ! [remote rejected] main -> main (pre-receive hook declined)', tone: 'err' as const },
    {
      text: 'error: failed to push some refs to http://localhost:8080/acme/checkout-service.git',
      tone: 'out' as const,
    },
  ],
  checks: [
    {
      id: 'go-test',
      name: 'go test ./...',
      sha: '9f2c1ab',
      state: 'pass' as CheckState,
      badge: 'PASS',
      summary: '412 passed · 1m 12s',
      detail: 'Passed on commit 9f2c1ab (412 tests, 0 failures, 1m 12s).',
    },
    {
      id: 'web-build',
      name: 'web build',
      sha: '9f2c1ab',
      state: 'pass' as CheckState,
      badge: 'PASS',
      summary: 'static export · 38s',
      detail: 'Passed on commit 9f2c1ab (TypeScript check and Vite bundle in 38s).',
    },
    {
      id: 'lint-stale',
      name: 'lint (previous commit)',
      sha: '3f8a1c0',
      state: 'stale' as CheckState,
      badge: 'STALE',
      summary: 'ran on 3f8a1c0',
      detail:
        'Last passed on 3f8a1c0 before the branch moved to 9f2c1ab. Stale runs do not clear required rulesets.',
    },
  ],
  verdict: {
    statusLabel: 'MERGE BLOCKED',
    title: 'Merge blocked',
    reason: 'Checks passed on commit 9f2c1ab. One approving review is still required.',
    shortChecksSummary: 'go test ./... & web build passed on 9f2c1ab',
    policyBlocker: '1 approving review required (0 recorded on commit 9f2c1ab)',
    approvedStateTitle: 'Merge allowed (preview)',
    approvedStateReason:
      'Checks passed on commit 9f2c1ab and 1 approving review recorded by r.ravani.',
  },
  files: [
    { path: 'internal/review/gate.go', add: '+18', del: '−2' },
    { path: 'internal/review/gate_test.go', add: '+42', del: '−0' },
    { path: 'web/src/views/PullRequestView.tsx', add: '+9', del: '−4' },
  ],
  diffPath: 'internal/review/gate.go',
  diffProvenance: 'base 4c1e8a2 · head 9f2c1ab · merge-base 4c1e8a2',
  diffLines: [
    { line: 36, kind: 'meta', text: 'func (g *Gate) Decide(head string, checks []Check) Decision {' },
    { line: 37, kind: 'ctx', text: '    if len(checks) == 0 {' },
    { line: 38, kind: 'del', text: '-       return Decision{State: StatePending}' },
    { line: 38, kind: 'add', text: '+       return Decision{State: StateBlocked, Rule: "no-check-on-head"}' },
    { line: 39, kind: 'ctx', text: '    }' },
    { line: 40, kind: 'ctx', text: '    for _, c := range checks {' },
    { line: 41, kind: 'add', text: '+       if c.Commit != head {' },
    { line: 42, kind: 'add', text: '+           return Decision{State: StateBlocked, Rule: "stale-check"}' },
    { line: 43, kind: 'add', text: '+       }' },
    { line: 44, kind: 'ctx', text: '    }' },
    { line: 45, kind: 'del', text: '-   }', whitespaceOnly: true },
    { line: 45, kind: 'add', text: '+     }', whitespaceOnly: true },
    { line: 46, kind: 'add', text: '+   return Decision{State: StateAllowed}' },
    { line: 47, kind: 'ctx', text: '}' },
  ] satisfies FixtureDiffLine[],
} as const;
