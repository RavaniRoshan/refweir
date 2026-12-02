# Claims Ledger (`CLAIMS.md`)

This ledger documents every technical and product claim made in the README, documentation (`/site`), and internal handbooks (`AGENTS.md`), mapped to empirical code evidence, verification status, and required remediation actions.

## Legend
- **Verified**: Confirmed by an automated passing test or code implementation.
- **Partial**: Implemented or tested, but with significant discrepancies, missing tools, or limitations not stated.
- **Unverified**: Implemented in code against internal schemas, but lacks external conformance testing or proof.
- **Remediated**: Previously false or contradictory claim resolved during Phase 1.
- **False**: Claimed in documentation or badges, but absent, failing, or contradicted by the codebase.

---

## Claims Audit Table

| # | Claim | Evidence (Test / File Path) | Status | Required Action / Remediation | Verified at commit |
| :--- | :--- | :--- | :--- | :--- | :---: |
| 1 | **Full wire compatibility with Origin forge interfaces** | `internal/openapi/origin.openapi.yaml`, `internal/origin/dto.go`, `internal/openapi/golden_test.go:TestOpenAPI_Coverage` | **Unverified** | Removed the wire-compatibility claim in Phase 1 and removed the competitor comparison matrix in EXIST-OPS-001; only code-backed capabilities are published. Cursor Origin has no open specification. | 53bce30 |
| 2 | **Enterprise-ready** | `internal/config/config.go:40` (dynamic JWT secret), `internal/app/app.go:380` (honest health metrics), `internal/auth/sso.go:166` (SSO returns 501 Not Implemented) | **Remediated** | Removed all "enterprise-ready" claims; SsoConfig and EnterpriseUsers removed from admin navigation; standardized on `v0.6.0-beta`. | e4095b2 |
| 3 | **100% open source with zero external proprietary dependencies** | `go.mod` (pure Go), `LICENSE` (Apache-2.0) | **Verified** | Added official Apache-2.0 `LICENSE` in Phase 1. Core Go backend has zero proprietary dependencies. | 53bce30 |
| 4 | **Pure-Go zero cgo backend** | Verified via `CGO_ENABLED=0 go build ./cmd/refweir ./cmd/refweird` using `modernc.org/sqlite` and `go-git/v6` | **Verified** | Hermetic pure-Go compilation verified in CI and local test builds. | 53bce30 |
| 5 | **Core Model Context Protocol (MCP) tools** | `internal/mcp/tools.go`, `internal/mcp/server_test.go` | **Verified** | Standardized to core ~8 tools + capability lease tools (`lease_request`, `lease_inspect`, `lease_revoke`). | 53bce30 |
| 6 | **REST API Conformance** | `internal/cli/conformance.go`, `internal/cli/conformance_test.go` | **Verified** | Automated conformance test suite (`refweir conformance`) verifies active endpoints with 100% pass rate. | 53bce30 |
| 7 | **Git LFS v1 CAS Engine with file locking** | `internal/gitlfs/server.go`, `internal/gitlfs/server_test.go:TestServer_LFS` | **Verified** | CAS and `/info/lfs/locks` pass tests. Labeled experimental and frozen for launch. | 53bce30 |
| 8 | **OpenSSH SIGSPEC and GPG RFC 4880 signature verification** | `internal/gitstore/signature.go`, `internal/gitstore/signature_test.go` | **Verified** | Both OpenSSH binary armor and PGP commit signature verification pass tests with fingerprint matching. | 53bce30 |
| 9 | **Automated merge queues** | `internal/gitstore/merge.go`, `internal/app/app.go:2170` | **Remediated** | Removed "automated merge queue" claim from README. PRs are merged synchronously via deterministic 3-way/squash merge. | 53bce30 |
| 10 | **AST symbol search** | `internal/symbolsearch/search.go`, `internal/symbolsearch/search_test.go` | **Verified** | Real Go AST (`go/parser`) and regex heuristics for TS/Python verified in tests. | 53bce30 |
| 11 | **Cryptographic capability leases with ref-prefix isolation** | `pkg/agentlease/lease.go`, `internal/gittransport/server.go`, `internal/security/hook.go`, `internal/app/agent_loop_e2e_test.go` | **Verified** | Verified end-to-end: lease issuing, Smart-HTTP transport check, pre-receive hook isolation to `refs/heads/agent/*`, mutation checks. | 53bce30 |
| 12 | **Enterprise SSO (OIDC / SAML 2.0)** | `internal/auth/sso.go:166`, `internal/auth/sso_test.go` | **Remediated** | SSO endpoint returns HTTP 501 Not Implemented; SsoConfig removed from admin navigation; documented as unavailable in single-tenant OSS release. | e4095b2 |
| 13 | **SCIM 2.0 user sync (/scim/v2/Users)** | `internal/auth/scim.go`, `internal/auth/scim_test.go` | **Verified** | RFC 7643/7644 user provisioning and deprovisioning endpoints pass unit tests. Frozen and labeled experimental in docs. | 53bce30 |
| 14 | **Vitest test suite: 242 Passed (54 files)** | `web/src/**/*.test.ts(x)` | **Verified** | `npx vitest run` on 2026-12 at this revision: 54 test files, 242 tests, 0 failures. The earlier 53/222 figure was historical; counts are now stated from a run rather than from memory. | 74b9116 |
| 15 | **Version badge: v0.4.7-enterprise** | `README.md:10`, `internal/app/app.go:380` (`v0.6.0-beta`) | **Verified** | Standardized all version badges, API responses, and docs on `v0.6.0-beta`. | e4095b2 |
| 16 | **Quickstart opens http://localhost:8080 for Web UI** | `internal/webui/webui.go`, `internal/app/app.go:2980`, `internal/app/app_test.go` | **Verified** | Web UI embedded directly into `refweird` via `go:embed`. Port `:8080` serves Web UI and SPA routes with automatic fallback. | 53bce30 |
| 17 | **Web UI runs on http://localhost:3000** | `README.md:230` | **Remediated** | Removed `:3000` from endpoint table. Unified single-port `:8080` for Web UI, REST API, Git Smart-HTTP, and MCP. | 53bce30 |
| 18 | **Default SSH bind address is 0.0.0.0:2222** | `internal/config/config.go:38` (`127.0.0.1:2222`) | **Remediated** | Documentation corrected to state safe localhost default (`127.0.0.1:2222`). | 53bce30 |
| 19 | **Litestream sync status active in admin health API** | `internal/app/app.go:380` | **Remediated** | Removed hardcoded litestreamSyncStatus "active", lastBackupTimestamp, cpuUsagePercent, and CORS wildcard on admin health endpoint; ClusterHealth reports honest "Not configured" state. | e4095b2 |
| 20 | **Single canonical documentation URL** | `README.md`, `site/next.config.mjs` | **Remediated** | Unified on `https://refweir.dev/` and GitHub Pages base `/refweir` (`https://ravaniroshan.github.io/refweir/`). Old paths are mapped in `MIGRATION.md`. | — |
| 21 | **Marketing + docs site rewrite (2026-11) introduces no new capability claims** | `site/` copy vs this ledger; `site/scripts/audit-claims.mjs`; `internal/claims/coherence_test.go` (scans `site/{content,app,components}`) | **Verified** | Every capability statement on the landing page (`site/app/page.tsx`) and docs traces to prior entries (#3–8, #10, #11, #14, #16–18). Landing page restored with one-line promise, demo video, copyable install, 3 feature blocks (leases, MCP, single binary), and honest limits; supports env-driven basePath ("/refweir" and ""). Verified clean via `npm run verify`. | 81720f9 |
| 22 | **Durable append-only audit trail with lease lifecycle events** | `internal/audit/audit.go` (`NewFileLogger`, `Close`), `cmd/refweird/main.go` (wires `$REFWEIR_DATA_DIR/audit.log`, passes path to the pre-receive subprocess), `internal/gittransport/server.go`, `internal/security/hook.go`, `internal/mcp/tools.go`, `pkg/agentlease/handler.go`; tests in `internal/audit/audit_test.go`, `internal/security/hook_test.go`, `internal/mcp/server_test.go`, `pkg/agentlease/handler_test.go` | **Verified** | Events are appended as JSONL to an operator-controlled file and buffered in memory (last 1,000). Logs record actor, actor type, action, resource, client IP, severity, details, and lease metadata. No remote immutable sink, cryptographic sealing, or rotation; not tamper-evident against the operator. | — |
| 24 | **Landing page rebuild (2026-12) introduces no new capability claims** | `site/app/page.tsx`, `site/app/landing.css`, `site/components/marketing/`, `site/components/copy-command.tsx`, `site/scripts/audit-claims.mjs`, `internal/claims/coherence_test.go` | **Verified** | Every statement on the rebuilt homepage traces to entries #3–8, #10, #11, #16–18 and #21–22: scoped lease refs (`pkg/agentlease`), revision-scoped checks and named merge blocks (`internal/engine/ruleset.go`), the MCP endpoint, one pure-Go binary, and the four published limits (SQLite single writer, go-git memory, LFS experimental, SSO returns 501). The four-step review walkthrough is a labeled example fixture, not live data, and the page ships real screenshots of the Forge UI. Verified with `npm run verify` at base path `/refweir` and at root (`NEXT_PUBLIC_BASE_PATH=""`), plus `go test ./internal/claims/`. | 3ee743f |
| 23 | **Cursor Origin comparison restricted to documented facts** | `README.md:45`, `CLAIMS.md:18` (Claim #1) | **Verified** | Cursor Origin is documented as a proprietary hosted service tied to Cursor accounts without a public specification or self-hosted distribution; Refweir is documented as Apache-2.0, self-hosted on your own infrastructure, and interoperable with any agent via standard Git and MCP interfaces. | — |

| 25 | **Marketing system replacement (2026-12) introduces no new capability claims** | `site/app/page.tsx`, `site/app/changelog/page.tsx`, `site/app/landing.css`, `site/app/global.css`, `site/components/marketing/{site-header,site-footer,rail,reveal}.tsx`, `web/src/styles/tokens.css`, `site/content/docs/tutorials/` | **Verified** | The visual system moved to a warm-neutral field with one cobalt accent, replacing two diverging accents (the site used red `oklch(0.62 0.2 28)`, the forge used green `oklch(0.45 0.065 184)`) with a single ramp defined in `web/src/styles/tokens.css` and mirrored in `site/app/global.css`. Capability statements are unchanged and trace to #3–8, #10, #11, #16–18 and #21–22. The four-step review accordion and the evidence rail are labeled demo fixtures (`Demo data, seeded locally`). The client tile grid names only clients that have a tutorial in `site/content/docs/tutorials/` (Claude Code, Cursor, Cline, Codex) plus the MCP setup and Git transport guides. `/changelog/` restates entries from `CHANGELOG.md` with their dates. No testimonial, customer logo, metric counter or status widget was added, because none has evidence. The public header is one floating ink capsule over a transparent sticky track, replacing the full-width band and its scroll-driven hairline; the capsule carries the same three destinations and one install pill, with no new links. Verified with `npm run verify` at `/refweir` and at root, `go test ./internal/claims/`, and `web` build + 54/242 Vitest. | — |
| 26 | **Public surface is light-only and uses vendor marks as attribution** | `site/components/provider.tsx`, `site/components/marketing/{brand-marks,review-mocks,site-footer}.tsx`, `site/app/{page.tsx,global.css,landing.css}` | **Verified** | The public site now forces one theme in `site/components/provider.tsx` (`forcedTheme: 'light'`, `enableSystem: false`), so a visitor's OS preference cannot repaint the brand; with `colorScheme: dark` the document class stays `light` and the body background is unchanged. The unreachable dark token block was deleted from `site/app/global.css` rather than left as a second theme; `web/src/styles/tokens.css` keeps its dark block for the forge, which still ships System/Light/Dark. Client tiles carry the vendors' published glyphs (simple-icons CC0 for Claude, Cursor, OpenAI, Model Context Protocol and Git; LobeHub for Cline) filled with `currentColor`. They identify a client that has a tutorial in `site/content/docs/tutorials/` and imply no partnership, endorsement or customer relationship. The four records inside the review accordion are interactive fixtures that render their default state on the server; every value is invented (`Demo data, seeded locally`), none calls the network, and none contains a token, clone URL or live host name. The footer wordmark is decoration (`aria-hidden`, no pointer events, hidden in print). Verified with `npm run verify` at `/refweir` and at root, `go test ./internal/claims/`, and a Playwright pass asserting the forced theme, the four record interactions, keyboard reach, reduced motion and no horizontal overflow at 360–1440. | — |

| 27 | **Public question section (2026-12) introduces no new capability claims** | `site/components/marketing/faq.tsx`, `.rw-faq*` in `site/app/landing.css`, `site/components/marketing/site-footer.tsx` | **Verified** | Six questions answer what the walkthrough raises: a lease is the credential (`pkg/agentlease`), writes outside the lease fail at the pre-receive check (`internal/security/hook.go`), clients with a tutorial can connect (`site/content/docs/tutorials/`), one pure-Go binary serves `:8080` with SSH on `:2222` and SQLite in WAL mode (claims #3, #4, #16), rulesets decide merges and checks are bound to a commit (`internal/engine/ruleset.go`), and SSO returns 501 with SCIM frozen as experimental (#12, #13). Each answer links to the doc that specifies it. The sticky card states `v0.6.0-beta`, Apache-2.0 and self-hosting; it carries no price, plan or trial. Every row is a native `<details>` sharing one `name`, renders its default open row on the server, and stays readable with JavaScript disabled. Verified with `npm run verify` at `/refweir` and at root, plus `go test ./internal/claims/`. | — |

---

## Forbidden claims (machine-enforced)

`internal/claims/coherence_test.go` fails the build if any phrase below appears in
`README.md` or under `site/content`, `site/app`, `site/components` (`.md`, `.mdx`,
`.ts`, `.tsx`). Add a phrase here when a claim is removed or
demoted to experimental, so it cannot silently return.

<!-- forbidden-claims:start -->
wire-compatible with Origin forge interfaces
34 specialized tools
35 specialized tools
35+ Git tools
119 operations
100% coverage of the 119
enterprise-ready
Space UI
production-ready Terraform/OpenTofu provider
37 suites, 137 tests
zero lock contention
zero-lock multi-reader
eliminate SQLite database lock contention entirely
irreversibly recorded in the local SQLite WAL audit trail
<!-- forbidden-claims:end -->
