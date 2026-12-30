<p align="center">
  <a href="https://ravaniroshan.github.io/refweir/">
    <img src="assets/readme/hero.svg" alt="Refweir — The Self-Hosted Git Forge for Coding Agents" width="100%" />
  </a>
</p>

<p align="center">
  <a href="assets/demo.mp4">
    <img src="assets/demo.gif" alt="Refweir Walkthrough Demo" width="100%" />
  </a>
</p>

<p align="center">
  <a href="https://github.com/RavaniRoshan/refweir/actions/workflows/ci-dev.yml"><img src="https://img.shields.io/github/actions/workflow/status/RavaniRoshan/refweir/ci-dev.yml?branch=main&style=flat-square&label=CI&color=10B981" alt="CI Status"></a>
  <a href="https://github.com/RavaniRoshan/refweir/tree/main/docs"><img src="https://img.shields.io/badge/Docs-GitHub-2563EB?style=flat-square" alt="Documentation"></a>
  <a href="CHANGELOG.md"><img src="https://img.shields.io/github/v/release/RavaniRoshan/refweir?include_prereleases&style=flat-square&label=Release&color=0F172A" alt="Version"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-Apache--2.0-blue?style=flat-square" alt="License"></a>
  <img src="https://img.shields.io/badge/Go-Pure--Go%20(Zero%20CGO)-00ADD8?style=flat-square&logo=go&logoColor=white" alt="Pure-Go">
  <img src="https://img.shields.io/badge/SSH-Pure--Go%20:2222-10B981?style=flat-square&logo=openssh&logoColor=white" alt="Pure-Go SSH">
  <img src="https://img.shields.io/badge/MCP-JSON--RPC%202.0-8A2BE2?style=flat-square" alt="MCP Server">
</p>

<p align="center">
  <a href="https://github.com/RavaniRoshan/refweir/tree/main/docs"><strong>Documentation</strong></a> &nbsp;&bull;&nbsp;
  <a href="#-5-minute-quickstart"><strong>Getting Started</strong></a> &nbsp;&bull;&nbsp;
  <a href="#-measured-concurrency-benchmarks"><strong>Benchmarks</strong></a> &nbsp;&bull;&nbsp;
  <a href="ROADMAP.md"><strong>Roadmap</strong></a> &nbsp;&bull;&nbsp;
  <a href="CLAIMS.md"><strong>Claims Ledger</strong></a> &nbsp;&bull;&nbsp;
  <a href="CONTRIBUTING.md"><strong>Contributing</strong></a>
</p>

---

## What is Refweir?

**Refweir** is a vendor-neutral, self-hosted Git forge engineered from first principles for **autonomous AI coding agents** (Claude Code, Codex, Cline, Cursor) alongside human engineering teams.

Traditional Git platforms were built 15+ years ago for human developers clicking buttons in web browsers. Refweir bridges this generational shift by treating autonomous coding agents as first-class citizens:
- **Dual Transports:** Smart-HTTP (`:8080`) with lease verification and embedded pure-Go SSH server (`:2222`, zero cgo, zero host OpenSSH dependency; Git packfile operations powered by host `git`).
- **Ephemeral Capability Leases (`pkg/agentlease`):** HMAC-SHA256 capability tokens with automatic 1-hour expiration and strict ref isolation (`refs/heads/agent/*`), preventing agents from touching production branches.
- **Native Model Context Protocol (MCP):** Built-in JSON-RPC 2.0 endpoints at `/mcp` (full tool set) and `/mcp/readonly` (read-only sandbox).
- **Autonomous PR Review Agent (`internal/agentreviewer`):** Static AST analysis, leaked secret detection, coverage inspection, and policy-gated 3-way merges.
- **Single Hermetic Binary:** Embedded React 19 product UI, SQLite WAL engine (`modernc.org/sqlite`), and bare Git object store compiled with `CGO_ENABLED=0` (requires host `git` on PATH).

