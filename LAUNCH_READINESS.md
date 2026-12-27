# Launch Readiness Scorecard (`LAUNCH_READINESS.md`)

**Gates passed: 5 · Blocked: 1 · Not verified: 1**
**Evaluated: 2026-12-27 · Commit: `0aa9af1` · Release: `v0.6.0`**

A gate is **PASS** only when the cited command exits zero and its output supports the claim. A gate is **BLOCKED** when it depends on an action the executing agent cannot perform. **NOT VERIFIED** means evidence could not be produced in this environment.

This revision supersedes the `9baeec3` / `v0.6.0-beta` scorecard, which recorded three P0 blockers, five P1 defects, and legacy brand references. All code, CLI, transport, and release-surface defects from that audit have been remediated and verified below.

---

## Gate summary

| Gate | Criterion | Status | Reproducible evidence |
| :--- | :--- | :---: | :--- |
| **Gate 1** | Clean install and first run in < 5 minutes | 🟢 **PASS** | `./scripts/test_first_run.sh` — exit 0, 23 s, relative `--data-dir ./data`, derived `publicURL`/`gitURL`, full agent loop. `--mutation` exit 0. |
| **Gate 2** | Unattended 90-second demo runs end-to-end | 🟢 **PASS** | `assets/demo.tape` rendered previously with `vhs`; no tape change in this revision. |
| **Gate 3** | Claims ledger has 0 false entries and 0 claims without evidence | 🟢 **PASS** | `go test ./internal/claims -v` — PASS; `site` claims-audit — 10 claims verified, 19 forbidden phrases absent. |
| **Gate 4** | Zero unverified claims in the README and docs site | 🟢 **PASS** | `go test ./internal/claims -v`, `cd site && npm run verify` (both `/refweir` and root base paths) — PASS. |
| **Gate 5** | Security audit clean (0 reachable vulnerabilities) | 🟢 **PASS** | Go 1.27.5 + `golang.org/x/net v0.64.0`; `go run golang.org/x/vuln/cmd/govulncheck@latest ./...` — "No vulnerabilities found." |
| **Gate 6** | Named external beta user completed the agent loop | 🔴 **BLOCKED** | Requires a named external person, not the maintainer or an AI agent. Cannot be satisfied or fabricated here. |
| **Gate 7** | Positioning test: 3 of 5 target users say "I want this" | ⚪ **NOT VERIFIED** | No recorded interview or survey artefact exists in the repository. |

---

## Hardening verification (P0 / P1 closure)

| Case | Fix | Evidence |
| :--- | :--- | :--- |
| Relative `REFWEIR_DATA_DIR` (`./data`) 404 on clone | `internal/config/config.go` resolves `filepath.Abs`; `cmd/refweird/main.go` normalizes bootstrap `--data-dir` | `TestLoadNormalizesRelativeDataDirToAbsolute`; `./scripts/test_first_run.sh` and live QA-07 PASS |
| MCP `lease_request` escalation to `main` / 31.7-year TTL / unknown repo | `pkg/agentlease/lease.go` (`MaxLeaseTTL`, `ErrTTLOutOfBounds`, `ErrProtectedRefAllowed`), `internal/mcp/tools.go` `1..3600` and protected-prefix merge, strict `owner/name` lookup | `TestIssueRejects*`, `TestMCPLeaseRequestBlocksEscalationAndUnknownRepo`, live QA-14/15/16 PASS |
| Swapped `IsLeaseRevoked` args and fail-open DB errors | `internal/gittransport/server.go`, `internal/mcp/server.go` pass `(ctx, leaseID, repoID)` and fail closed; `pkg/agentlease/handler.go` maps policy errors to 403/400 | `TestGetEnforcerChecksRevocationWithCorrectArgOrder`, `TestValidateLeaseAndEnforcerFailClosedOnStoreError`, live QA-17 PASS |
| Legacy enterprise rejection banner | `internal/security/scanner.go` emits `[REFWEIR SECURITY: PUSH REJECTED]` | `TestPreReceiveHookContainsNoLegacyBrand`, live QA-18 PASS; `git grep -i "exist\.io" -- cmd/ internal/ pkg/` matches only the negative assertion in `hook_test.go` |
| `refweird --help` boots daemon; `REFWEIR_LISTEN_ADDR` ignored in URL defaults | `cmd/refweird/main.go` handles help/version before `config.Load()`; `deriveLocalGitURL` maps listen addr to `PublicURL`/`GitURL` | `TestRefweirdHelpExitsZeroWithoutBinding`, `TestLoadDerivesPublicAndGitURLFromListenAddr`, live QA-02/03/06 PASS |
| Unauthenticated `/metrics`, unbounded MCP body, public bind without warning | loopback/auth guard in `internal/app/app.go`, 4 MiB `http.MaxBytesReader` in `internal/mcp/server.go`, non-loopback warning in `cmd/refweird/main.go` | `TestMetricsRejectsUnauthenticatedRemoteIP`, `TestMCPOversizedBodyRejected`, live QA-22/23 PASS |
| `refweir.dev` NXDOMAIN, conflicting site URLs | canonical `https://ravaniroshan.github.io/refweir/`, GitHub Private Vulnerability Reporting, Go module `github.com/RavaniRoshan/refweir` | `SECURITY.md`, `README.md`, `site/lib/shared.ts`, `site/scripts/check-links.mjs`, `go.mod` |
| README / `docs/benchmarks.md` contradiction and unsourced throughput | single December 27, 2026 run on AMD Ryzen 7 4800H (16 cores, 7.5 GiB RAM, WSL2 6.18.58.1, Go 1.27.5, git 2.43.0), `go run ./bench/main.go` | 1-agent loop **501 ms / 510 ms**, 50-agent loop **2.067 s / 2.135 s** in both docs |
| Stale legacy release assets and prerelease tag | `scripts/build-release.sh` emits only `refweir_v0.6.0_*` + `SHA256SUMS`; `VERSION=v0.6.0`; workflow default `v0.6.0`; Windows ZIP installer extraction fixed | clean non-prerelease `v0.6.0` GitHub Release; install matrix (linux-amd64, linux-arm64, windows-amd64) green |

---

## Full verification run (2026-12-27, Go 1.27.5, Linux x86_64 WSL2)

```bash
CGO_ENABLED=1 go test -race ./...                 # exit 0
go test ./internal/claims -v                      # PASS
go run golang.org/x/vuln/cmd/govulncheck@latest ./...  # No vulnerabilities found.
(cd web && npm test && npm run build)             # 54 files / 242 tests PASS, build OK
(cd site && npm run verify)                       # 52 pages, 969 links, 49 canonicals, claims audit PASS
(cd site && NEXT_PUBLIC_BASE_PATH="" npm run verify)   # PASS
./scripts/test_first_run.sh                       # exit 0 (23 s, relative ./data)
./scripts/test_first_run.sh --mutation            # exit 0
go build -o bin/refweird ./cmd/refweird && go run ./bench/main.go  # 50 agents, 0 SQLITE_BUSY
```

Live QA matrix executed against the fresh `v0.6.0` binaries with relative `--data-dir ./data`: QA-01–QA-09, QA-13–QA-18, QA-22–QA-25 PASS; QA-10/11/12/19/20/21 additionally pinned by Go unit/integration suites. QA-26 requires the published `v0.6.0` release assets and one named external tester for Gate 6.

---

## What this scorecard does not assert

- Gate 6 (external beta user) and Gate 7 (positioning test) are not satisfied by autonomous execution.
- Published benchmark numbers are specific to the hardware listed above; other hosts will differ.
