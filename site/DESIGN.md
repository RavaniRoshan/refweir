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
| Marketing components | `site/components/marketing/` | header, footer, rail, reveal, review records |
| Client marks | `site/components/marketing/brand-marks.tsx` | vendor glyphs for the integration tiles |
| Demo records | `site/components/marketing/review-mocks.tsx` | the four interactive review records |
| Fonts | `site/app/layout.tsx` | Mona Sans Variable, `standard.css` (weight + width axes) |
| Claims gate | `site/scripts/audit-claims.mjs`, `internal/claims/coherence_test.go` | verifiable claims |

A colour changes in `web/src/styles/tokens.css` first, then in
`site/app/global.css`. Nothing else may define a colour.

---

## Palette

Dark-first. The five brand values are the owner's design system verbatim, in
OKLab, and every semantic token below is a translation of them rather than a
separate choice:

| Brand value | OKLab | Becomes |
|---|---|---|
| text | `oklab(19.05% -0.013 -0.030)` | the dark page field, and the light-mode ink |
| background | `oklab(96.89% -0.006 -0.010)` | the dark-mode ink, and the light field |
| primary | `oklab(39.51% -0.028 -0.100)` | `--patina`, the one interactive accent |
| secondary | `oklab(73.69% 0.080 0.070)` | `--brass`, the warm counterweight |
| accent | `oklab(78.14% -0.087 0.150)` | `--lime`, reserved for act-or-notice |

`:root` carries the dark half; `@media (prefers-color-scheme: light)` restores
the literal palette. Nothing in a component reads the media query, so both
modes are one system and a section can never be half-converted.

| Token | Dark (default) | Light | Role |
|---|---|---|---|
| `--canvas` | `oklab(19.05% -0.013 -0.03)` | `oklab(96.89% -0.006 -0.01)` | page field |
| `--slab` | `oklab(22.4% -0.013 -0.028)` | `oklab(99.4% -0.003 -0.005)` | cards, capture chrome |
| `--raised` | `oklab(25.2% -0.012 -0.026)` | `oklab(93.6% -0.008 -0.012)` | hover, inset |
| `--text-1` | `oklab(96.89% -0.006 -0.01)` | `oklab(19.05% -0.013 -0.03)` | ink |
| `--text-2` | `oklab(75.5% -0.008 -0.016)` | `oklab(43% -0.012 -0.024)` | muted copy |
| `--patina` | `oklab(48% -0.055 -0.12)` | `oklab(39.51% -0.028 -0.10)` | accent, saturated bands |
| `--patina-bright` | `oklab(70% -0.08 -0.15)` | `oklab(50% -0.1 -0.19)` | links and accent ink |
| `--lime` | `oklab(78.14% -0.087 0.15)` | same | the one loud colour |
| `--brass` / `--warn` | `oklab(73.69% 0.08 0.07)` | same | pending, stale |
| `--danger` | `oklch(70% 0.155 25)` | `oklch(55% 0.21 27)` | blocked, failed |
| `--success` | `oklch(72% 0.14 150)` | `oklch(53% 0.13 152)` | passed |

Three tokens exist because a token can only mean one thing:

- `--patina-ink` — light ink for a saturated band, in both modes. The team band
  and the client band paint their own field, so their ink may not follow the
  page's polarity.
- `--inverse-bg` / `--inverse-ink` / `--inverse-accent` — objects that invert
  against the page: the open question row and the release card. On a dark page
  they lift one step; on a light page they go fully dark.
- `--cta-ink` — the closing CTA. On the dark half it is page ink, because
  `--ink-blue` is a band fill there and would vanish into the wash.

### Plate — the four bands that stay dark in both modes

The fold, the demo loop, the bento and the footer paint their own field
whatever the device prefers, so their ink may not follow the page's polarity
either. They all read one ramp, which is why the page has one dark instead of
four near-blacks, and why the raised and sunken steps are the same distance
apart in every one of them.

