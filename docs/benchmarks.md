# Refweir — Performance & Concurrency Benchmarks (`docs/benchmarks.md`)

Conducted on: December 27, 2026
Harness: [`bench/main.go`](../bench/main.go)
Environment: Linux x86_64 (WSL2 kernel 6.18.58.1-microsoft-standard-WSL2), AMD Ryzen 7 4800H (16 CPU cores), 7.5 GiB RAM, Go 1.27.4 (`CGO_ENABLED=0`), git 2.43.0, SQLite WAL mode, Pure-Go Smart-HTTP transport.
Repository fixture: single seeded `benchteam/demo` bare repository (initial commit, one small patch per agent).
Run type: single local run, no other workload. Numbers vary with hardware; reproduce with `go run ./bench/main.go` after `go build -o bin/refweird ./cmd/refweird` (the harness points pre-receive hooks at `bin/refweird` unless `REFWEIRD_PATH` is set).

---

## 1. Concurrency Benchmark Summary

The benchmark harness tests autonomous agent lifecycle operations end-to-end:
1. **Lease Issuance:** Request HMAC-SHA256 capability lease via MCP (`lease_request`).
2. **Git Clone:** Shallow clone bare repository over HTTP transport under lease credentials.
3. **Branch & Push:** Create isolated `agent/*` branch, commit patch, and push with pre-receive secret scanning.
4. **Pull Request:** Open PR via MCP JSON-RPC protocol against target branch.

### Results Table (Measured Latency, p50 / p95 / p99)

| Concurrency Tier | Lease Issuance | Git Clone | Git Push | PR Open | Full Agent Loop |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **1 Agent (Baseline)** | 2 ms / 2 ms / 2 ms | 93 ms / 103 ms / 103 ms | 400 ms / 400 ms / 400 ms | 2 ms / 3 ms / 3 ms | **501 ms / 510 ms / 510 ms** |
| **5 Concurrent Agents** | 5 ms / 54 ms / 54 ms | 107 ms / 117 ms / 117 ms | 319 ms / 410 ms / 410 ms | 5 ms / 8 ms / 8 ms | **482 ms / 528 ms / 528 ms** |
| **20 Concurrent Agents** | 20 ms / 255 ms / 311 ms | 304 ms / 371 ms / 398 ms | 577 ms / 886 ms / 892 ms | 14 ms / 77 ms / 101 ms | **1.000 s / 1.251 s / 1.261 s** |
| **50 Concurrent Agents** | 197 ms / 883 ms / 1.014 s | 434 ms / 641 ms / 706 ms | 1.182 s / 1.720 s / 1.728 s | 18 ms / 61 ms / 73 ms | **2.067 s / 2.135 s / 2.339 s** |

---

## 2. Key Findings & Performance Characteristics

1. **MCP operations stay in the low milliseconds at 1–5 agents:**
   - Capability lease generation (`lease_request`) measured 2–5 ms p50 and 2–54 ms p95 at 1–5 agents.
   - PR creation (`pull_request_create`) measured 2–5 ms p50 and 3–8 ms p95 at 1–5 agents.
   - At 50 agents, lease p95 rises to 883 ms and PR-open p95 stays at 61 ms.
2. **Smart-HTTP clone and push scale without SQLite lock failures:**
   - Shallow clones measured 93–434 ms p50 from 1 to 50 agents.
   - Git push accounts for the majority of total loop time: 400 ms of 501 ms at 1 agent, and 1.182 s of 2.067 s at 50 agents.
   - The SQLite WAL implementation (`modernc.org/sqlite`, zero cgo) completed the run without `SQLITE_BUSY` errors or database locking failures.
3. **Throughput:** the 50-agent tier completed 50 full agent loops in 2.35 s (21.28 ops/sec) on the hardware above. No synthetic write-txn/sec or read-lookup/sec rate is published because the harness does not measure those counters directly.
