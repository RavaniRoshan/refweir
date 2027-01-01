# Site Design — Blueprint Sheet (`site/DESIGN.md`)

**Revision:** 2026-12-30 — complete wipe and rebuild of the marketing landing page.
**Supersedes:** the Originkit / pastel-band / capture-stage system (previously 118 KB `landing.css`, 12 marketing components, hero-62).

## 1. Principle

Refweir is a single pure-Go binary with a narrow, enforceable contract: an agent gets a short-lived lease on `refs/heads/agent/*`, pushes plain Git, and a human merges through policy. The landing page should read like that contract — technical, quiet, legible, and honest — rather than like a feature wall.

**Rules:**
- **One surface, one ink, one accent.** The warm-paper neutral canvas (`--canvas`) and near-black ink (`--text-1`) from `site/app/global.css`; the brand indigo (`--patina`) is the only interactive accent. No pastel bands, no gradients, no drifting canvas, no decorative shadows.
- **Hairlines and typography do the work.** 1px rules, strict 12-column grid, generous vertical rhythm, monospace section indices (`01 / THE CONTRACT`), one display headline scale.
- **No invented product screenshots or fixtures.** Real commands and real policy facts replace mock PRs, mock leases, and "Demo data, seeded locally" captions.
- **No decorative motion.** Only 120 ms copy-state feedback; everything honors `prefers-reduced-motion` and works without JavaScript (only the copy buttons are client components).
- **No customer, endorsement, or unverified claim.** Client names are plain links to setup docs with a visible "No customer relationship, no vendor endorsement" note.

## 2. Structure (six sections)

1. **Header** — wordmark `refweir` left; `Docs`, `Changelog`, `GitHub` links; one install pill to `#install`. Static, no floating capsule.
2. **Hero** — declarative headline "Give agents a branch. Keep the merge." + one-sentence subhead + copyable install command + `Read the docs` link + spec line (`CGO_ENABLED=0 · SQLite WAL · Apache-2.0 · v0.7.0`).
3. **01 / The contract** — three wide ruled rows: **Lease** (1-hour HMAC/Ed25519 lease, `refs/heads/agent/*`, `README.md:MAX`), **Branch** (plain Git over `:8080` Smart-HTTP or `:2222` pure-Go SSH, MCP at `/mcp` and `/mcp/readonly`), **Merge** (checks bound to head commit, rulesets, human authority). Each row carries a real monospace command or JSON shape and a doc link.
4. **02 / Install** — one dark terminal panel with the two real commands (`install.sh | bash`, `refweird bootstrap ...`), a short note about the one-time API key, and `REFWEIR_LISTEN_ADDR` / `REFWEIR_SSH_ADDR` port-override hint.
5. **03 / Works with** — monochrome compatibility strip listing Claude Code, Cursor, Cline, Codex CLI, any MCP client, and Git over SSH, each linking to a tested guide.
6. **04 / Limits & sources** — four honest architectural limits (SQLite single-writer, go-git memory on >2 GB repos, LFS v1 experimental/frozen, SSO returns 501) plus a source list linking `THREAT_MODEL.md`, `CLAIMS.md`, `LAUNCH_READINESS.md`, `CHANGELOG.md`, and GitHub Releases, followed by a plain footer with Apache-2.0 and `/refweir` canonical origin.

The `/changelog/` route uses the same `SiteNav` and `SiteFoot` chrome plus `home.css` classes for its entry list; no `.rw-*` styles remain.

## 3. Files

| Path | Role |
| :--- | :--- |
| `site/app/home.css` | Single stylesheet for landing and changelog chrome (~6 KB, replaces 118 KB `landing.css` and `originkit-section-theme.css`). |
| `site/app/page.tsx` | Landing markup; server component except `CopyCommand`. |
| `site/app/changelog/page.tsx` | Changelog markup using the same chrome. |
| `site/components/home/site-nav.tsx`, `site-foot.tsx` | Shared static header and footer. |
| `site/components/copy-command.tsx` | Existing client copy button, restyled via `home.css`. |

Deleted: `site/app/landing.css`, `site/app/originkit-section-theme.css`, `site/components/originkit/**`, `site/components/marketing/**`.

## 4. Verification gates

- `cd site && npm run verify` at `/refweir` and with `NEXT_PUBLIC_BASE_PATH=""` (typecheck, build, check-links, claims-audit).
- `go test ./internal/claims -v`.
- Playwright/manual check: zero horizontal overflow at 360 / 768 / 1440, contrast ≥ 4.5:1 for body text in light and dark, no `<img>` or `<canvas>` on the landing, skip link and every interactive control keyboard reachable.
