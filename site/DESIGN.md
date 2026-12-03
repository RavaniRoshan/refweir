# Refweir — design system for the forge, the docs, and the public site

The product (`web/`), the documentation (`site/content/docs/`), and the public
pages (`site/app/page.tsx`, `site/app/changelog/page.tsx`) share **one palette,
one typeface and one set of radii**. The marketing pages add a wash layer and a
wider type ramp on top; they never introduce a second brand.

Per the decision on 2026-11-24 the root (`/`) serves the product landing page.
Per the decision on 2026-12-01 that page was rebuilt around the review workflow:
an agent gets a scoped lease on a branch, and the human keeps the merge.

Three surfaces:

1. **Forge UI (`web/`)** — dense React Aria application embedded in `refweird`.
2. **Docs (`site/content/docs/`)** — Fumadocs under `/docs/`.
3. **Public pages (`/`, `/changelog/`)** — static Next.js export, supported at
   `/refweir` (GitHub Pages) and at the root (`NEXT_PUBLIC_BASE_PATH=""`).

---

## Source of truth

| Layer | File | Owns |
|---|---|---|
| Product tokens | `web/src/styles/tokens.css` | palette, radii, font stacks, motion |
| Product semantics | `web/src/styles/theme.css` | shadcn-style aliases over the tokens |
| Site tokens | `site/app/global.css` | the same values plus washes, type ramp, `--color-fd-*` |
| Public styles | `site/app/landing.css` | the marketing grammar only (`.rw-*`) |
| Marketing components | `site/components/marketing/` | header, hero, guided review, bento, team, faq, footer, reveal |
| Client marks | `site/components/marketing/brand-marks.tsx` | vendor glyphs for the integration tiles |
| PR #41 fixture | `site/components/marketing/pr41-fixture.ts` | shared demo fixture for the hero verdict card and guided review |
| Fonts | `site/app/layout.tsx`, `web/src/main.tsx` | `Instrument Sans Variable` + `IBM Plex Mono` (400/500/600/700) |
| Claims gate | `site/scripts/audit-claims.mjs`, `internal/claims/coherence_test.go` | verifiable claims |

A colour changes in `web/src/styles/tokens.css` first, then in
`site/app/global.css`. Nothing else may define a colour.

---

## Palette — Signal Scanner Indigo & Crisp White

Light-first on public pages and docs (`defaultTheme: 'light'`, `forcedTheme: 'light'`), paired with a harmonised deep indigo-slate dark mode in the embedded Forge (`web/`):

| Role | Token | Value | Use |
|---|---|---|---|
| Canvas | `--canvas` | `#FFFFFF` (web `#F9F9FC` light / `#161724` dark) | editorial studio background |
| Card slab | `--slab` | `#FFFFFF` (web `#1F2133` dark) | flat cards & chrome |
| Warm border | `--hairline` | `#D2C7BB` | structural dividers & outlines |
| Primary ink | `--text-1` | `#111827` (dark `#F8FAFC`) | display & body ink |
| Secondary ink | `--text-2` | `#4B5563` (dark `#CBD5E1`) | muted descriptions |
| Primary accent | `--signal` / `--patina` | `#4F5FD5` (hover `#3F4EC4`) | primary CTA fills, links |
| Signal accent | `--patina-bright` / `--signal-bright` | `#8B6EF7` | scanner highlights, focus accents |
| Live signal beacon | `--lime` | `#C8FF3C` | live status dot / CLI terminal cursor accents |
| Status | `--success` / `--danger` / `--warn` | `#16A34A` / `#DC2626` / `#D97706` | check pass, blocked merge, stale |

### Plate (`#2D2F46`) — deep indigo-slate scanner panels

The hero scanner card, the guided review console, the enforcement bento, the sticky release panel, and the footer render on deep indigo-slate (`#2D2F46`) with stepped inner wells (`#232539` sunken, `#353754` raised):

| Token | Value | Role |
|---|---|---|
| `--plate` | `#2D2F46` | scanner surface field |
| `--plate-raised` | `#353754` | nested cards & telemetry tiles |
| `--plate-sunken` | `#222437` | CLI transcripts, code diffs & merge gates |
| `--plate-ink-1/2/3` | `#F8FAFC` / `#CBD5E1` / `#94A3B8` | heading, body, label contrast |
| `--plate-hairline-soft/–/strong` | white `8%` / `13%` / `rgba(139, 110, 247, 0.34)` | structural & scanner borders |
| `--plate-cobalt` / `--plate-indigo` | `#8B6EF7` / `#4F5FD5` | telemetry highlights & active rings |
| `--plate-pass` / `--plate-fail` / `--plate-stale` | `#34D399` / `#FB7185` / `#FBBF24` | semantic status indicators paired with text labels |

