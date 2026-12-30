# Refweir User Onboarding — Design & Implementation Plan

**Status:** Implemented · **Date:** 2026-12-30 · **Commit:** pending
**Scope:** First-run experience from binary install through first merged agent pull request, plus resumable setup for returning operators.
**Design basis:** `docs/origin-ui-reference.md` (Origin-inspired grammar and battle-tested UX findings), `web/src/styles/origin.css`, `scripts/test_first_run.sh`, and live REST/MCP/CLI surfaces.

---

## 1. Problems in the current onboarding

| Problem | Evidence | Consequence |
| :--- | :--- | :--- |
| Fabricated CLI commands | `ProductTour.tsx:87` `refweir auth token create ...`, `:181` `./scripts/seed.sh && refweir agent loop --repo demo/agent-lab` — neither exists in `cmd/refweir` or `scripts/` | First command fails immediately; user loses trust. |
| Hardcoded endpoint and placeholder token | `ProductTour.tsx:139-141` `http://127.0.0.1:8080/mcp`, `Bearer <YOUR_TOKEN>` | Wrong when `REFWEIR_LISTEN_ADDR` is overridden; config never works until manually edited. |
| No live state detection | `App.tsx:159-168` opens tour solely from `localStorage` | Existing repos/tokens still show "create your first token"; dismissed tour never resurfaces until reset. |
| Progress not carried between steps | `ProductTour.tsx:41` `completedSteps` is local component state only | A token created in Step 1 does not flow into Step 2's MCP JSON; closing loses progress. |
| API contract mismatch | `api.ts:1385` sends `scopes: string[]`; `internal/auth/web_auth.go:518` expects `Scopes string` | In-app token creation returns 400 Invalid JSON. |

---

## 2. Design principles