> *Cursor Origin is a proprietary hosted service tied to Cursor accounts with no public specification or self-hosted distribution; Refweir is open-source (Apache-2.0), self-hosted on your own infrastructure, and designed to interoperate with any agent through standard Git and Model Context Protocol (MCP) interfaces.*

---

## 🎬 30-Second Explainer

<p align="center">
  <a href="assets/readme/explainer.mp4">
    <img src="assets/readme/explainer.gif" alt="Refweir Architectural Explainer: Cryptographic Leases, 3-Dot Diffing, and Hermetic Binary" width="580" style="border-radius: 14px; box-shadow: 0 16px 36px rgba(30, 43, 250, 0.12);" />
  </a>
  <br />
  <sub><em>Refweir in 30 seconds: Ephemeral capability leases, 3-dot merge-base diffing, real-time webhooks & hermetic single-binary architecture. (Watch / download full 1080p: <a href="assets/readme/explainer.mp4">assets/readme/explainer.mp4</a>)</em></sub>
</p>

---

## ⚡ The Agent Loop

Refweir enforces a strict containment model: agents never receive root credentials or direct push access to `main`. Every change traverses a cryptographic lease cycle:

<p align="center">
  <img src="assets/readme/agent-loop.svg" alt="Refweir Autonomous Agent Lifecycle: Lease to Clone to Push to Review to Merge" width="100%" />
</p>

---

## 🚀 5-Minute Quickstart

`refweird` is a single hermetic binary with the full web UI embedded. One command to install, one command to bootstrap, and your forge is live.

### 1. Install Refweir

#### Option A: One-Line Installer (Linux, macOS, Windows)
```bash
curl -fsSL https://raw.githubusercontent.com/RavaniRoshan/refweir/main/scripts/install.sh | bash
```

#### Option B: Build from Source (Go 1.26+)
```bash
# Build the forge daemon (single binary with embedded Web UI, zero cgo)
go build -o bin/refweird ./cmd/refweird

# Build the operator companion CLI
go build -o bin/refweir ./cmd/refweir
```

### 2. Bootstrap Your Forge Administrator

Initialize the SQLite WAL database, create the initial organization namespace, and issue your administrator token:

```bash
# If installed via 1-line script (binary in PATH):
refweird bootstrap --email admin@corp.refweir.dev --namespace acme --data-dir ./data

# Or if built from source:
# ./bin/refweird bootstrap --email admin@corp.refweir.dev --namespace acme --data-dir ./data
```

### 3. Start the Server

```bash
# If installed via 1-line script:
refweird

# Or if built from source:
# ./bin/refweird
```

Open **`http://localhost:8080`** in your browser to view the living forge dashboard.

### Port Overrides

If port `8080` or `2222` is already occupied, set `REFWEIR_LISTEN_ADDR` and/or `REFWEIR_SSH_ADDR` before starting `refweird`. `PublicURL` and `GitURL` defaults are derived automatically from `REFWEIR_LISTEN_ADDR`:

```bash
REFWEIR_LISTEN_ADDR=127.0.0.1:18080 REFWEIR_SSH_ADDR=127.0.0.1:12222 refweird
# publicURL=http://127.0.0.1:18080 gitURL=127.0.0.1:18080
```

Binding to a non-loopback address (for example `0.0.0.0:8080`) prints a warning to explicitly remind operators to terminate TLS behind a reverse proxy. `/metrics` is restricted to loopback or an authenticated request unless `REFWEIR_METRICS_PUBLIC=1`.

---

## 🤖 Connecting AI Coding Agents (MCP)

