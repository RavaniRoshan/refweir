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
  measured position (the walkthrough marker's `layoutId` is the reference case).
- **Never gate content on animation.** Do not park text at `opacity: 0` and
  depend on a script, an intersection observer, or a scroll timeline to reveal
  it. Reduced motion, print, and no-JS all bypass the animation.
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
5. For a tab/step indicator, `layoutId` is allowed; position the marker without
   animating the panel's height.
6. Re-check the whole page, not just the element you touched.

## Repo-relative references

| Need | File |
|---|---|
| Reveal + reduced-motion + print blocks | `site/app/landing.css` (bottom of file) |
| Walkthrough marker (`layoutId`) | `site/components/walkthrough.tsx` |
| Forge UI motion tokens | `web/src/styles/tokens.css` |
| Shared easing | `--ease-out`, `--ease-spring` in `site/app/global.css` |

## Checks

- Reduced motion: emulate `prefers-reduced-motion: reduce`, then assert
  `getComputedStyle(el).animationName === 'none'` for `.rw-rise`,
  `.rw-shot__frame`, `.rw-h1__line`, and that `opacity === '1'`.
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
