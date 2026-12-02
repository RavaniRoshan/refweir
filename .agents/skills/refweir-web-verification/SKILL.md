---
name: refweir-web-verification
description: Verify the Refweir public site, docs, and embedded forge before shipping. Use when checking static hosting base paths, canonical URLs, sitemap and search, links, accessibility, both themes, or release gates for marketing and docs changes.
---

# Refweir web verification

There are three web surfaces and they are verified differently: the static
marketing/docs export (`site/`), the React forge UI (`web/`), and the Go binary
that embeds the built UI. Passing one does not imply the others.

## Trigger

Use before reporting any `site/` or `web/` change as done, and whenever a release
gate, base path, canonical URL, or link question comes up.

## Non-negotiables

- **Both base paths are first-class.** The site ships to GitHub Pages under
  `/refweir` and to a root host with `NEXT_PUBLIC_BASE_PATH=""`. Verify both.
- **`site/out/` is whatever you built last.** After a root build, `out/` is a
  root export; serving it under `/refweir` 404s every asset. Rebuild before you
  screenshot or report.
- **The sitemap must not double the docs segment.** The historical defect was 24
  of 25 URLs containing `/docs/docs/`. `site/scripts/check-links.mjs` asserts
  every `<loc>` is unique, has no doubled segment, and resolves to a built page.
- **Canonicals come from one origin constant.** `siteOrigin` in
  `site/lib/shared.ts` feeds the page metadata, `sitemap.ts`, `robots.ts`, and
  the docs route. Do not inline `https://refweir.dev` anywhere else.
- **Local link checks are not external link checks.** `scripts/check_links.py`
  runs a deterministic phase (local files, heading anchors) and an external
  phase (network reachability) that gates separately; `--archival` reports
  `docs/internal/` without gating. Do not merge them back into one pass.
- **Claims are machine-enforced.** `go test ./internal/claims/` scans
  `site/{content,app,components}` for retired phrases, and
  `site/scripts/audit-claims.mjs` checks required needles on the built docs
  index. A green build without them is not a green claim set.
- **Never report a screenshot as proof of behaviour.** A full-page capture
  freezes CSS `view()` timelines and makes revealed sections look blank. Scroll,
  then capture the viewport; assert computed styles for the rest.

## Procedure

1. **Type and build.** `cd site && npm run typecheck && npm run build`.
2. **Gate, default base path.** `npm run verify` — runs typecheck, build,
   `check-links`, and `claims-audit` together.
3. **Gate, root base path.** `NEXT_PUBLIC_BASE_PATH="" npm run verify`.
4. **Claims coherence.** `go test ./internal/claims/` from the repo root.
5. **Docs link sanity.** `python scripts/check_links.py --no-external` for the
   deterministic phase across root docs, `docs/**` minus `docs/internal`, and
   `site/content/docs/**/*.mdx`.
6. **Behaviour, not pixels.** Serve `site/out` over HTTP and drive a browser:
   h1 text, section count, tab keyboard navigation, theme background diff,
   reduced motion, JavaScript disabled, 360 px overflow, and a `Ctrl/Cmd+K`
   docs search query that must return results.
7. **Report what you measured.** Name the command, the count (pages, links,
   canonicals), and the base path. Say explicitly which checks you did not run.

## Repo-relative references

| Need | File |
|---|---|
| Site gate scripts | `site/package.json` |
| Link + sitemap + canonical checks | `site/scripts/check-links.mjs` |
| Claims needles on docs index | `site/scripts/audit-claims.mjs` |
| Origin and `asset()` helper | `site/lib/shared.ts` |
| Metadata, sitemap, robots | `site/app/layout.tsx`, `site/app/sitemap.ts`, `site/app/robots.ts` |
| Forge UI tests | `web/src/**/*.test.ts(x)` |
| Go claim coherence | `internal/claims/coherence_test.go` |
| Forge UI build output | `web` → `internal/webui/dist` (embedded) |

## Checks

| Check | Command / assertion |
|---|---|
| Typecheck | `cd site && npm run typecheck` |
| Default export | `cd site && npm run verify` |
| Root export | `cd site && NEXT_PUBLIC_BASE_PATH="" npm run verify` |
| Claims | `go test ./internal/claims/` |
| Deterministic links | `python scripts/check_links.py --no-external` |
| Heading anchors | included in the deterministic link phase |
| Sitemap | every `<loc>` unique, no `/docs/docs/`, resolves to a built page; `/` and `/changelog/` are both listed |
| Canonicals | homepage canonical is the site origin; docs canonicals carry `/docs/` |
| Docs search | `Ctrl/Cmd+K` → a term returns results; a network failure shows an error, not "no results" |
| Theme | with `colorScheme: 'dark'`, `document.documentElement.className === 'light'` and the body background is unchanged — the site is light-only |
| Reduced motion | named animations report `animationName: 'none'` and `opacity: 1` |
| No-JS | h1, lede, CTAs, all four step summaries, the first step's panel, both install commands and every rail card present in static HTML; `[data-reveal]` forced visible by the `<noscript>` block |
| Narrow view | at 360 px, `document.documentElement.scrollWidth <= window.innerWidth` |
| Keyboard | skip link first; every control reachable with a visible focus ring |

## Gotchas worth remembering

- A tiny static server must serve **extensionless** files: the docs search index
  is `out/api/search` with no suffix. A server that requires an extension
  returns 404 and makes search look broken when it is not.
- Legacy doc URLs are meta-refresh stubs (`out/how-to/.../index.html`, ~449
  bytes) that redirect to the **absolute** production origin. Linking to them
  breaks offline and loses the canonical — link to `/docs/...` instead.
- Next.js RSC prefetch requests a dotted path
  (`__next.docs.$oc$slug.__PAGE__.txt`) while the export writes
  (`__next.docs/$oc$slug/__PAGE__.txt`). The resulting 404s are console noise,
  not navigation failures; confirm the click still lands before fixing anything.
- `web/` uses npm as the sole lock authority (the pnpm lockfile was removed when
  the Storybook 11 line landed). Do not reintroduce a second lockfile.