Refweir speaks the standard [Model Context Protocol (MCP)](https://modelcontextprotocol.io) over JSON-RPC 2.0. Add Refweir to your agent configuration (`claude_desktop_config.json`, Cursor, Cline, or OpenCode):

```json
{
  "mcpServers": {
    "refweir": {
      "url": "http://localhost:8080/mcp",
      "headers": {
        "Authorization": "Bearer <your-admin-token>"
      }
    }
  }
}
```

> [!TIP]
> **Read-Only Sandbox:** For low-privilege agent exploration, configure `http://localhost:8080/mcp/readonly`. All mutation attempts (`create_pull_request`, `merge_pull_request`, review comments, lease requests) are rejected at the protocol layer.

### Core MCP Tool Set

| Tool Name | Type | Description |
| :--- | :--- | :--- |
| `lease_request` | Write | Issue ephemeral HMAC capability lease for `refs/heads/agent/*` |
| `get_git_tree` | Read | Recursively inspect file trees at any commit SHA or branch ref |
| `get_file_contents` | Read | Read blob contents, encoding, and metadata |
| `compare_commits` | Read | Calculate two-way and three-way diffs between branches or commits |
| `search_symbols` | Read | AST symbol search across Go, TypeScript/JavaScript, and Python |
| `create_pull_request` | Write | Open a pull request with base and head branch specifications |
| `create_pull_request_comment` | Write | Post review comments on pull request threads |
| `checks_read` | Read | Inspect check run conclusions and required policy gates |
| `merge_pull_request` | Write | Execute a 3-way or squash merge through branch protection checks |

---

## 📊 Measured Concurrency Benchmarks

Measured with the reproducible autonomous agent benchmark harness ([`bench/main.go`](bench/main.go)) on **December 27, 2026**: AMD Ryzen 7 4800H (16 CPU cores), 7.5 GiB RAM, Linux x86_64 (WSL2 kernel 6.18.58.1-microsoft-standard-WSL2), Go 1.27.4 (`CGO_ENABLED=0`), git 2.43.0, seeded single `benchteam/demo` repository with one small patch per agent. These numbers match [`docs/benchmarks.md`](docs/benchmarks.md) from the same run.

| Concurrency Tier | Lease Issuance (p50 / p95) | Git Clone (p50 / p95) | Git Push (p50 / p95) | PR Open (p50 / p95) | Full Agent Loop (p50 / p95) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **1 Agent (Baseline)** | 2 ms / 2 ms | 93 ms / 103 ms | 400 ms / 400 ms | 2 ms / 3 ms | **501 ms / 510 ms** |
| **5 Concurrent Agents** | 5 ms / 54 ms | 107 ms / 117 ms | 319 ms / 410 ms | 5 ms / 8 ms | **482 ms / 528 ms** |
| **20 Concurrent Agents** | 20 ms / 255 ms | 304 ms / 371 ms | 577 ms / 886 ms | 14 ms / 77 ms | **1.000 s / 1.251 s** |
| **50 Concurrent Agents** | 197 ms / 883 ms | 434 ms / 641 ms | 1.182 s / 1.720 s | 18 ms / 61 ms | **2.067 s / 2.135 s** |

> **Understanding Push Latency & SQLite Concurrency:** Push latency is dominated by Git transport unpack-limit overhead (sideband demuxing, packfile object delta resolution, and pre-receive hook isolation verification). SQLite WAL mode allows concurrent reads across goroutines, while database write transactions (recording updated ref pointers and audit events) are serialized by SQLite's single-writer model. Under high agent concurrency, write lock contention queues Git ref updates while read lookups (leases, diffs, PR state) remain sub-millisecond. No `SQLITE_BUSY` errors occurred in the 50-agent run.

To reproduce the benchmark on your own hardware:
```bash
go build -o bin/refweird ./cmd/refweird
go run ./bench/main.go
```

---

## Why Not X

| Alternative | What it optimizes for | Where Refweir differs |
| :--- | :--- | :--- |
| **Entire** | Hosted agent workspaces and dev environments | Refweir is a self-hosted Git forge with cryptographic capability leases; agents get scoped `refs/heads/agent/*` pushes and policy-gated merges, not workspace orchestration. |
| **Cursor Origin** | Proprietary hosted agent workflows tied to Cursor accounts | No public specification or self-hosted distribution; Refweir is Apache-2.0, runs on your hardware, and interoperates through standard Git and MCP. |
| **Forgejo / Gitea** | General-purpose self-hosted Git forges with human-centric permissions | Refweir embeds short-lived signed leases, a native MCP tool surface, and ref-prefix isolation designed for autonomous agents without sharing a long-lived user PAT. |
| **GitHub / GitLab + Bot PATs** | Managed hosting with broad bot token scopes | A compromised bot PAT can usually touch any ref the bot can access; Refweir leases expire within 1 hour and cannot include protected refs (`main`, `master`, `refs/tags/`). |

---

## 🌐 Service Endpoints

`refweird` hosts all forge transports and APIs on documented, isolated endpoints:

| Endpoint | Protocol | Description |
| :--- | :--- | :--- |
| `http://localhost:8080/` | Web UI | Embedded React 19 product UI & administration |
| `http://localhost:8080/{owner}/{repo}.git` | Git Smart-HTTP | Pure-Go authenticated clone, fetch, and push |
| `ssh://git@localhost:2222/{owner}/{repo}.git` | Pure-Go SSH | Embedded standalone SSH clone, fetch, and push (:2222) |
| `http://localhost:8080/mcp` | MCP JSON-RPC | Read-write Model Context Protocol endpoint |
| `http://localhost:8080/mcp/readonly` | MCP JSON-RPC | Sandboxed read-only Model Context Protocol endpoint |
| `http://localhost:8080/api/v1/*` | REST API | Core forge REST operations |
| `http://localhost:8080/healthz` | HTTP | Liveness probe endpoint |
| `http://localhost:8080/metrics` | Prometheus | Prometheus cluster metrics exposition |

---

## ⚙️ Honest Architectural Limits

Refweir documents its design trade-offs openly:

1. **SQLite WAL Concurrency (Single-Writer)**:
   Refweir uses pure-Go SQLite in Write-Ahead Logging (WAL) mode. Reads scale concurrently across goroutines, while disk write transactions (`git push`, PR creation, comments) are coordinated through SQLite WAL locking. Reproducible end-to-end concurrency results for 1–50 agents are published in the [Benchmarks](#-measured-concurrency-benchmarks) section and [`docs/benchmarks.md`](docs/benchmarks.md).
2. **go-git Performance Profile**:
   Bare repository operations use `go-git/v6` directly in Go memory. While hermetic and CGO-free, `go-git` exhibits higher memory consumption on massive repositories (> 2 GB) compared to native C git.
3. **Event-Driven Auto-Merge**:
   Refweir provides an event-driven auto-merge engine (`AutoMergeEngine`) that monitors PR requirements and executes squash/merge operations once required status check suites pass.
4. **Telemetry (Off by Default)**:
   Telemetry is off by default and consent-based. When explicitly enabled, Refweir sends only an anonymous instance ID, event name, version, and OS family. It never transmits repository names, code, commit content, or user identifiers.

---

## 🧪 Verification & Automated Testing

Every pull request is validated by automated CI gates. Capability counts are synchronized automatically in [`docs/generated/capability_counts.md`](docs/generated/capability_counts.md).

```bash
# Run all Go unit and integration tests
go test ./...

# Run frontend Vitest automated test suite (56 test files, 254 tests)
cd web && npm test

# Verify production frontend build
cd web && npm run build

# Validate documentation & marketing static export
cd site && npm run verify

# Verify clean install and first-run agent loop (runs in 2s)
./scripts/test_first_run.sh
./scripts/test_first_run.sh --mutation
```

---

## 📄 License & Governance

- **Code License:** Licensed under the [Apache License, Version 2.0](LICENSE).
- **Trademarks:** Name and branding guidelines are governed by [TRADEMARK.md](TRADEMARK.md).
- **Security:** Vulnerability reporting policy is available at [SECURITY.md](SECURITY.md).
- **Contributing:** Development runbook and guidelines are in [CONTRIBUTING.md](CONTRIBUTING.md).
- **Code of Conduct:** Community pledge is located at [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).