| Token | Value | Role |
|---|---|---|
| `--plate` | `oklch(0.148 0.012 265)` | the field |
| `--plate-raised` | `oklch(0.196 0.013 265)` | windows, cards on the field |
| `--plate-sunken` | `oklch(0.142 0.012 265)` | transcripts, gates |
| `--plate-ink-1/2/3` | `0.97 / 0.75 / 0.64` at the same hue | heading, body, label |
| `--plate-hairline-soft/–/strong` | white at `5 / 8 / 14%` | rules on the field |
| `--plate-cobalt` | `oklch(0.78 0.135 258)` | the accent that survives charcoal |
| `--plate-pass` / `--plate-fail` | `0.8 0.15 150` / `0.76 0.16 27` | state dots, verdicts |

Anything that reads a `--plate-*` token is a plate; anything that reads
`--text-*` follows the device. A section may not mix the two.

Contrast commitments, measured through canvas-resolved computed colours rather
than by parsing `getComputedStyle` strings: **zero** text roles below 4.5:1 (or
3:1 at display sizes) in either mode, across every section of the landing page.
`--patina-bright` and `--lime` are never body copy.

### Marketing washes (`site/` only)

The forge never paints a wash; the public pages use five. In dark mode each is
the same hue at a low lightness, so a pastel panel reads as a lit surface on a
dark page rather than a hole punched in it.

| Token | Dark | Light | Used by |
|---|---|---|---|
| `--wash-band` | `oklab(21.5% -0.01 -0.022)` | `oklab(98% -0.002 -0.004)` | statement band, mock bars |
| `--wash-sky` | `oklch(0.315 0.045 250)` | `oklch(0.93 0.038 245)` | capture stage, closing CTA |
| `--wash-lilac` | `oklch(0.335 0.05 300)` | `oklch(0.94 0.042 300)` | band art, checks panel |
| `--wash-cream` | `oklch(0.325 0.048 60)` | `oklch(0.955 0.022 75)` | diff panel |
| `--wash-butter-1..4` | `oklch(0.325 0.055 258)` → `oklch(0.256 0.046 258)` | `oklch(0.94 0.045 258)` → `oklch(0.865 0.052 258)` | accordion steps |

The accordion is four steps of the brand indigo in both modes. It used to be
four steps of the lime accent, which loses its chroma at low lightness and
turns olive — the one green on a page whose accents are cobalt and lime, and a
different object in each mode.

A wash is a background, never a text colour. The dark ramp stops at 0.285
rather than inverting the light one, because body ink on a wash has to clear
4.5:1 in both modes.

## Type

Mona Sans Variable with both the weight and width axes loaded
(`@fontsource-variable/mona-sans/standard.css`), so headings can run wider than
body without a second font. Mono is the system stack; it carries every label,
SHA, ref and command.

| Token | Spec | Use |
|---|---|---|
| `--t-display` | `clamp(2.75rem, 6.4vw, 4.5rem)` / 0.97 / 760 / `-0.035em` / stretch 108% | hero |
| `--t-statement` | `clamp(2.25rem, 3.4vw, 3.25rem)` / 1.05 / 740 / `-0.03em` | full-bleed band statements |
| `--t-h2` | `clamp(2rem, 3.9vw, 2.75rem)` / 1.05 / 740 / `-0.03em` | section leads |
| `--t-h3` | `1.9375rem` / 1.10 / 720 | accordion row titles |
| `--t-h4` | `1.4375rem` / 1.15 / 700 | panel titles, band heading |
| `--t-lead` | `clamp(1.0625rem, 1.35vw, 1.3125rem)` / 1.5 / 400 | standfirst |
| `--t-body` | `1rem` / 1.55 / 400 | prose |
| `--t-ui` | `0.875rem` / 1.4 / 500 | inline links, controls |
| `--t-label` | `0.75rem` / 1 / 500 / `0.12–0.18em` uppercase, mono | group labels, pills |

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
| `--pill` | `999px` | buttons, tags, dots, the ref probes in the lease record |
| `--radius-xl` | `1.5rem` | captures, panels, accordion stack, art blocks (`--card-radius`) |
| `--radius-lg` | `1.125rem` | client tiles (`--tile-radius`) |
| `--radius-md` | `0.875rem` | review records, code wells (`--mock-radius`) |
| `--radius-sm` | `0.625rem` | interior chips, step numbers |
| `--radius-xs` | `0.375rem` | small controls |
| `--radius-2xs` | `0.25rem` | inline tags |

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

