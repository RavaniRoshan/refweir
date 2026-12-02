# R00 — Recovered green baseline (evidence record)

**Recorded:** 2026-12-01
**Baseline:** `main` at `3ee743f`, `VERSION` = `v0.6.0-beta`
**Scope:** dependency resolution, link and metadata gates, scanner triage, count generation.
No product redesign is included in this phase (per plan R00).

Every result below was produced by a command in the recording session. Anything not
executed is listed under "Not verified" rather than claimed.

---

## Environment

| Item | Value |
| :--- | :--- |
| Host | Windows 11, Git Bash, and WSL Ubuntu 24.04 (16 cores) |
| Node / npm | 24.21.0 / 11.19.0 |
| Go | 1.27.4 (`go.mod` requires 1.26.0 with `toolchain go1.27.4`) |
| Python | 3.14 |
| Git | 2.43.0 (WSL), 2.5x (Git for Windows) |

The Go toolchain was not installed on the host. It was installed portably for this
record and used for the Windows checks and inside WSL for the Linux checks that CI runs.

---

## Findings reproduced

| ID | Reproduced | Evidence |
| :--- | :--- | :--- |
| F01 | Yes, identical to CI | `web: npm ci` failed with ERESOLVE: resolved `vite@8.4.0` against `@storybook/react-vite@8.6.19`, whose peer range ends at Vite 6 |
| F02 | Partly, cause identical | Local run reported 13 issues, every one inside `docs/internal/` (non-published notes). CI reported 66 from a different network egress; the gating-scope defect is the same |
| F10 | Yes, exactly | 24 of 25 sitemap URLs contained a doubled `docs` segment; homepage canonical resolved to the docs path |
| F13 (counts) | Yes | `docs/generated/capability_counts.md` was stale in four values |

Two additional failing gates were found that the audit did not list:

| Gate | Failure |
| :--- | :--- |
| `ci-dev` formatting step | `gofmt -l .` listed 30 files (trailing blank lines, import ordering). Confirmed on a pure LF tree, so not a line-ending artifact |
| `staging` counts step | `go run ./internal/tools/gencounts -check` reported drift: MCP tools 46 to 58, HTTP routes 128 to 139, Go packages 36 to 38, frontend test files 52 to 54 |

---

## Changes

Dependency and lock authority
- `web/package.json`: `storybook`, `@storybook/react`, `@storybook/react-vite` moved to `^11.0.0`, the supported line for Vite 8. `@storybook/addon-essentials` removed; it does not exist past 8.6.14 and essentials is part of core from 9 onward.
- `web/.storybook/main.ts`: dropped the essentials addon.
- `web/pnpm-lock.yaml` removed. CI and `AGENTS.md` both use npm, so npm is the single lock authority.
- `web/package-lock.json` regenerated. No forced or legacy peer resolution anywhere.

Link checking
- `scripts/check_links.py` rewritten with two independently gated phases: deterministic (local targets, heading anchors, forbidden schemes) and external (HTTP reachability), plus explicit published versus archival scope. `docs/internal/` is reported with `--archival` and never gates.
- `.github/workflows/ci-test-staging.yml`: link checks split into separate steps and moved ahead of the lifecycle smoke; archival notes reported with `continue-on-error`.
- `.github/workflows/ci-dev.yml`: Storybook static build added to the web job so the adapter peer line cannot silently regress.

Published site metadata
- `site/lib/shared.ts`: introduced `siteOrigin` as the only base for published URLs; removed the path-bearing `siteUrl` that caused the doubling.
- `site/app/{layout,sitemap,robots}.ts` and `site/app/docs/[[...slug]]/page.tsx`: canonical, sitemap and robots now build from the origin.
- `site/scripts/check-links.mjs`: asserts every sitemap `loc` (duplicates, doubled segments, resolves-to-built-page) and every page canonical, with legacy redirect stubs and Next internals handled explicitly.

Generated counts and formatting
- `docs/generated/capability_counts.md` regenerated from source.
- 30 Go files normalized with `gofmt`. Formatting only.

Scanner triage
- `internal/cli/commands.go`: audit export written with mode `0600` instead of `0644`.
- `internal/config/config.go`, `internal/audit/audit.go`: documented `#nosec` annotations for operator-supplied paths (three G304, one G703), each with a specific reason.
- `.gitleaksignore`: five historical `generic-api-key` fingerprints allowlisted by fingerprint, not by path, each justified as a test or documentation fixture.

Documentation
- `AGENTS.md`: Storybook build added to the frontend runbook.

---

## Verification executed

| Check | Result |
| :--- | :--- |
| `web: npm ci` | Pass, 0 vulnerabilities, no force flags |
| `web: npm test` | Pass, 54 files, 242 tests |
| `web: npm run lint` | Pass, 0 errors, 55 warnings (pre-existing) |
| `web: npm run build` | Pass, emits to `internal/webui/dist` |
| `web: npm run build-storybook` | Pass, all 16 stories bundled |
| `site: npm run verify` | Pass, 51 pages, 847 internal links, 48 canonicals, sitemap verified, claims audit green |
| `python scripts/check_links.py` | Pass, 62 published files, 19 external URLs |
| `python scripts/check_links.py --archival` | 13 issues reported in non-published notes, not gating |
| `gofmt -l .` (Linux) | Empty |
| `go vet ./...` | Pass |
| `go test -race ./...` (Linux) | Pass, no failures |
| `go run ./internal/tools/gencounts -check` | Pass, up to date |
| `staticcheck ./...` | Clean |
| `govulncheck ./...` | 0 vulnerabilities reachable |
| `gosec ./...` | 0 issues after fixes (was 5) |
| `gitleaks detect --source . --redact` | 0 leaks across 284 commits after documented triage |
| `./scripts/test_first_run.sh` | Pass, agent loop in 6 to 13 s |
| `./scripts/smoke_test_lifecycle.sh` | Pass, 100% success |
| `./scripts/test_container_contract.sh` | Pass |
| `./scripts/check_quickstart_consistency.sh` | Pass, surfaces agree |

The lifecycle smoke exercises lease issuance, an allowed push to `refs/heads/agent/`,
a rejected over-reach to `main` (GH007), a blocked secret-bearing commit, and audit-log
persistence. It had never reached its test step in CI at this SHA.

---

## Not verified

- **GitHub Actions on this tree.** Nothing has been pushed, so no workflow has run on
  these changes. Every CI result above is a local reproduction of the same commands.
- **Browser end-to-end flows.** Playwright journeys, signed-in browser sessions, and the
  hosted demo were not run. The plan's M03 and M09 remain unmeasured.
- **Docker image build.** The container contract script is a static configuration check;
  no image was built or started.
- **Windows native Go suite.** Five packages fail on Windows for platform reasons, all
  unrelated to this phase: POSIX file modes (`internal/config`, `internal/gitstore`,
  `internal/telemetry`), `git-http-backend` absent from PATH (`internal/gittransport`),
  and a backslash-mangled SSH identity path (`internal/sshserver`). The Linux suite is
  green and CI runs Linux.

---

## Notes for the next phase

- The demo lease tokens and example secrets that gitleaks now allowlists by fingerprint
  are the same demo data flagged by F03. Replacing them with unmistakable placeholders
  belongs to R01, not to this record.
- `site/content/docs/getting-started/index.mdx` states Go 1.22+, while `go.mod` requires
  1.26.0 with a 1.27.4 toolchain. This is documentation drift and is left open.
- Five duplicate product screenshots remain (ten filenames resolve to five Git blobs).
  Resolving references belongs to R08D.
- The landing page redesign is designed and pending approval; no `site/` source was
  changed in this phase.