Contrast targets across every section: **>= 4.5:1** for body copy and labels, **>= 3:1** for large display headings. Pure CSS fallback ensures immediate readability when JavaScript or WebGL is unavailable.

### Studio Washes (`site/` only)

| Token | Value | Used by |
|---|---|---|
| `--wash-band` | `#F7F7FB` | subtle alternating band & table hover |
| `--wash-sky` | `#F3F5FD` | guided review canvas & closing CTA field |
| `--wash-lilac` | `#F4F1FE` | secondary signal highlights |
| `--wash-cream` | `#FAF7F3` | warm neutral secondary wells aligned with `#D2C7BB` |

## Type — `IBM Plex Mono` + `Instrument Sans`

- **`IBM Plex Mono`** (400, 500, 600, 700): display statements, telemetry HUD headers, ordinals, commit SHAs, lease IDs, refs, and CLI commands (`tabular-nums`).
- **`Instrument Sans Variable`**: body paragraphs, descriptions, FAQ prose, and UI labels (`web/` & `site/`).

| Token | Spec | Use |
|---|---|---|
| `--t-display` | `clamp(2.25rem, 4.9vw, 3.85rem)` / 0.98 / `-0.03em` | hero promise |
| `--t-statement` | `clamp(2rem, 3.2vw, 3rem)` / 1.05 / `-0.03em` | full-bleed band statements |
| `--t-h2` | `clamp(1.85rem, 3.4vw, 2.5rem)` / 1.06 / `-0.03em` | section heads |
| `--t-h3` | `1.5rem` / 1.15 | step / card titles |
| `--t-h4` | `1.25rem` / 1.2 | secondary headings |
| `--t-lead` | `clamp(1rem, 1.25vw, 1.1875rem)` / 1.5 | standfirst prose |
| `--t-body` | `1rem` / 1.55 | prose |
| `--t-ui` | `0.875rem` / 1.4 / 500 | controls & links |
| `--t-label` | `0.75rem` / 1 / 500 / uppercase `IBM Plex Mono` | HUD badges, ordinals |

Two steps of heading, no more: a section head on the page is `--t-h2`, and the
one statement inside a full-bleed band — the loop, the client band, the team,
the closing CTA — is `--t-statement`. Both are 740 at 105% width with the same
tracking, so a heading never changes weight because it moved section.

No section is introduced by a label. A mono micro-label above a heading is a
kicker, and a kicker is a caption for a heading that could not carry itself:
it is not used on this page at any size, and the section heads open on the
claim instead. The only uppercase mono that survives is a **group label** — a
caption for a *list* of links or a set of tiles (`(PRODUCT)`, `(DOCS)` in the
footer, the `Sign in` rail in the nav sheet) — and the row index in a numbered
list, where it is an ordinal rather than a descriptor.

**Floor.** Functional text — links, buttons, nav items, table cells, meta rows
— is 11px minimum; nothing on the page is set below it. Smallprint that is
neither read at speed nor clicked sits at 12px and above. The one documented
exception is the drawn product window (`forge-mock.tsx`, `demo-loop.tsx`,
`review-mocks.tsx`): those paint Refweir's own application at roughly two
thirds of life size, so their chrome is metered against a 12px body *inside*
that window — 10px labels, in the way a real app's chrome is smaller than its
content. Lifting them to the page floor would make the depicted chrome taller
than the rows it labels and stop the window reading as an application. The
exception is stated in each of those three files and nowhere else.

The forge keeps its own 13–14px scale in `web/`; only the family and the
palette are shared.

---

## Radii and measure

One radius per surface size, declared once and inherited, so corners line up
wherever two of them meet.

| Token | Value | Surface |
|---|---|---|
| `--pill` | `9999px` | buttons, pills, nav shell, badges |
| `--radius-xl` | `1.625rem` (26px) | outer Signal Scanner panels, bento cards, accordion stack |
| `--radius-lg` | `1.5625rem` (25px) | interactive tabs, step controls, client tiles |
| `--radius-md` | `1.125rem` (18px) | review records, inner modules |
| `--radius-sm` | `0.75rem` (12px) | code wells, check cards |
| `--radius-xs` | `0.5rem` (8px) | compact controls |
| `--radius-2xs` | `0.25rem` (4px) | inline tags |

No rule in `landing.css` writes a radius literal: it names a step, so a new
surface lands on the scale instead of beside it.

