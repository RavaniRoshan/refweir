---
name: refweir-feature-sections
description: Turn a Refweir capability into a landing-page feature section with a concrete, honest visual example. Use when adding or rewriting a feature block on site/app/page.tsx, or when deciding how to illustrate leases, review/policy, MCP, or self-hosting.
---

# Refweir feature sections

A feature section is an argument, not a card. It says: here is a real artifact
from the product, here is what it proves, here is the doc that explains it.

## Trigger

Use when writing or editing a step in the `.rw-steps` accordion, a card in the
`.rw-panels` rail, or a tile in `.rw-clients` in `site/app/page.tsx`, or when a
new capability needs to appear on the homepage. Not for docs prose — that
belongs in `site/content/docs/`.

## Non-negotiables

- **One artifact per section.** A terminal transcript, a diff with a check list,
  an MCP config, or an architecture diagram. Not all four in one block.
- **The artifact shows the boundary, not the happy path only.** The lease
  terminal shows a rejected push (`remote: GH007: lease boundary rejects
  refs/heads/main`). The review section shows a **blocked** merge with the
  reason (`head moved 7a1e9b2 → 9f2c1ab after approval`). A passing state alone
  teaches nothing about control.
- **Example data is labeled.** If the artifact is authored HTML and not a
  screenshot, say so in the visible text or caption ("Example repository · not
  live data"). Never present fixture data as a live system (F03/F04/F09).
- **Status vocabulary is shared with the product.** Use pass / blocked /
  missing / stale with a text label, not colour alone. The same words must
  appear in the docs and the Forge UI.
- **Every section links to its doc.** Leases →
  `/docs/explanation/capability-leases/`; review and policy →
  `/docs/explanation/merge-engine/` and `/docs/how-to/rulesets/`; MCP →
  `/docs/how-to/mcp-setup/`; self-hosting → `/docs/architecture/`.
- **Vary the composition.** Alternating media/copy order is allowed, but do not
  ship four identical cards with swapped icons. If a capability needs less
  space than another, give it less space.
- **MCP is its own reader job.** It appears twice on purpose: as a rail panel
  and as client tiles that link straight to the tested tutorials. Do not fold it
  into the lease section.

## Procedure

1. Name the capability in one sentence, then name the artifact that proves it in
   plain words. If no artifact exists in the product, the section is not ready —
   either capture it or downgrade the claim.
2. Decide the tone of the example: at least one section on the page must show a
   refusal. Verify the refusal text against real code paths
   (`internal/security/hook.go` for the lease hook, `internal/engine/ruleset.go`
   for named merge blocks) rather than inventing an error string.
3. Author the artifact with semantic markup, not an image, when it needs to
   reflow at 360px. `Mock` components at the bottom of `site/app/page.tsx` are
   plain HTML on purpose; style them through `.rw-mock`, `.rw-kv`, `.rw-tag`,
   `.rw-diff`, `.rw-checks`, `.rw-merge` and `.rw-ttl` in `landing.css` so colour
   lives in one place.
   A rail card is ~23rem wide and an accordion panel is two columns once the
   viewport passes 62rem; keep every mock legible at both sizes.
4. Write the copy in the order: what happens → why it is safe → what to read
   next. Three sentences maximum in the visual column.
5. Check the section in isolation at 360, 768 and 1440, with reduced motion,
   and with JavaScript disabled. The site ships one theme, so there is no dark
   pass to run on the public pages.

## Repo-relative references

| Need | File |
|---|---|
| Accordion steps | `site/app/page.tsx` (`STEPS`) + `.rw-steps` in `landing.css` |
| Evidence rail | `site/app/page.tsx` (`PANELS`) + `.rw-panels` in `landing.css` |
| Client tiles | `site/app/page.tsx` (`CLIENTS`) + `.rw-clients` in `landing.css` |
| Vendor marks for the tiles | `site/components/marketing/brand-marks.tsx` |
| The four interactive records | `site/components/marketing/review-mocks.tsx` |
| Record styles | `.rw-ref`, `.rw-switch`, `.rw-check`, `.rw-merge*`, `.rw-ttl` in `landing.css` |
| Real PR capture | `site/public/product/forge-pr.png` |
| Lease enforcement wording | `internal/security/hook.go`, `internal/gittransport/server.go` |
| Merge policy vocabulary | `internal/engine/ruleset.go` |
| MCP endpoints and tools | `internal/mcp/`, `/docs/reference/mcp-tools/` |
| Claim ledger | `CLAIMS.md` |

## Checks

- Every visible capability sentence maps to a `CLAIMS.md` row; add a row if it
  is new, remove the sentence if it is not backed.
- Grep the section for retired phrases listed at the bottom of `CLAIMS.md`
  (`enterprise-ready`, `merge queue`, `:3000`, `production-ready terraform`,
  `todo`, `tbd`, `lorem`, stale counts). `go test ./internal/claims/` enforces
  this.
- The blocked example must name the blocker and the thing that clears it.
- Artifact text must be selectable (it is HTML), not baked into a PNG.
- A client tile carries the vendor's real mark above its name, drawn from
  `brand-marks.tsx` with `currentColor` (simple-icons CC0; LobeHub for Cline).
  A mark identifies a client a reader can connect — it is not a partnership
  badge, so never arrange the tiles as a logo wall or caption them "trusted by".
- An interactive record must answer its question from the keyboard alone, and
  its state must survive with JavaScript off: render the default selection, the
  default counts and the blocked merge on the server.
- At 360px the artifact must not force horizontal scroll; verify
  `document.documentElement.scrollWidth <= innerWidth`.
- Links under each section resolve in both exports: `npm run verify` and
  `NEXT_PUBLIC_BASE_PATH="" npm run verify`.
