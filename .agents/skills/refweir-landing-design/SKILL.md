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
  (`/docs/getting-started/`). Secondary is the review walkthrough
  (`#walkthrough`). Additional links belong in the header or footer.
- **The page has one shape.** Centred hero → full-bleed wash with the real
  capture → off-white statement band → editorial pair + colour-stepped
  accordion → three-step numerals with the install commands → client tiles →
  pastel evidence rail → evidence grid → sky closing CTA → dark footer. Reorder
  only with a reason a reader would notice.

## Procedure

1. Read `site/DESIGN.md` for the current surface decision, then
   `site/app/global.css` for the live tokens. Structure tokens are `--canvas`,
   `--slab`, `--raised`, `--hairline`, `--text-1..3` and the accent ramp
   `--patina`, `--patina-hover`, `--patina-ink`, `--patina-soft`,
   `--patina-bright`. Marketing-only tokens are the washes `--wash-band`,
   `--wash-sky`, `--wash-lilac`, `--wash-cream`, `--wash-butter-1..4` plus
   `--ink-blue`, the two radii `--pill` and `--card-radius`, the `--shell` /
   `--gutter` measure and the type ramp `--t-display` … `--t-label`. Never
   hard-code a hex or OKLCH value in `landing.css`; if a value is missing, add a
   token to `global.css` and mirror it from `web/src/styles/tokens.css` when the
   forge needs it too.
2. Money and metric claims do not belong here. The proof band lists artefact
   files in the repository (changelog, threat model, readiness report), not
   customer logos or quotes, because neither exists yet.
2. Confirm the capture you plan to use is one of the five distinct originals in
   `site/public/product/`: `forge-home.png` (= `repo-overview.png`),
   `forge-agents.png` (= `agent-console.png`), `forge-audit.png`
   (= `audit-log.png`), `forge-mcp.png` (= `mcp-config.png`), `forge-pr.png`
   (= `pr-checks.png`). Ten filenames, five blobs — do not treat them as ten
   different screens.
3. Write the copy before writing markup. Every section answers one question in
   order: what is this → what does the merge screen actually show → why one
   binary → how does an agent get access → how do I install it → what does it
   work with → what evidence can I read → where do I start. Keep section
   headings in sentence case and the eyebrow labels in mono uppercase.
4. Build the responsive hierarchy at 360 / 768 / 1440 CSS pixels. On mobile the
   headline, lede, and CTAs stack above the capture; the capture keeps a
   `--gutter` margin instead of bleeding to the edge, and the accordion becomes
   one column. The `--t-display` clamp must keep the headline to two lines at
   1440 and three at 390 — if it breaks to four, the measure is wrong, not the
   copy.
5. Route links two ways and never mix them up: page navigation goes through
   `next/link` (it applies the base path itself), while a raw `src` or `href`
   for an absolute file (`/product/forge-pr.png`) goes through `asset()` from
   `site/lib/asset.ts`. A hard-coded `/product/...` in an `<img>` breaks the
   `/refweir` export.
6. Check the copy against the machine-enforced forbidden phrase list at the
   bottom of `CLAIMS.md`, then run the gates (see Checks).

## Repo-relative references

| Need | File |
|---|---|
| Page structure and copy | `site/app/page.tsx` |
| Marketing styles (home + changelog) | `site/app/landing.css` |
| Header, footer, rail, reveal | `site/components/marketing/` |
| Second marketing route | `site/app/changelog/page.tsx` |
| Shared tokens, washes, type ramp | `site/app/global.css` |
| Forced theme (site is light-only) | `site/components/provider.tsx` |
| Client marks for the tiles | `site/components/marketing/brand-marks.tsx` |
| Interactive demo records | `site/components/marketing/review-mocks.tsx` |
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
  visible on every control, the skip link must be the first tab stop, and the
  records inside the walkthrough must be operable without a mouse: ref probes
  as buttons, the whitespace switch as `role="switch"`, the check rows as an
  arrow-key radio group, the merge gates as buttons.
- Theme: the public site is light-only and forces it in
  `site/components/provider.tsx`. Load the page with
  `colorScheme: 'dark'` and confirm `document.documentElement.className` is
  still `light` — a reader's OS preference must not repaint the brand. The
  forge in `web/` keeps its own System/Light/Dark control.
- Reduced motion: `prefers-reduced-motion: reduce` removes every entrance and
  scroll animation (see `refweir-ui-motion`).
- No-JS: the h1, the lede, both CTAs, the four step summaries, the first step's
  panel with its default record, both install commands and every rail card must
  be readable in the static HTML. The demo records are client components, so
  check that their default state is server-rendered rather than blank. `[data-reveal]` is forced visible by the page's `<noscript>`
  block — check it, because a missing guard hides a whole section.
- Print: `@media print` must force `[data-reveal]` visible, drop the fixed
  header and the pills, and paint the washes white.
- Both routes: `/` and `/changelog/` must each carry their own canonical
  (`https://refweir.dev/` and `https://refweir.dev/changelog/`) and appear once
  in `sitemap.xml`.