Sections are spaced by one measure, `--section-y: clamp(4.5rem, 7vw, 7rem)`,
and `--section-y-tight` for the two that carry a rule rather than a field. The
page used to run 64 → 112px depending on the section, which is the difference a
reader feels as "not settled" without being able to name it.

Images inside the capture carousel use `calc(var(--card-radius) - 0.75rem)` so
their corners sit concentrically inside the browser chrome.

`--shell: 82rem` with `--gutter: 1.5rem` (4rem at ≥78rem). The forge keeps its
own compact rhythm.

---

## Public page grammar

Chrome is a bar attached to the top edge, not a floating capsule. It is
`var(--bar-h)` (3.75rem) tall, sticky at `top: 0`, and its inner track is the
same `--shell` + `--gutter` measure as every section, so the wordmark starts on
the identical left edge as the headings below it — the old capsule was capped
at 64rem, which left the chrome 57px inside the page at desktop widths. At rest
the bar has no surface and no border, so the fold is uninterrupted; after 8px
of travel it takes `--slab` at 86% with a 16px blur and a `--hairline` under it,
and the page scrolls beneath that plate rather than under a lid. Two menus
(Workflow, Docs) open under their triggers on hover or on click, as a
`--raised` card with `--radius-xl`, `--shadow-panel` and a two-column grid of
inset `--canvas` tiles; every destination in them is a section of this page or
a docs route that exists. Below 62rem the same bar keeps brand and a hairline
toggle, and the sheet is portalled to `<body>` — `position: fixed` inside the
bar would be trapped by its own `backdrop-filter` — with a scroll lock, Escape
to close and focus returned to the toggle.

Order is fixed unless a reader would notice the change:

1. **Hero & verdict** — dark plate (`--plate`) composing the stepped uppercase
   headline (*Give agents a branch. Keep the merge.*), concise explanation, two
   differentiated actions (lime *Try Refweir locally* and plate-outline *See a
   blocked merge*), and a compact `PR41_FIXTURE` verdict preview card on the right
   with a reduced-height geometric grid/drift pattern along the lower edge.
2. **Primary guided review** — full-bleed pale blue band (`--wash-sky`)
   consolidating the lease-to-merge story into one 5-step interactive review
   (`Lease → Branch push → Checks → Refused push → Blocked merge`) around the
   same PR #41 fixture. Active tabs highlight in lime (`--lime`), product windows
   stay near-black (`--plate`) with steady height across steps on desktop,
   verdict and blocking reason precede the file list and optional *Inspect diff*
   disclosure on mobile, and playback only runs when requested.
3. **Local install & client setup** — executable, shell-labeled terminal sequence
   (`install.sh`, `refweird bootstrap`, `REFWEIR_DATA_DIR="$PWD/data" refweird`)
   paired with the startup listening signal, native Windows ZIP link, and six
   compatible MCP / Git integration tiles.
4. **Architecture & enforcement (`Bento` + `#evidence`)** — near-black `--plate`
   bento grid linking via Next `<Link>` (`basePath`-aware) to capability leases,
   Git transport, merge engine, and architecture, followed by grounded v0.6.0-beta
   limitations and repository artifacts (`THREAT_MODEL.md`, `LAUNCH_READINESS.md`,
   `CHANGELOG.md`, `LOOP_GOALS.md`, GitHub Releases).
5. **Compact maintainer block (`#team`)** — deep-blue band (`--patina`) with the
   duotone `luminosity` portrait beside a compact editorial statement and repo links.
6. **Questions & sticky release card (`#questions`)** — six numbered `<details>` rows
   paired with the sticky `v0.6.0-beta · Apache-2.0` card and lime primary CTA.
7. **Closing CTA** — pale blue wash (`--wash-sky`) repeating *Try Refweir locally*
   and *See a blocked merge*.
8. **Footer** — near-black (`--plate`) bar with the `refweir` wordmark, site map,
   ask-an-AI tiles, live local clock, `Back to top`, and version metadata.
    `/` whose glyphs are `aria-hidden` so a screen reader hears the label once;
    it is hidden in print.

Rules: one accent per screen; every mock is labelled demo data; no metric
counter, status widget, customer logo or quote until one exists. The four
records inside the accordion are controls, not pictures — see *Demo records*
below — but each one renders its default state on the server, so the panels
still read with JavaScript disabled.

---

## Motion