1. **Every command must be runnable.** Commands come from `/api/v1/system/info` (`publicUrl`, `mcpUrl`, `gitHttpUrl`, `sshAddr`, `version`, `demoMode`) and the first real repository's `clone_url`. No invented CLI subcommands.
2. **State comes from the server, not just localStorage.** Live API signals (repos, tokens, SSH keys, PRs) are the source of truth for what is done; localStorage stores only user preferences (`dismissed`, `activeStep`, `manualOverrides`) under a versioned key.
3. **Token flows forward exactly once.** A token created in Step 1 is held in memory/sessionStorage for the current browser session, revealed once with a copy affordance, and injected into Step 2's MCP JSON. It is never written to localStorage permanently or to public HTML.
4. **Never block; always resumable.** Skip closes the modal but leaves a persistent "Finish setup (N/4)" entry in the sidebar; auto-open happens only when the server has zero repos and the user has not dismissed or completed.
5. **Authentic empty states.** Live mode never flashes demo data; demo mode is explicitly labelled and gated by `isDemoModeActive()` (`AGENTS.md` invariant #1).
6. **Origin-inspired grammar, Refweir tokens.** Filled nav pills, hairline cards, dense tables, `origin-callout`, `origin-status-pill`, `origin-kbd`, 120–180 ms transitions, `prefers-reduced-motion` honored, React Aria `Dialog` focus management. No Origin/Cursor branding.

---

## 3. Information architecture — 4 steps

| Step | ID | Purpose | Completion signal (server) | User action |
| :--- | :--- | :--- | :--- | :--- |
| 0 | `bootstrap` | Install, bootstrap admin, start daemon | `/api/v1/repos` returns ≥ 1 repo | Copy install / bootstrap / start commands; port-override docs |
| 1 | `token` | Create a real API token | `/api/v1/user/tokens` returns ≥ 1 token, or bootstrap key captured | Click **Create token** (`POST /api/v1/user/tokens`) or copy bootstrap API key; reveal + copy once |
| 2 | `connect` | Configure agent MCP endpoint | User marks connected (cannot be verified server-side until an MCP call arrives) | Copy generated MCP JSON using real `mcpUrl` + current token; choose client (Claude Code / Cursor / Cline / Codex); note `/mcp/readonly` |
| 3 | `first-loop` | Lease → clone → branch → push → PR → Tour → merge | Real PR with state `merged` on any repo, or user marks done after pushing | Copy exact lease/clone/push commands for the first repo; click **Open Codebase** / **Open Pull Requests** to continue in UI |

**Progress model:** `completed = { bootstrap: repos.length > 0, token: tokens.length > 0 || hasSessionToken, connect: prefs.connectDone, firstLoop: mergedPrs > 0 || prefs.firstLoopDone }`. A server signal always overrides a stale `true` in preferences when the underlying resource is absent (except explicitly-skipped verification steps `connect` and `firstLoop`).

---

## 4. Data flow between steps

```
┌───────────────┐  GET /api/v1/system/info   ┌──────────────────────────────┐
│  refweird     │ ──────────────────────────▶│ publicUrl, mcpUrl, gitHttpUrl│
│  :8080/:2222  │  GET /healthz              │ sshAddr, version, demoMode   │
└───────┬───────┘  GET /api/v1/repos         └──────────────┬───────────────┘
        │                                                   │
        │                                                   ▼
        │          ┌──────────────────────────────────────────────────────────┐
        │          │ computeOnboardingState(systemInfo, repos, tokens,        │
        │          │   sshKeys, prs, prefs)  -> OnboardingState                │
        │          │   { step, completed, canAdvance, dismissed, progress }    │
        │          └──────────────────────────┬───────────────────────────────┘
        │                                     │
        ▼                                     ▼
POST /api/v1/user/tokens          ┌───────────────────────────────────────────┐
  { name, scopes: "*" }           │ Step 1: raw token shown ONCE              │
  -> { token, keyPrefix, ... }    │ -> sessionStorage (onboarding.token)      │
        │                         └──────────────────┬────────────────────────┘
        └────────────────────────────────────────────┘
                                                     ▼
                                     ┌─────────────────────────────────────────┐
                                     │ Step 2: MCP JSON                        │
                                     │ url = systemInfo.mcpUrl                 │
                                     │ Authorization: Bearer <session token>   │
                                     │ -> clipboard / agent config file        │
                                     └──────────────────┬──────────────────────┘
                                                        ▼
                                     ┌─────────────────────────────────────────┐
                                     │ Step 3: first repo clone_url            │
                                     │ lease_request JSON-RPC -> MINTED TOKEN  │
                                     │ git clone -> agent/* -> git push        │
                                     │ -> PR open -> Code Tour (T) -> merge    │
                                     │ -> merged PR detected -> Step 3 done    │
                                     └─────────────────────────────────────────┘
```

**Preference storage (`localStorage` key `refweir_onboarding_v1`):**
```json
{ "dismissed": false, "activeStep": "bootstrap", "connectDone": false, "firstLoopDone": false, "dismissedAt": null }
```
**Session token (`sessionStorage` key `refweir_onboarding_token`):** `{ "raw": "key_...", "createdAt": "..." }`, cleared on completion/logout.

---

## 5. Screen design (Origin grammar)

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ ◈ Set up your forge                                     Step 2 of 4   [ ✕ ] │
│ Live endpoints from this server · nothing is simulated                       │
├──────────────┬──────────────┬──────────────┬─────────────────────────────────┤
│ ✓ 1 Install  │ ● 2 Token   │   3 Connect │   4 First loop                  │
├──────────────────────────────────────────────────────────────────────────────┤
│ Connect your coding agent over MCP                                           │
│ JSON-RPC 2.0 · http://127.0.0.1:18080/mcp · 46 tools mounted                 │
│                                                                              │
│ [ Claude Code ] [ Cursor ] [ Cline ] [ Codex ]      (pill tabs)               │
│ ┌──────────────────────────────────────────────────────────────────────────┐ │
│ │ { "mcpServers": { "refweir": { "url": "<mcpUrl>", ... } } }              │ │
│ └──────────────────────────────────────────────────────────────────────────┘ │
│ [ Copied ✓ ]  [ Use read-only /mcp/readonly ]                                │
│                                                                              │
│ ✓ Token ready (key_7a9B…) — created in step 2; create another if lost        │
├──────────────────────────────────────────────────────────────────────────────┤
│ [ Skip for now ] [ Open Docs ]           [ ← Back ]  [ Continue → ]          │
└──────────────────────────────────────────────────────────────────────────────┘
```

- Modal: React Aria `Dialog` (`maxWidth="2xl"`), focus trap, Escape to close = **Skip for now** (non-destructive; preserves step and shows resume CTA).
- Step bar: `origin-pill-tab` with `✓` for server-verified, solid active pill, `origin-status-pill` for "Verified" / "Needs action".
- Commands: `<pre>` in `--canvas` with a single copy button, `origin-kbd` hints, and a "Why this command" line.
- Feedback: copy toasts inline (`Copied ✓`), API errors in `origin-callout` with tone `danger` and a retry button, never silent failures.
- Progress indicator: `N of 4 steps complete` shown in the sidebar resume chip (`Finish setup 2/4`) and in the modal header.

---

## 6. Failure modes & recovery

| Failure | Handling |
| :--- | :--- |
| `GET /api/v1/system/info` fails | Show last known value or localhost fallback with a visible "Could not reach server — retry" callout; never pretend endpoints are live. |
| Port 8080 overridden | All URLs come from `systemInfo`; bootstrap snippet includes `REFWEIR_LISTEN_ADDR` derived from `publicUrl`. |
| `POST /api/v1/user/tokens` returns 401 | Explain bootstrap API key / session requirement, offer the exact `curl -X POST <publicUrl>/api/v1/user/tokens` command with a token placeholder. |
| Clipboard API denied | Select the `<pre>` text and show "Press Ctrl/Cmd+C to copy"; never swallow the error. |
| Bootstrap key lost | Show `refweird bootstrap` output reminder and `refweir` CLI `auth` path; note keys are shown once. |
| Demo mode active | Banner states "Offline sandbox demo — commands use simulated data"; do not generate real credentials in demo mode (use `isDemoModeActive()` to keep demo fixtures isolated). |
| No repos yet | Step 0 auto-active; Step 3 shows exact `git clone` once a repo exists, and uses `origin` system info otherwise. |
| Skip / close | `dismissed: true`, `activeStep` preserved; sidebar chip `Finish setup (N/4)` reopens at the same step. |

---

## 7. Implementation plan (ordered tasks)

| # | File(s) | Change | Test |
| :--- | :--- | :--- | :--- |
| 1 | `web/src/lib/onboarding.ts` | Pure `OnboardingState` / `computeOnboardingState`, preference + session-token helpers, endpoint/command builders from `ClusterSystemInfo` and `RepositoryRecord` | `web/src/lib/__tests__/onboarding.test.ts` |
| 2 | `web/src/lib/api.ts` | Fix `createUserToken` to send `scopes` as a comma-separated string matching `UserCreateTokenHandler`, normalize response to `PersonalAccessToken` including `raw_token` | `web/src/lib/__tests__/api.test.ts` (or existing API tests) |
| 3 | `web/src/components/onboarding/OnboardingModal.tsx` | Replace `ProductTour` with data-driven 4-step modal built on `Dialog` + `origin.css`; live signals, real commands, token injection, client tabs, skip/resume, failure callouts | `web/src/components/onboarding/__tests__/OnboardingModal.test.tsx`; update `ProductTour.test.tsx` or re-export compatibility |
| 4 | `web/src/App.tsx` | Fetch system info, repos, tokens, first-repo PRs; compute `OnboardingState`; auto-open only on truly fresh live instance; wire `Open Docs` and resume chip | `web/src/__tests__/App.test.tsx` |
| 5 | `web/src/app/AppShell.tsx` | Persistent `Finish setup (N/4)` chip in rail when `onboardingDismissed && progress < 4`; accessible button with progress label | `web/src/app/__tests__/AppShell.test.tsx` |
| 6 | `docs/onboarding-design.md`, `docs/origin-ui-reference.md` | Document design, data flow, implementation status, and updated claims ledgers | `go test ./internal/claims -v`, `cd site && npm run verify` |
| 7 | `web/` + `internal/webui/dist` | `npm test`, `npm run build`, commit built assets, verify `CGO_ENABLED=0 go build ./cmd/refweird`, run `./scripts/test_first_run.sh` | Full verification gate |

---

## 7.1 Implementation results

All seven tasks are implemented and verified:

- `web/src/lib/onboarding.ts`: `computeOnboardingState`, `loadOnboardingPrefs`/`saveOnboardingPrefs`, `loadSessionToken`/`saveSessionToken`/`clearSessionToken`, and live-endpoint/command builders (`buildBootstrapCommands`, `buildMcpConfig`, `buildFirstLoopCommands`).
- `web/src/lib/api.ts`: `createUserToken` now sends `scopes` as a comma-separated string matching `UserCreateTokenHandler`, and normalizes the one-time `raw_token` response. `ClusterSystemInfo` includes `demoMode`/`demoRepo`.
- `web/src/components/onboarding/OnboardingModal.tsx` replaces `ProductTour.tsx`: React Aria `Dialog`, 4 steps, real commands from `systemInfo`, token creation + session-scoped injection into MCP JSON, 4 client tabs, `/mcp/readonly` toggle, clipboard feedback and failure callouts, demo-mode guard, skip/resume.
- `web/src/App.tsx`: computes onboarding state from `/api/v1/system/info` (direct fetch, no fake fallback), `getRepositories`, `fetchUserTokens`, and `getPullRequests`; auto-opens only on a verified fresh live instance; passes `dismissed`/`completedCount`/resume callback to `AppShell`.
- `web/src/app/AppShell.tsx`: persistent `Finish setup (N of 4 complete)` resume chip when skipped and incomplete.
- `web/src/lib/__tests__/onboarding.test.ts`, `web/src/components/onboarding/__tests__/OnboardingModal.test.tsx`, updated `App.test.tsx`, `Router.test.tsx`, `AppShell.test.tsx`.

Verification: `npm test` 56 files / 254 tests pass; `npm run build` passes; `go test ./internal/claims -v` and `cd site && npm run verify` stay green.

---

## 8. Acceptance criteria

- Zero fabricated commands: every command in the UI appears in `scripts/test_first_run.sh`, `README.md`, or a real backend route.
- MCP JSON uses `systemInfo.mcpUrl` and the actual token from Step 1 (or explicit `<YOUR_TOKEN>` only when no token exists).
- `createUserToken` succeeds against a live `refweird` instance with a session or bootstrap key.
- Closing, reloading, and reopening preserves the active step; server-detected completions survive cleared localStorage.
- Demo mode never generates live credentials and always carries the sandbox label.
- All Vitest suites and TypeScript build pass; claims coherence and site verification stay green.