1. **Hero** — Originkit's `hero-62` composition, kept intact: an animated
   grid-chrome canvas behind a display headline that breaks over three lines,
   and one lime pill under it. The CLI ships a centred frame with its own nav
   bar and Michroma display type; the site keeps the composition and drops the
   rest — the site bar already owns navigation, the display type is the
   site's own sans at 760 weight, and the drifting grid is filtered to
   monochrome so the lime CTA is the only colour on the fold. The plate stays
   dark in both modes — its frame is a vendored black, so its ink is literal
   too, never a token that flips. Copy is the page's own: give agents a branch,
   keep the merge, set in caps the way the composition sets it.
2. **Capture stage** — full-bleed sky wash holding a browser-chrome frame with
   the Forge drawn in markup (`forge-mock.tsx`), not a screenshot; dots and
   arrows below; captions state that the data is seeded.
3. **Statement band** — off-white, statement / copy / outline pill, with a
   terminal receipt as the art. The receipt repeats the install output so the
   sentence stays checkable.
4. **Editorial pair + accordion** — H2 left, standfirst right, then four
   colour-stepped `<details>` rows (Lease → Change → Checks → Merge). Native
   `name` makes them exclusive without JavaScript. Each row opens on a
   **hanging ordinal**: a two-digit mono index holds its own column outside the
   text measure and every other line in the row — title, explanation, record —
   starts on one shared edge, so the stack reads as a numbered list rather than
   as four indents. The index column narrows below 46rem instead of eating a
   third of the line.
5. **Three-step numerals** — oversized figures joined by an accent hairline,
   the Promise statement under each, then the two real commands as full-width
   rows: command left, copy button inside the same pill on the right. The
   button never floats over its neighbour, and the row's `min-width: 0` keeps
   an unbroken command from pushing the pill past its column.
6. **Client band** — one full-bleed cobalt field (`--patina`): a centred
   statement in four lines, then the clients as monochrome marks on a
   2 / 3 / 6-column grid, vendor mark above an uppercase mono name, each
   linking to the tutorial that exists. It names only clients with a doc, and a
   mono line beneath says there is no customer relationship and no vendor
   endorsement. It is never arranged or worded as a partnership wall.
7. **Evidence rail** — horizontal scroll-snap; one pastel panel per step, each
   linking to the doc that specifies it.
8. **Bento** — the page's one near-black mid-page field, a hard-edged band
   between the pastel rail and the light evidence grid. Four cards of unequal
   size: a tall positioning card with the accent phrase and one CTA; a wide
   enforcement card listing refused refs with the reason each was refused; and
   two stacked cards for checks and for the audit trail. The reference fills the
   wide card with a testimonial; Refweir has no customer, so it carries what the
   server refuses instead. No carousel and no clock — the rail and the footer
   already own those. Unlike the footer this field is a surface, not a mode:
   the tokens stay literal rather than becoming a second theme.
9. **The loop** — right after the capture stage: the same forge at scale,
   playing one agent session on its own instead of waiting to be scrolled. A
   near-black field a step cooler than the bento's neutral charcoal, one
   headline whose last line is the only lime on the band, then a five-beat rail
   on the left and one product window on the right. The beats are the loop the
   product enforces: lease → push → checks bound to the head → a push refused
   by the pre-receive hook → merge. The window keeps its chrome still while the
   screen inside it crossfades, so it reads as one product advancing rather
   than five screenshots; all five screens stay mounted and grid-stacked, so
   the window never resizes mid-loop and no transcript clips at 360px. The
   reader can stop it, step through it by hand, or leave it to loop. Under
   `prefers-reduced-motion` it becomes a still walkthrough — every screen
   stacked and labelled, nothing on a timer — and the `<noscript>` block does
   the same without JavaScript. It is a surface, not a second theme: literals,
   like the bento and the footer, because it paints its own dark field in both
   modes.