| Event | Treatment |
|---|---|
| hover / press / focus | 120–160ms colour; focus appears immediately |
| link arrow | `translateX(2px)` on hover |
| pill press | `scale(0.985)` on `:active` |
| tile / panel lift | `translateY(-2px…-3px)` only under `(hover: hover)` |
| hero entrance | five children rise 14px in sequence, 760ms, 60ms apart |
| accordion | `grid-template-rows: 0fr → 1fr`, 220ms; plus rotates 180ms |
| rail | native `scroll-snap`, `scrollTo` with `smooth` unless reduced motion |
| active dot | width 6px → 18px, 200ms, so position reads without colour |
| section reveal | `[data-reveal]` → opacity + 10px, 520ms, 40–80ms stagger |
| loop beat | crossfade + 10px, 400ms; transcript lines stagger 60ms apart |

Unknowns are never animated: no skeleton may imply data that has not arrived,
and no transition may stand in for a successful write.

The four demo records carry their own local motion, all of it 120–200ms and all
of it reversible by the reader: the lease countdown ticks, the whitespace
toggle moves its knob, the check rows take a selection ring, and the merge gate
strikes through the blockers it has resolved. Under `prefers-reduced-motion`
the global 1ms override flattens every one of them to an instant state change,
which is correct — each control still reports its state in text.

`[data-reveal]` and the loop are the only two places where content starts
invisible. Both are guarded so that nothing depends on the animation: three
guards make `[data-reveal]` visible without the observer (the `<noscript>` style
block in the page, the `prefers-reduced-motion` block and the `@media print`
block in `landing.css`), and the loop carries the same `<noscript>` guard plus a
still mode — `data-mode="still"`, set after mount so the server and client trees
agree — under which all five screens are drawn and labelled and the timer is
never started. The loop is the one place on the page that uses `motion/react`:
five screens and one progress bar have to advance together against a clock,
which is coordination no CSS transition can express. Everything else stays CSS.

---

## Product & demo markup (`PR41_FIXTURE` + `GuidedReview`)

`site/components/marketing/pr41-fixture.ts` is the shared source of truth for the
hero verdict card (`hero.tsx`) and the 5-step guided review (`guided-review.tsx`)
plus the Bento card examples (`bento.tsx`). Every panel renders ordinary semantic
HTML (never screenshots or canvases for prose/diffs), shows a `Demo data` label,
uses consistent pass/blocked/stale badges with paired text and icons, and keeps the
layout steady across steps on desktop.

The PNGs under `site/public/product/` are used only by the docs and the Open Graph
image (`site/app/layout.tsx`). They were captured with:

```bash
bash scripts/capture/seed.sh /tmp/refweir-capture 18081
# Playwright: 1440×900 CSS viewport, deviceScaleFactor 2, dark scheme,
# token injected into localStorage, onboarding tour suppressed
```

| Asset | View |
|---|---|
| `site/public/product/forge-pr.png` | pull request: lease scope, checks, merge gate |
| `site/public/product/forge-home.png` | repository overview + review queue |
| `site/public/product/forge-agents.png` | agent console: leases + MCP |
| `site/public/product/forge-mcp.png` | MCP configuration |
| `site/public/product/forge-audit.png` | audit log |

Ten filenames resolve to five blobs (`repo-overview`, `agent-console`,
`pr-checks`, `mcp-config`, `audit-log` are aliases). Do not treat them as ten
screens, and do not caption a screenshot as live data.

---

## Interactive steps inside the guided review (`guided-review.tsx`)

- **Step 1 (`Lease`):** interactive ref probe toggling allowed (`refs/heads/agent/refund-guard`) and refused (`refs/heads/main`, `refs/tags/v2.0.0`) examples.
- **Step 2 (`Branch push`):** accepted Smart-HTTP push transcript recording lease ID `AG_7F3C_A91`.
- **Step 3 (`Checks`):** radio group binding passing checks to `9f2c1ab` vs marking `3f8a1c0` stale.
- **Step 4 (`Refused push`):** pre-receive refusal on `refs/heads/main` with expandable secondary refusals and explicit contrast against review policy.
- **Step 5 (`Blocked merge`):** verdict and blocking reason shown before the file list, with `"Inspect diff"` disclosure and `"Ignore whitespace"` switch.

The marks in `brand-marks.tsx` come from the vendors' published glyphs
(simple-icons CC0, LobeHub for Cline) and are filled with `currentColor` so they
inherit the tile. Attribution of compatibility only — never a claim of
partnership.

---

## Guardrails

- No stale screenshots, invented metrics, fabricated activity, or stock photos.
- No claim without a row in `CLAIMS.md`; `npm run claims-audit` reads the built
  docs HTML (10 required needles, 19 forbidden phrases) and
  `internal/claims/coherence_test.go` scans `site/{content,app,components}` for
  the retired phrases at the bottom of `CLAIMS.md`.
- Every push gate: `cd site && npm run verify` (at `/refweir` and at root),
  `cd web && npm test && npm run build`, `go test ./...`.
