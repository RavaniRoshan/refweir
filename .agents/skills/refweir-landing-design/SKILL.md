---
name: refweir-landing-design
description: Design or revise the Refweir public homepage (site/app/page.tsx). Use when changing the hero, page order, headline, CTAs, responsive hierarchy, product captures, or any marketing copy on refweir.dev.
---

# Refweir landing design

The homepage has one job: convince an engineer who lets coding agents write
code that Refweir gives those agents a branch without giving them the merge.
Everything on the page serves that sentence.

## Trigger

Use this skill when you touch `site/app/page.tsx`, `site/app/landing.css`, or
any copy that a visitor reads before installing anything. Not for docs pages
(`site/content/docs/`) and not for the authenticated forge UI (`web/`).

## Non-negotiables

- **The promise is fixed unless the workflow changes.** The headline is
  "Give agents a branch. Keep the merge." If you propose a different one, it
  must state the same two facts: agents get scoped write access, humans keep
  merge authority.
- **The merge authority is visible above the fold.** A reader must learn in the
  first screen who decides a merge. Do not bury it in a feature card.
- **One real capture beats three illustrations.** Use a screenshot of the
  actual Forge UI from `site/public/product/`, label it as a demo capture, and
  put the claim in live text beside it — never inside the image.
- **Claims trace to the ledger.** Every capability sentence must map to a
  `CLAIMS.md` row. If you cannot cite one, the sentence does not ship.
- **No invented telemetry.** No fake counters, fake "agents online" chips, fake
  latency numbers, or fake customer logos. The audit calls this out as a defect
  class (F03/F05/F09).
- **Two paths, never four.** Primary CTA is the quickstart
  (`/docs/getting-started/`). Secondary is the walkthrough (`#workflow`).
  Additional links belong in the header or footer.

## Procedure

1. Read `site/DESIGN.md` for the current surface decision, then
   `site/app/global.css` for the live tokens. Tokens are `--canvas`, `--slab`,
   `--raised`, `--hairline`, `--text-1..3`, `--patina*`, `--brass*`,
   `--danger`, `--ease-out`, `--ease-spring`, `--radius`. Never hard-code a
   hex or OKLCH value in the landing stylesheet.
2. Confirm the capture you plan to use is one of the five distinct originals in
   `site/public/product/`: `forge-home.png` (= `repo-overview.png`),
   `forge-agents.png` (= `agent-console.png`), `forge-audit.png`
   (= `audit-log.png`), `forge-mcp.png` (= `mcp-config.png`), `forge-pr.png`
   (= `pr-checks.png`). Ten filenames, five blobs — do not treat them as ten
   different screens.
3. Write the page order before writing markup: hero → workflow → features →
   limits → install → closing band → footer. Each section answers one question
   a skeptical reader asks, in that order.
4. Build the responsive hierarchy at 360 / 768 / 1440 CSS pixels. On mobile the
   headline, lede, and CTAs stack above the capture; the capture never shrinks
   below a legible crop — prefer a tighter crop over a scaled-down full page.
5. Route every internal link through `asset()` from `site/lib/shared.ts` so the
   `/refweir` base path and the root deployment both resolve.
6. Check the copy against the machine-enforced forbidden phrase list at the
   bottom of `CLAIMS.md`, then run the gates (see Checks).

## Repo-relative references

| Need | File |
|---|---|
| Page structure and copy | `site/app/page.tsx` |
| Landing-only styles | `site/app/landing.css` |
| Shared tokens (light + dark) | `site/app/global.css` |
| Base-path helper, canonical origin | `site/lib/shared.ts` |
| Design decisions and surface split | `site/DESIGN.md` |
| Product captures | `site/public/product/` |
| Claim ledger and forbidden phrases | `CLAIMS.md` |
| Docs routes to link | `site/content/docs/**` |

## Checks

- `cd site && npm run typecheck`
- `cd site && npm run verify` (typecheck → build → check-links → claims-audit)
  at the default `/refweir` base path, then `NEXT_PUBLIC_BASE_PATH="" npm run
  verify` for the root export.
- `go test ./internal/claims/` — the coherence test scans
  `site/{content,app,components}` for retired phrases.
- After `NEXT_PUBLIC_BASE_PATH="" npm run build`, `site/out/` is a **root**
  export. A later plain `npm run build` is needed before serving under
  `/refweir`. Do not mix the two when screenshotting.
- Keyboard: tab through header → CTAs → walkthrough → install. Focus must be
  visible on every control and the skip link must be the first tab stop.
- Theme: light and dark via `prefers-color-scheme`; no toggle is required, and
  neither theme may lose contrast on the accent line.
- Reduced motion: `prefers-reduced-motion: reduce` removes every entrance and
  scroll animation (see `refweir-ui-motion`).
- No-JS: the h1, the lede, both CTAs, all four walkthrough panels, and the
  install command must be readable in the static HTML.
