---
name: refweir-ui-motion
description: Add or review motion on the Refweir marketing site and forge UI with accessible CSS-first animation. Use when writing hover/press feedback, section reveals, panel transitions, the walkthrough marker, or any Motion (`motion/react`) usage.
---

# Refweir UI motion

Motion here is feedback, not decoration. A reader should feel the page respond
and never wait for it. Every animated element must have a still, readable state.

## Trigger

Use when adding a transition, keyframe, scroll-linked reveal, layout animation,
or a `motion/react` component. Applies to `site/` (marketing and docs) and
`web/src` (forge UI) with the same rules.

## Non-negotiables

- **CSS first.** Hover, focus, pressed, disclosure, and reveal belong in CSS.
  Add `motion/react` only when one element must coordinate with another's
  measured position. Nothing on the current homepage needs it: the reveal is an
  observer writing a data attribute, the rail is native scroll-snap, and the
  accordion is a native `<details>`.
- **Never gate content on animation.** Do not park text at `opacity: 0` and
  depend on a script, an intersection observer, or a scroll timeline to reveal
  it. `[data-reveal]` is the one sanctioned exception, and only because three
  guards make the same content visible without it: the `<noscript>` style block
  in the page, the `prefers-reduced-motion` block, and the `@media print` block
  in `landing.css`. Add a fourth reveal mechanism only with the same guards.
- **Focus is instant.** Never animate focus rings, never move focus to follow a
  visual transition, and never delay `:focus-visible`.
- **Do not animate a successful write.** A toast or a fade must not be the only
  signal that something saved. The pending/error state stays where the action
  happened.
- **Reduced motion is a hard stop.** Under `prefers-reduced-motion: reduce`,
  scroll timelines and entrances are switched off by name, not shortened.
  Scroll timelines ignore `animation-duration`, so `animation: none` on each
  named animation is the only reliable way to disable them.

## Timing

| Interaction | Duration | Notes |
|---|---|---|
| Colour / opacity on a control | 90–140 ms | `--ease-out`; focus appears immediately |
| Menu, tooltip, disclosure | 120–160 ms | opacity + ≤4 px travel |
| Inspector, panel, modal | 180–220 ms | opacity + ≤16 px travel; restore focus on close |
| Section reveal | 420–620 ms | opacity + 10–16 px rise, once |
| Hero entrance | 700–800 ms | five children, 60 ms apart, 14 px rise, runs once on load |
| Demo record state | 120–200 ms | switch knob, selection ring, strike-through, count change |
| Reading progress | scroll-linked | 2 px `scaleX`; no duration, so reduced motion removes it by name |
| Micro feedback (arrow nudge) | 120–180 ms | ≤3 px, cancelled under reduced motion |

Travel stays small. Anything that moves more than ~16 px reads as a transition
between pages, which this is not.

## Procedure

1. Decide whether the change informs the reader (feedback) or hides content
   (reveal). Feedback goes on the element's own `transition`. Reveal goes in a
   `@supports (animation-timeline: view())` block so unsupported browsers simply
   show the final state.
2. Add the class to a **named** animation list in `site/app/landing.css`. Every
   name used in the reveal block must also appear in both the
   `@media (prefers-reduced-motion: reduce)` block and the `@media print`
   block — otherwise it prints blank or animates for a reader who asked it not
   to.
3. Prefer `transform` and `opacity`. Do not animate `height`, `width`, `top`,
   or `filter` on large surfaces.
4. If you reach for `motion/react`, import from `motion/react`
   (`import { motion, useReducedMotion } from 'motion/react'`) and gate the
   decorative part on `useReducedMotion()`. Keep the element in the DOM and
   keep its text static.
5. Position an indicator with `transform`, never by animating layout. The rail's
   active dot grows with `width` on a 200ms transition because it starts at
   6px; anything larger moves with `translate`. The reading progress bar is a
   `scaleX` on `scroll(root)`, so it costs one compositor layer and no layout.
6. Re-check the whole page, not just the element you touched.

## Repo-relative references

| Need | File |
|---|---|
| Reveal + reduced-motion + print blocks | `site/app/landing.css` (bottom of file) |
| Reveal observer | `site/components/marketing/reveal.tsx` |
| Rail arrows, dots, scroll snapping | `site/components/marketing/rail.tsx` |
| Accordion `grid-template-rows` 0fr → 1fr | `.rw-step__reveal` in `site/app/landing.css` |
| Reading progress bar | `.rw-progress` in `site/app/landing.css` |
| Demo record transitions | `.rw-switch`, `.rw-check`, `.rw-merge*` in `site/app/landing.css` |
| Forge UI motion tokens | `web/src/styles/tokens.css` |
| Shared easing | `--ease-out`, `--ease-spring` in `site/app/global.css` |

## Checks

- Reduced motion: emulate `prefers-reduced-motion: reduce`, then assert
  `.rw-hero__title` reports `animationName === 'none'`,
  `.rw-progress` reports `display: none`, and `[data-reveal]` reports
  `opacity: '1'`.
- Hero entrance: on a normal load, assert the five `.rw-hero__inner` children
  end at `opacity: 1` and `transform: none` — the animation must not leave a
  child parked mid-fade.
- Demo records: click the whitespace switch, a check row and a merge gate, and
  assert the state is expressed in **text** (`aria-checked`, the count, the
  gate label), not only in a colour or a transform.
- Print: emulate `print`, assert the same elements are visible — a scroll
  timeline never advances on paper.
- Full-page screenshots do **not** prove reveals work: Playwright's `fullPage`
  resizes the viewport, which freezes `view()` timelines at progress 0 and makes
  sections look blank. Verify by scrolling the section into view and taking a
  viewport screenshot before concluding anything is broken.
- Keyboard: after any animated disclosure or tab change, focus stays on the
  control the reader used.
- No layout shift: capture `getBoundingClientRect().height` of the section
  before and after the transition completes.
