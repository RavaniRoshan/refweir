---
name: refweir-feature-sections
description: Turn a Refweir capability into a landing-page feature section with a concrete, honest visual example. Use when adding or rewriting a feature block on site/app/page.tsx, or when deciding how to illustrate leases, review/policy, MCP, or self-hosting.
---

# Refweir feature sections

A feature section is an argument, not a card. It says: here is a real artifact
from the product, here is what it proves, here is the doc that explains it.

## Trigger

Use when writing or editing a `.rw-feature` block in `site/app/page.tsx`, or
when a new capability needs to appear on the homepage. Not for docs prose — that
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
- **MCP gets its own section.** It is a differentiator and a different reader
  job than lease scoping.

## Procedure

1. Name the capability in one sentence, then name the artifact that proves it in
   plain words. If no artifact exists in the product, the section is not ready —
   either capture it or downgrade the claim.
2. Decide the tone of the example: at least one section on the page must show a
   refusal. Verify the refusal text against real code paths
   (`internal/security/hook.go` for the lease hook, `internal/engine/ruleset.go`
   for named merge blocks) rather than inventing an error string.
3. Author the artifact with semantic markup, not an image, when it needs to
   reflow at 360px. Use `data-tone` / `data-sign` attributes and style them in
   `site/app/landing.css` so colour lives in one place.
4. Write the copy in the order: what happens → why it is safe → what to read
   next. Three sentences maximum in the visual column.
5. Check the section in isolation at 360, 768 and 1440, in both themes, with
   reduced motion, and with JavaScript disabled.

## Repo-relative references

| Need | File |
|---|---|
| Feature blocks | `site/app/page.tsx` (`#features`) |
| Diff / checks / rule styles | `site/app/landing.css` (`.rw-diff`, `.rw-checks`, `.rw-rule`) |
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
- At 360px the artifact must not force horizontal scroll; verify
  `document.documentElement.scrollWidth <= innerWidth`.
- Links under each section resolve in both exports: `npm run verify` and
  `NEXT_PUBLIC_BASE_PATH="" npm run verify`.
