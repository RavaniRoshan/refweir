# Site Design — Manpage (`site/DESIGN.md`)

**Revision:** 2026-12-31 — rebuild of the marketing landing in a 100% monospaced manpage system.
**Supersedes:** Blueprint Sheet and the earlier Originkit / pastel-band system.

## 1. Principle

Refweir's marketing page reads like a manpage or a static-site README: one monospaced face, warm cream canvas, near-black ink, ASCII bracket markers, hairline rules, and one dark terminal mockup. No sans-serif, no display face, no italics, no gradients, no shadows, no photography, no decorative ornament.

**Rules**
- **One font, one canvas.** Every text role uses the monospace stack (`JetBrains Mono → IBM Plex Mono → ui-monospace → SFMono-Regular → Menlo → Monaco → Consolas → Liberation Mono → Courier New`), since Berkeley Mono is commercial and the documented substitutes approximate its metrics. **Dark is the default** across the site (`provider.tsx` `defaultTheme: 'dark'`, `enableSystem: false`; global light tokens moved behind `html.light` so a manual light toggle still works). `--mp-canvas` `#201d1d` is the only body background; `--mp-ink` `#fdfcfc` is the brand ink. The inverted hero TUI mockup becomes the single cream surface `#fdfcfc` with `#f1eeee` prompt row. No inner scrollbars: commands, tabs, and TUI prompt wrap with `overflow-wrap: anywhere` and scrollbar chrome is hidden on `.mp-page`.
- **ASCII is the iconography.** `[+]`, `[-]`, `[x]`, `[1]`..`[4]`, `+` / `−` FAQ toggles, and a 5-row block-pixel ASCII `REFWEIR` wordmark in the nav and dark TUI. No SVG icons on marketing surfaces.
- **Only two radii.** `0px` for all containers; `4px` for every interactive element and the install snippet. No drop shadows.
- **96px section rhythm** on desktop (64px tablet, 48px mobile), separated by 1px `rgba(15,0,0,0.12)` hairlines.
- **One dark surface.** `#201d1d` is reserved exclusively for the hero TUI mockup and the small `[v0.7.0]` badge / primary button fill; the TUI shows the real bootstrap command and keybinding hints in `#9a9898`.
- **Monochrome marketing chrome.** The Apple HIG semantic ramp from the reference system is not used on marketing CTAs; Refweir's status language lives in the product UI.

## 2. Structure

1. **Primary nav** — block-pixel ASCII `REFWEIR` wordmark, `Docs · Changelog · GitHub`, `Install` button; below 768px links collapse into a `[=]` `<details>` drawer while `Install` stays visible.
2. **Hero** — `[v0.7.0] early release` chip, 38px/700 display headline, 16px/400 body, copyable `install.sh` snippet, `Get started` + `Read docs →` buttons.
3. **Hero TUI mockup** — full-bleed dark rectangle with centered ASCII `REFWEIR` wordmark, `#302c2c` prompt row containing the real `refweird bootstrap ...` command, and `tab lease / ctrl-p commands / :8080 smart-http / :2222 ssh / /mcp json-rpc` hints.
4. **`[+] What is Refweir?`** — `[+]` list rows for one binary, leases, storage, policy, each with a doc link.
5. **`[x] The agent loop`** — `[1]`–`[4]` rows with real MCP JSON-RPC, clone, push, and merge lines.
6. **`[+] Install`** — `curl` / `bootstrap` / `source` tab strip with 2px ash active underline, real copyable commands, and port-override note.
7. **`[+] Works with`** — `[-]` rows linking to tested setup guides, with non-endorsement note.
8. **`[+] FAQ`** — native `<details>` rows with `+` / `−` ASCII toggles.
9. **`[-] Limits & sources`** — four honest limits plus source links.
10. **Footer** — 5-up hairline-separated link grid collapsing 5→2→1, plus copyright and utility row.

`/changelog/` uses the same manpage chrome with `[version]` headings and `[+]` group labels.

## 3. Files

| Path | Role |
| :--- | :--- |
| `site/app/home.css` | Manpage stylesheet for landing and changelog. |
| `site/app/page.tsx`, `site/app/changelog/page.tsx` | Landing and changelog markup. |
| `site/components/home/wordmark.tsx` | Block-pixel ASCII `REFWEIR` wordmark. |
| `site/components/home/site-nav.tsx`, `site-foot.tsx`, `install-tabs.tsx` | Shared chrome and tabbed install strip. |
| `site/components/copy-command.tsx` | Copyable snippet with explicit clipboard-failure path. |

## 4. Verification gates

- `cd site && npm run verify` at `/refweir` and with `NEXT_PUBLIC_BASE_PATH=""`.
- `go test ./internal/claims -v`.
- Playwright finish-gate: zero horizontal overflow at 320 / 768 / 1024 / 1440, zero console errors, ≥ 4.5:1 text contrast on effective backgrounds, skip link first Tab stop, accessible headings and landmarks, working copy and tab controls, zero images/canvas on the landing.