10. **Evidence grid** — five artefacts in the repository, not testimonials.
11. **Team** — a deep-blue band (`--ink-blue`), the darker sibling of the
   cobalt client band, holding a
   statement top-left and a single portrait card on the right. The portrait is
   the owner's own avatar duotoned with `mix-blend-mode: luminosity`, so it
   takes the band's hue and keeps its own luminance. Name, role and bio sit
   below the frame, with links to the profile the facts came from. No invented
   illustration of a person, no "trusted by" wall.
12. **Questions** — six numbered rows as an exclusive `<details>` accordion: the
   open row inverts to ink with a cobalt index chip, and a sticky ink card
   carries the release number in large mono with one filled and one outline
   pill. Numbering is the point: a reader can see how much is being asked. The
   card is the only price-panel-shaped object on the page, and it carries a
   version rather than a price.
13. **Closing CTA** — sky wash, right-aligned, headline in `--ink-blue`.
14. **Footer** — near-black. A dominant left block (oversized `refweir` mark,
    one-line positioning, the ask-an-AI tiles) beside a site map of mono-labelled
    groups — three narrow columns on a desktop, two below it, one on a phone. A
    bottom bar carries the visitor's live local clock, `Back to top`, the
    version, and the copyright. The mark is set in solid `--plate-ink-1`, never
    gradient text — a clipped gradient on the largest type on the page is
    decoration standing in for emphasis, and it flattens to a single muddy tone
    in the print stylesheet. It is a real link to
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

## Product captures

The homepage does not ship screenshots. `site/components/marketing/forge-mock.tsx`
renders three views as ordinary HTML — tables, headings, diff rows — so they
reflow at 360px, keep their text selectable and stay readable by a screen reader.
Each caption says `Demo data, seeded locally`; every value is invented; nothing
calls the network. The diff tints are `color-mix` of `--success`/`--danger` and
the status tokens come from `web/src/styles/tokens.css`.

To change a view, edit the component and the `.rw-forge*` block in
`landing.css`. Do not replace it with an image: an image cannot reflow, cannot be
read aloud, and silently drifts from the product.

The window is metered against itself, not against the page. Its body is 12px and
its chrome 10px, which is the relationship a real application has between a
table cell and the label beside it; the page's 11px floor for functional text
does not apply inside it, and the exception is declared in the file. The mock is
drawn at life size — no transform scale — so those values are the ones a reader
sees. Both mocks and the demo loop carry an `impeccable-disable` comment naming
the rules they suppress and why, so a future scan reports the reason instead of
the finding.

The PNGs below predate this and are now used only by the docs and the Open Graph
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

## Demo records

`site/components/marketing/review-mocks.tsx` holds four client components. Each
answers one of the review questions by interaction rather than by illustration:

| Record | Question | Interaction |
|---|---|---|
| `LeaseMock` | what was this agent allowed to change? | select a ref → the record says whether the lease covers it; the TTL counts down |
| `DiffMock` | what actually changed? | an "Ignore whitespace" switch collapses the indentation-only lines and recomputes `+n −n` |
| `ChecksMock` | what passed on this commit? | arrow-key radio group; the stale row explains which commit it ran on |
| `MergeMock` | why is the merge allowed or blocked? | resolve each gate; the button enables only when all three pass |

Every value is invented and the surrounding copy says so. No record may carry a
real token, a real clone URL or a live host name, and none of them calls the
network. The marks in `brand-marks.tsx` come from the vendors' published glyphs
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
