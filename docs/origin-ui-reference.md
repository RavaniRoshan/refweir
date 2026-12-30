# Origin (Cursor) UI & User-Flow Reference

**Purpose:** Evidence-backed design and interaction reference for recreating the Origin code-hosting interface and agent review flow in Refweir.
**Compiled:** 2026-12-27 · **Scope:** Origin early beta (announced 2026-06-16, rolled out 2026-08-17; docs later republished under Grok Build / SpaceXSI).
**Method:** Primary Cursor changelogs and Origin documentation, official launch-video frames and changelog screenshots, community release thread, and an independent engineer's hands-on beta review.

> **Legal & positioning boundary:** This is a third-party UI research reference. Screenshots and video frames are linked to their original hosts and are **not** bundled in this repository. Do not reuse Origin/Cursor logos, marketing copy, or proprietary assets as Refweir branding, and do not claim wire compatibility with Origin (see `CLAIMS.md` claim #1 and #23). Origin is a proprietary hosted service; Refweir is Apache-2.0 and self-hosted.

## Implementation status in Refweir

The reference is implemented in the forge UI, not left as documentation only:

| Surface | Component | What shipped |
| :--- | :--- | :--- |
| Token grammar | `web/src/styles/origin.css` (imported in `src/index.css`) | Filled nav pills, hairline cards, dense table rows, status pills, callouts, glossary underline, sticky Ask chip, 120–180 ms transitions honoring `prefers-reduced-motion`; all colors use Refweir semantic tokens. |
| Persistent rail | `web/src/app/AppShell.tsx` | Origin-inspired top `New Agent` action, `Automations` / `Codebase` / `Dashboard` / `Reviews` / `Policies` pills, search icon, collapsed rail, theme toggle. Existing accessible `role="tab"` semantics retained. |
| Codebase home (shell mode) | `web/src/components/origin/CodebaseHome.tsx`, `SyncFromGitHubModal.tsx`, wired in `GlobalHomeView.tsx` | Codebase title + subtitle, Recently Viewed 3-column card grid, All Repos dense table with `Find repo...`, sort, pagination, `+ New`, `Sync from GitHub`, `Ask Refweir ⌘ I`, and authentic empty states (never mock data when live). |
| Repo header | `web/src/components/origin/RepoHeaderBar.tsx` | Breadcrumb, `Search code` with `T` shortcut, `Code` dropdown (`CLI` / `HTTPS` / `SSH`), `Code` / `Pull Requests` / `Settings` pill tabs, branch control. |
| PR review chrome & Code Tours | `web/src/components/origin/PRReviewLayout.tsx`, `CodeTour.tsx`, integrated in `PullRequestsView.tsx` | `Diff / Tour` toggle with `T`, `←/→` step navigation, ordered sections derived from real diff hunks, section checkboxes synced to viewed files, dotted-underline glossary, `+` Add to chat, `Ask Refweir ⌘ I`, helpfulness feedback on 4+ files. |
| Shortcuts | `web/src/components/views/KeyboardShortcutsModal.tsx` | `T` (go to file / Diff↔Tour), `←/→` (Tour steps), `⌘ I`, `⌘ B` documented. |

Tests: `web/src/components/origin/__tests__/OriginUI.test.tsx`, updated `GlobalHomeView.test.tsx`, `AppShell.test.tsx`, and `KeyboardShortcutsModal.test.tsx`.

---

## 1. Visual & documentary source inventory

Every claim below traces to one of these sources. Screenshot URLs are the originals so a designer can inspect them at full resolution.

| Ref | Source | What it shows |
| :--- | :--- | :--- |
| S1 | [Origin Code Hosting changelog](https://cursor.com/changelog/origin-code-hosting) | Launch narrative: Codebase tab, `+New`, CLI install screen, GitHub sync, PR review, Apps, Settings. Includes six Mux video chapter frames and two product screenshots. |
| S2 | [Codebase home — launch video frame](https://image.mux.com/nyet53wYAxz6cwoy3XA52GMM02nbmnDVIL9gxLlrlnO00/thumbnail.jpg?time=0) | `cursor.com/codebase`: codebase name, subtitle "Create and browse your Origin repositories.", Recently Viewed 3-column card grid, All Repos table, `Find repo...`, `+ New`, black `Sync from GitHub`, `Settings` top right, `Showing 1–7 of 7 / Prev 1/1 Next`. |
| S3 | [Codebase home — second frame](https://image.mux.com/ZfBbwlFeOEygTrSvx7Z5P2xaDc7nVDAb5f00zwDoHRYo/thumbnail.jpg?time=0) | Same view with 5 repos; confirms dynamic Recently Viewed ordering and table row density. |
| S4 | [Codebase home — community screenshot](https://us1.discourse-cdn.com/cursor1/original/3X/d/0/d03d6fb3a017de2fc4b54d36959d710cde7c6e78.jpeg) | Same view with left sidebar collapsed to a single toggle icon; Origin cube icon vs GitHub octocat icon per row; `Private` badge on some rows; `Last Updated ↓` sort column; `...` row overflow. |
| S5 | [PR Activity — launch video frame](https://image.mux.com/01kV6uQe602ZFmKiy9k3HrZYrbL7VEEI9jQ95llkYzRKg/thumbnail.jpg?time=0) | `review.cursor.com/github/pr/anysphere/excalidraw-demo/6`: `Open` mint pill, title + `#6`, author/avatar, `main ← cursor/random-color-picker-bfd`, tabs `Activity 4 / Commits 1 / Checks 11/11 / Files Changed 5`, right `...`, `Add Comment`, green `Merge`, `Updated 8m ago +89 -1`; "Ready to merge" green-outlined callout; agent-generated Summary + Test plan card with `View Agent`; right sidebar Reviewers, Checks (`11 Passing Checks`, `Rerun All Checks`), Assignees, Labels; `Bugbot autofix is ready` row with `Preview` / `Apply`; floating `1 suggestion` + `Ask Cursor` pill. |
| S6 | [PR Activity — second frame](https://image.mux.com/pXPC02zZSXlgtjckYmNsO6HdTteFSN6NY8NBf00wEXyso/thumbnail.jpg?time=0) | Tab selection moves from `Activity` to `Commits`; active tab gets a grey pill; confirms tab strip placement and right sidebar persistence. |
| S7 | [PR Activity — third frame](https://image.mux.com/bZTgDTCIiQ5kcK201GStxQ00hVKyxFbZegPi2RYznQTb00/thumbnail.jpg?time=0) | Same PR after later activity (`Updated 4m ago`); confirms live metadata updates without layout shift. |
| S8 | [Repo Settings / Rules and Protections](https://ptht05hbb1ssoooe.public.blob.vercel-storage.com/assets/changelog/origin-settings-tipE1aGfr5qnTYJlRVBbwYwqsxfCSC.png) | `owner / repo` breadcrumb, `>_ Code`, PR icon `Pull Requests`, gear `Settings` active pill; sub-tabs `General / Apps / Rules and Protections`; "Pull requests" card with blue checkboxes (`Allow merge commits`, `Allow squash merging`); "Branch Protection" description + black `New ruleset` button; `main [Active]` row with `Merge · Default branch · 1 approval` and `...` overflow; floating `Ask Cursor ⌘ I` pill bottom-center. |
| S9 | [Codebase Settings / Apps](https://ptht05hbb1ssoooe.public.blob.vercel-storage.com/assets/changelog/origin-apps-VXN2qUBlVUoZVFkdDCeojn1GkN4IIb.png) | `Codebase > Settings` breadcrumb, `Codebase Settings` heading, `Apps` pill, `Search apps`, `Internal` section with `+ New`, `Suggested` 3-column app cards (Buildkite, Depot, Vercel) with icon, name, 2-line description, `Install` + `View` pill buttons. |
| S10 | [App Marketplace](https://ptht05hbb1ssoooe.public.blob.vercel-storage.com/assets/changelog/origin-apps-QQ9ZPw6HtXmhbhtleevXGQ5xw1ncs1.png) | `Codebase Apps`, subtitle `davy`, `2 installed >` avatar stack top right, search + black `+ New`, category pills `Popular / Internal / CI / Code Review / Deployment / Security`, 3-column card grid, green verified check next to app name, `Install` / `✓ Installed` + `View`. |
| S11 | [Submit to Marketplace modal](https://ptht05hbb1ssoooe.public.blob.vercel-storage.com/assets/changelog/origin-submit-marketplace-XuhYvHQND62RTK4kNpUTDga6SIdPyu.png) | Centered white modal: heading, helper copy with underlined link, Demo video link, Tell us about your app textarea, slug rules (`1–64 lowercase letters, digits, or hyphens, no leading/trailing hyphen`), 2-column category checkboxes, comma-separated suggestions, Publisher Terms, `Cancel` / `Confirm`. |
| S12 | [Start from scratch picker](https://ptht05hbb1ssoooe.public.blob.vercel-storage.com/assets/changelog/start-from-scratch-QflXlxizUwAvBbal0Kst46I0mEZT93.png) | `Start from scratch ⌄` + `Cloud ⌄` dropdown over composer: `Search folders, repos...`, `Repos` group with `On This Mac >`, `Cloud >`, `+ Start from scratch ✓`, `Use Existing... >`, `New Folder >`. |
| S13 | [Launch video poster — sidebar](https://cdn.cursor-origin.dev/origin-demo-poster.jpg) | Enlarged left sidebar: `New Agent`, `Automations`, `Codebase` active pill, `Dashboard`; purple gradient strip at extreme left (brand accent in the launch video, not in product UI). |
| S14 | [Origin launch agent view frame](https://image.mux.com/77mdVzn4etNKg8d1jf5lxNv5jM9pskqlMx2UFl3bMxU/thumbnail.jpg?time=0) | Sidebar with cube logo + collapse/search icons; `New Chat` active pill, `Automations`, `Codebase [Preview]`, `Dashboard`, `Yesterday` chat list with blue status dots and `+99 -4` style diff counters, `Older`, user footer `AJ Valenty / Pro` + `...`. |
| D1 | [Origin docs — Browse & search](https://docs.grok.com/build/agents-window/origin/browse) · [markdown](https://docs.grok.com/build/agents-window/origin/browse.md) | Text rendering of two full UI figures: repository `Code` tab (branch control, green **Code** button, tree with `src/billing` open, `retry.ts` line-numbered viewer) and search overlay (`PaymentFailedError`, `Files 1 / Code 4`, matched lines highlighted). |
| D2 | [Origin docs — Code tours](https://docs.grok.com/build/agents-window/origin/code-tours) · [markdown](https://docs.grok.com/build/agents-window/origin/code-tours.md) | Full UI figure of a Code Tour: numbered steps `1 Overview / 2 The retry path / 3 Tests`, explanatory prose + risk callout above `src/hooks/deliver.ts` diff (`−` removed loop, `+` queued retries). |
| D3 | [Origin docs — Pull requests](https://docs.grok.com/build/agents-window/origin/pull-requests) | PR tabs `Activity`, `Commits`, `Checks`, `Changes` plus `Diff / Tour` control and `T` shortcut; reviewers, line comments, merge gating, conflict surfacing. |
| D4 | [Origin docs — Settings](https://docs.grok.com/build/agents-window/origin/settings) · [markdown](https://docs.grok.com/build/agents-window/origin/settings.md) | Team vs personal settings tabs; Access UI figure (`Internal` + PlatformTeam Admin, Engineering Team Write, Design Team Read, Everyone at Acme Codebase Read); Danger Zone transfer with Preview + two confirmation checkboxes; Detach from GitHub. |
| D5 | [Origin docs — Sync from GitHub](https://docs.grok.com/build/agents-window/origin/mirror-github) | Modal figure: `Sync from GitHub`, "Origin keeps a mirror; GitHub stays the source.", `Organization acme`, `Repository` list (`acme/billing`, `acme/checkout`, `acme/docs-site`, `acme/mobile`), `Cancel / Sync`. |
| D6 | [Origin docs — Create repo](https://docs.grok.com/build/agents-window/origin/create-repository), [CLI](https://docs.grok.com/build/agents-window/origin/cli), [Git](https://docs.grok.com/build/agents-window/origin/git), [Apps](https://docs.grok.com/build/agents-window/origin/apps), [Agents](https://docs.grok.com/build/agents-window/origin/agents) | `New Repo` dialog (name + Internal/Private visibility), green **Code** dropdown with `Origin CLI / HTTPS / SSH` tabs, app categories, Bugbot/Automations/cloud agents. |
| D7 | [Origin release notes](https://grok.com/product/build/changelog#origin) · [Origin docs index](https://docs.grok.com/build/agents-window/origin) | Weekly UI changes: secret scanning on push, rename in Settings → Advanced, SSH keys / cert CAs / IP allowlist, Hidden from clones, draft PRs, merge rulesets with `No branches`, Agentic Owners policy names, live conflict check/restack refresh, review inbox. |
| U1 | [Appwrite engineer's beta review](https://appwrite.io/blog/post/cursor-origin-review-an-engineers-perspective) | Hands-on UX critique: default PR filter to own PRs, missing PR counts/labels, no public repos, limited in-UI repo management, rough edges in modals/account switching. |
| U2 | [Cursor forum — Origin Code Hosting](https://forum.cursor.com/t/origin-code-hosting/168670) | 22-page release discussion: privacy-mode questions, agent panel on synced repos, CLI/SSH auth friction, synced repo visibility inheritance, Windows/WSL setup snags, submodules placeholder, semantic pre-merge judgment (Bugbot). |
| U3 | [Origin App Marketplace changelog](https://cursor.com/changelog/origin-app-marketplace), [Start from scratch changelog](https://cursor.com/changelog/start-from-scratch) | Marketplace submission flow and "Start from scratch → Create repo → Vercel publish" agent flow. |

---

## 2. Macro architecture & information architecture

### 2.1 Persistent shell

Origin's web app is a **single left-rail shell** shared by chat, codebase, automations, and dashboard (S9, S13, S14):

```
┌───────────────────────┬──────────────────────────────────────────────────────────┐
│ ◧ cube   [▤] [⌕]      │  Codebase > Settings                                     │
│                       │                                                          │
│ ✈ New Chat            │  [main content]                                          │
│ ▦ Automations         │                                                          │
│ ◈ Codebase  [Preview] │                                                          │
│ ⌂ Dashboard           │                                                          │
│                       │                                                          │
│ Yesterday         [≡] │                                                          │
│ • Random color… +99 -4│                                                          │
│ • Test picker    +79  │                                                          │
│ Older                 │                                                          │
│                       │                          [ Ask Cursor  ⌘ I ]             │
│ 👤 AJ Valenty    ...  │                                                          │
│    Pro                │                                                          │
└───────────────────────┴──────────────────────────────────────────────────────────┘
```

- Sidebar width ≈ 240–260 px; collapsed state hides everything except a single panel-toggle icon (S4).
- Cube mark at top left; right-aligned sidebar icons: collapse panel, search.
- Primary nav rows are full-width rounded pills (`~6–8px` radius); active row uses `#EAEAEA`-ish fill and near-black text.
- Chat history groups: relative date headers (`Yesterday`, `Last 7 days`, `Older`), blue dot per session, right-aligned `+added -removed` diff counters, filter icon on group header.
- Footer: avatar + user name + plan (`Pro`) + `...` overflow; in the desktop/IDE variant a gear icon replaces `...` (S12).
- `Ask Cursor ⌘ I` floating pill appears centered near the bottom of main content on repo/PR/settings pages (S8, S5) — a persistent contextual agent entry point.

### 2.2 Codebase home (`cursor.com/codebase`)

```
┌────────────────────────────────────────────────────────────────────────────────┐
│ ajvalenty-test                                                 ⚙ Settings      │
│ Create and browse your Origin repositories.                                    │
│                                                                                │
│ Recently Viewed                                                                │
│ ┌──────────────┐ ┌──────────────┐ ┌──────────────┐                             │
│ │ ◈ my-new-repo│ │ ◈ playground │ │ ◈ test-repo  │  (2 rows × 3 cols)          │
│ └──────────────┘ └──────────────┘ └──────────────┘                             │
│                                                                                │
│ All Repos          [⌕ Find repo...]  [+ New]  [ Sync from GitHub ]             │
│ ┌────────────────────────────────────────────────────────────────────────────┐ │
│ │ Name                                    Last Updated ↓                 ... │ │
│ │ ◈ excalidraw-test  [Private]             2 days ago                    ... │ │
│ │ ◉ test-repo                              2 days ago                    ... │ │
│ │ ...                                      —                             ... │ │
│ └────────────────────────────────────────────────────────────────────────────┘ │
│ Showing 1–7 of 7                                     Prev   1 / 1   Next       │
└────────────────────────────────────────────────────────────────────────────────┘
```

- Cube icon = Origin-hosted repo; GitHub octocat = mirrored repo (S2, S4, D1).
- `Private` pill only on private repos; default list shows public/private badges where relevant.
- `Find repo...` is inline incremental filter; `Last Updated ↓` is sortable; pagination footer is compact.
- `+ New` (white outlined) and `Sync from GitHub` (near-black filled) sit together as the two creation primitives (D6, D5).
- Empty/unclaimed codebase state: **Get Started** flow to claim a codebase name (`cursor.com/codebase/{owner}`), which becomes the URL namespace for all repos (D1/index).

### 2.3 Repository shell (`Code` / `Pull Requests` / `Settings`)

```
Origin / acme / checkout        [⌕ Search code   T]                    [ Code ▾ ]
  >_ Code    ⤹ Pull Requests    ⚙ Settings
─────────────────────────────────────────────────────────────────────────────────
[ main ▾ ] [ All authors ▾ ]                                  [history / commits]
─────────────────────────────────────────────────────────────────────────────────
.github  src  app  billing/  errors.ts  queue.ts  retry.ts  lib  test  package.json
─────────────────────────────────────────────────────────────────────────────────
src/billing/retry.ts  15 lines
 1  import { queue } from './queue';
 2  import { PaymentFailedError } from './errors';
 ...
```

- Top breadcrumb `Origin / {owner} / {repo}` on one line; repo tabs sit directly below (S8, D1).
- Green **Code** button (D1, D6) opens a dropdown with three tabs: **Origin CLI**, **HTTPS**, **SSH**, each showing a copyable clone command:
  - `https://origin.cursor.com/{owner}/{repo}.git`
  - `git@origin.cursor.com:{owner}/{repo}.git`
  - `curl -fsSL https://downloads.cursor.com/origin/install.sh | sh` + `origin auth login`
- `T` opens **Go to file**; the header search field covers both file and code search (`Files 1 · Code 4` counts with matched-line previews, D1).
- Branch control + `All authors` filter (including email entry) above file tree / history; author filter intentionally absent on single-file or folder history (D1).
- File viewer shows line numbers, path breadcrumb, and line count in the header.

### 2.4 Pull request page

```
( Open )  Move webhook retries onto a queue #212            ...  [Add Comment] [Merge]
  👤 AJ Valenty · anySphere/excalidraw-demo · main ← cursor/random-color-picker-bfd
  [ Activity 4 ] [ Commits 1 ] [ Checks 11/11 ] [ Files Changed 5 ]   Updated 8m ago +89 -1
───────────────────────────────────────────────┬──────────────────────────────────────
✓ Ready to merge                               │ Reviewers                  ✎
  All CI and approval requirements have been met│  👤 cursor      💬
                                               │  👤 Benson Liu  •
👤 AJ Valenty opened this PR · 1d ago (edited)  │  🤖 Bugbot      💬  Found 2 issues
┌─────────────────────────────────────────────┐│
│ Summary                                     ││ Checks                 Rerun All Checks
│ • ...                                       ││ ✓ 11 Passing Checks
│ Test plan                                   ││
│ ☑ Unit tests: yarn test ... (3/3 passed)    ││ Assignees  No one; assign yourself ✎
│ ☑ Typecheck ...                             ││ Labels     None set               ✎
│ ☑ Manual UI ...                             ││
│ [ ✈ View Agent ]                            ││
└─────────────────────────────────────────────┘│
🤖 Bugbot autofix is ready          [Preview][Apply]        [ 1 suggestion ][Ask Cursor ⌘I]
```

- Two-column split: main timeline/diff ~68–72%, right sidebar ~260–300 px; 1px vertical divider (S5–S7).
- Status pill (`Open`, `Draft`, `Merged`, `Closed`) uses a soft mint/grey tint with a small branch glyph.
- Four fixed tabs: **Activity**, **Commits**, **Checks**, **Changes** (D3). In the screenshot/older copy the fourth tab is labelled **Files Changed 5**; docs refer to **Changes** with a **Diff / Tour** control inside it (S5, D3).
- Header right actions: `...` overflow, outlined `Add Comment`, solid green `Merge`. Merge button enabled only when reviews and CI are satisfied; conflicts surfaced before merge.
- Right sidebar sections in order: **Reviewers** (with comment-bubble indicators, pending-dot, agent/bot rows), **Checks** (`11 Passing Checks` + `Rerun All Checks`), **Assignees** (`No one; assign yourself`), **Labels** (`None set`), each with pencil edit icons.
- Timeline includes agent-authored **Summary** + **Test plan** card with `☑` check items and `View Agent` link, commit events, `marked this PR as ready for review`, Bugbot autofix row with `Preview` / `Apply`.
- Floating bottom action bar with `1 suggestion` and `Ask Cursor ⌘ I` appears contextually (S5).

### 2.5 Code Tours (`Changes → Tour`)

```
Origin / acme / checkout                        [ Diff | Tour ]  [Updating…]
  Code   Pull Requests   Settings
  Move webhook retries onto a queue #212
  [ Conversation ] [ Changes ]
  1 Overview   2 The retry path   3 Tests        ← section stepper (top-left)
  ─────────────────────────────────────────────────────────────────────────
  ☐  The retry path                         [link icon]  [+]
     Deliveries no longer retry in a loop inside the request. Each one goes
     onto the webhooks queue, which retries it five times with exponential
     backoff.
     ⚠ A delivery that times out is retried while the first attempt may still
       finish, so a hook can arrive twice.
     src/hooks/deliver.ts
       6 export async function deliver(hook: Hook) {
       − for (let i = 0; i < MAX_TRIES; i++) {
       −   const res = await post(hook);
       7 + await queue.add('webhooks', hook, {
       8 +   attempts: 5,
       9 +   backoff: { type: 'exponential' },
       10+ });
       11 }
```

- Tours are AI-generated **ordered review narratives** attached to every PR on Origin, grouped by related changes with explanation and risk callouts adjacent to the relevant diff hunk (D2).
- Section stepper `1 Overview / 2 The retry path / 3 Tests` at top left: click to open section list and jump; link icon copies deep link; checkbox marks section files viewed and **syncs progress with Diff view**.
- `Diff / Tour` segmented control (or press `T` toggles back and forth). `Updating…` appears when new commits trigger a background rewrite.
- Domain terms have a **dotted underline**; hover or keyboard focus reveals a short definition tooltip (D2).
- `+` next to a heading adds that section to the **Ask Cursor** composer at the bottom; selecting text and pressing `Cmd/Ctrl+I` → **Add to chat**.
- `Generate custom tour` menu: Start with highlights, choose files, set depth, custom instructions. Version picker above files supports commit/range/version and **Changes since your last review**.
- Test, deleted, generated, and binary files start **collapsed** to prioritize production code.
- After final section (PRs with >3 files): **What next?** card (Changes since last review, Files you own, Detailed version, Something else…, Add media to this tour) and **Is this tour helpful?** thumbs up/down + optional comment.

### 2.6 Settings, access, and app surfaces

- **Repo Settings tabs:** team-owned = `General`, `Access`, `Apps`, `Rules and Protections`, `Advanced`; personal = `General`, `Collaborators`, `Apps`, `Rules and Protections`, `Advanced` (D4).
- **Rules and Protections** (S8): Pull requests checkboxes (`Allow merge commits`, `Allow squash merging`), Branch Protection with description "Rulesets decide how branches in this repository can change. Active rulesets block merges and pushes that don't meet their requirements.", black `New ruleset`, table row `main [Active] — Merge · Default branch · 1 approval`.
- **Access** (D4): `Internal` / `Private` visibility described in a card, then team rows with avatar + role pills (Admin, Write, Read, Codebase Read).
- **Custom access policies** (D7): built-in policies listed first, custom ones with `Custom` badge; `New` button for codebase admins; picker appends `(Custom)`.
- **Codebase Settings → Apps** (S9) and **Marketplace** (S10): search + category pills + 3-column cards (`Install` pill outline, `View`, `✓ Installed`, green verified badge, `N installed >` avatar stack).
- **Marketplace submission** (S11): centered modal with demo video URL, description textarea, slug constraints, 2-column category checkboxes, comma-separated suggestions, Publisher Terms, `Cancel / Confirm`.
- **Danger Zone:** Transfer to another team = Destination + optional New name → **Preview** lists removed access → two confirmation checkboxes → **Transfer**. Detach from GitHub permanently converts a mirror to standalone (D4, D5).

---

## 3. Design language (observed tokens)

| Dimension | Observation | Refweir implementation guidance |
| :--- | :--- | :--- |
| Surface | Warm off-white canvas (`#FAFAFA`–`#F7F7F7`), sidebar slightly tinted (`#F3F3F4`–`#F5F5F5`), pure white cards/modals | Map to existing `bg-canvas`, `bg-slab`, `bg-secondary` in `web/src/styles/tokens.css`; keep 1px hairline borders. |
| Borders & radius | 1px `#E5E5E7` hairlines; cards and pills 6–10px radius; no drop shadows on flat surfaces; browser window has rounding only as OS chrome | Preserve Forge Design System: 6px controls, 8px slabs, flat surfaces, no decorative shadows (`AGENTS.md`). |
| Primary ink | Near-black `#111114`, secondary `#616168`, muted `#8B8B92` | Use `text-text-1/2/3` semantic tokens. |
| Accents | Green for merge / success / installed (`#147D52`-ish, soft mint tints for `Open`/`Ready to merge`), blue checkbox check, black for primary CTAs (`+ New`, `Sync from GitHub`, `New ruleset`), purple gradient only in launch-video brand framing | Refweir's single cobalt accent stays; use semantic success/danger tints for merge states and rule verdicts, not Origin's green as a brand color. |
| Typography | Clean geometric sans (Inter/SF-like), tight headings ~20–24px on page titles, 13–14px body, 12px metadata; monospace for code with 1px line-number gutter | Match `typography.css` ramp; keep code viewer tabular-nums and line-height 20–22px. |
| Density | Repo row ~44–48px; Recently Viewed card ~56px; PR tabs ~32px pill; right sidebar sections separated by 1px rules | Keep compact enterprise density; do not pad to GitHub's looser row heights. |
| Iconography | Isometric cube = Origin-hosted repo; GitHub octocat = mirrored repo; paper-plane = New Chat; robot = Automations; home = Dashboard; terminal `>_` = Code; PR glyph = Pull Requests; gear = Settings | Use Refweir's own glyph for hosted repos; show source-provider marks only as attribution for mirrors (per `CLAIMS.md` #26). |
| Status pills | Soft mint `Open`, `Ready to merge`, `Active`, `✓ Installed`; grey `Private` and `Preview`; `+89 -1` diff counters in muted mono | Reuse semantic status tokens; keep counts monospaced and right-aligned. |
| Responsive | Desktop-first two-column PR code; collapsible left rail; cards reflow 3→2→1 columns | Validate 360 / 768 / 1440 px with no horizontal overflow (existing Playwright gate). |

---

## 4. Micro-interactions & transitions

Durations are not published by Cursor; the target values below are Refweir implementation targets chosen to match the observed calm, immediate feel. All motion must honor `prefers-reduced-motion`.

| Trigger | Visual response / state transition | Target timing |
| :--- | :--- | :--- |
| `T` on repo Code tab | Opens **Go to file** / search overlay; `Files N · Code M` counts and matched lines update as you type; selecting result navigates and highlights the line | 120 ms fade, immediate filter |
| `T` on PR Changes tab | Toggles **Diff ↔ Tour** in place without leaving the tab; pressing again returns to Diff; preserves scroll/section context | 150 ms crossfade |
| New commits pushed during tour | `Updating…` chip next to Diff/Tour; current tour remains readable; on latest version new tour swaps in when ready; on older version shows `See latest` | Background, no layout shift |
| Section checkbox in Tour | Marks section files viewed; Diff view reflects the same viewed progress immediately | Instant optimistic toggle |
| Jump to section | Click stepper `1 Overview / 2 The retry path / 3 Tests` → section list → scroll to section anchor and update active step | 200 ms smooth scroll |
| Dotted-underline term | Hover or keyboard focus reveals short definition tooltip | 100 ms, keyboard reachable |
| `+` next to tour heading | Adds section to bottom **Ask Cursor** box with a reference chip | 120 ms |
| Select text → `Cmd/Ctrl+I` | **Add to chat** action; opens composer with quoted passage | 120 ms |
| Version picker above files | Pick version, commit, range, or `Changes since your last review`; both Diff and Tour follow selection | Immediate with skeleton |
| File tree expand | Click folder (`src/billing`) to expand in left pane and show file in right pane; line numbers and header `15 lines` | 120 ms |
| Green **Code** button | Dropdown with `Origin CLI / HTTPS / SSH` tabs; copy icon changes to check | 120 ms |
| `+ New` on codebase home | Opens **New Repo** dialog: Repo Name + (team only) Internal/Private visibility → `Create Repo` → new repo page with CLI install + clone/push commands | 150 ms modal enter |
| `Sync from GitHub` | Modal: "Origin keeps a mirror; GitHub stays the source." → Organization select → Repository list → `Cancel / Sync` → real-time mirror | 150 ms modal |
| Sidebar collapse | Left rail collapses to icon-only toggle; main pane expands fluidly | 180 ms width transition |
| Chat/PR hover | Hover a link to an agent or PR → details popover (D7) | 120 ms |
| PR tab switch | Active tab grey pill; content swaps; right sidebar persists | 120 ms |
| Review inbox return | Returning from a PR shows review inbox immediately; search picks up stacked PR changes within seconds (D7) | Instant + live search |
| Conflict check / restack pending | Refreshes on PR page without reload | Live poll / SSE |
| Merge gating | `Merge` enabled only when required approvals + checks pass; `Request Changes` from write-access user blocks until approval or dismissal; conflicts surfaced before merge | Instant on state change |
| Danger Zone transfer | Destination → Preview (lists removed access) → two checkboxes → `Transfer` enabled; old links/clones redirect | Progressive disclosure |
| Ask Cursor pill | Floating bottom-center pill with `⌘ I` hint; click or shortcut opens contextual chat scoped to current repo/PR/section | 150 ms rise |
| Feedback | `Is this tour helpful?` thumbs up/down + optional comment after tour loads | Non-blocking, appears after load |

---

## 5. End-to-end user flows

### Flow A — First-run claim → hosted repo → push
1. Open `cursor.com/codebase`; if codebase unclaimed, select **Get Started**, claim `{owner}` (becomes `cursor.com/codebase/{owner}`).
2. Click **+ New** → **New Repo** dialog → enter Repo Name; for team codebase choose **Internal** or **Private** (personal repos are always Private, no chooser).
3. Click **Create Repo** → repo page shows CLI install + clone/push commands, or open repo and copy clone URL from green **Code** dropdown (`Origin CLI`, `HTTPS`, `SSH`).
4. `curl -fsSL https://downloads.cursor.com/origin/install.sh | sh`, `origin auth login` (installs git credential helper), `git clone https://origin.cursor.com/{owner}/{repo}.git`, commit, `git push -u origin main`.
5. Repo appears in **Recently Viewed** and **All Repos** with cube icon; browse tree, `T` search, branch control, commit history + `All authors` filter.

### Flow B — GitHub mirror (source of truth stays GitHub)
1. Connect the Cursor GitHub App to the owning org/account; require GitHub admin.
2. `cursor.com/codebase` → **Sync from GitHub** → choose org + repo → **Sync**.
3. Synced copy appears with GitHub icon; git history, branches, tags sync in real time; Issues, Actions workflows/secrets do **not** sync.
4. Pushes to the Origin HTTPS remote pass through to GitHub; Origin mirrors the result. PRs sync bidirectionally (comments/reactions within seconds).
5. `Settings → General → Sync Status` displays Origin as mirror, GitHub as source.
6. GitHub outage fallback: `origin/` forge-local branches + `origin push local`; `/local` is the supported write path while GitHub is unavailable.
7. Migration exit: `Settings → Advanced → Danger Zone → Detach from GitHub` — stops sync and makes Origin the source of truth.

### Flow C — Agent-authored PR → Code Tour review → merge
1. Cloud agent or local agent clones Origin repo, branches, commits, pushes; opens PR (agents on Origin-hosted repos open Origin PRs; on mirrored repos they open GitHub PRs).
2. PR opens with `Open` pill, agent-generated **Summary + Test plan** (`View Agent`), checks running, Bugbot review (`Grok Build / Bugbot` check), **Ready to merge** banner when gates pass.
3. Reviewer opens **Changes** → presses `T` → **Tour** walks ordered sections with explanations, risk callouts, dotted glossary terms, collapsed test files.
4. Reviewer checks off sections, uses `+` / `Cmd+I` to ask agent about a section, switches to **Diff** for line comments and review approval / `Request Changes`.
5. Checks (`11 Passing Checks`) and Reviewers sidebar confirm gates; optional Bugbot autofix `Preview` / `Apply`.
6. Green **Merge** enabled → merge method (merge commit / squash / rebase, depending on repo settings) → PR status updates and review inbox returns immediately.

### Flow D — Start from scratch → agent builds → scaffold repo → publish
1. Agents Window repo picker → **Start from scratch** (`Cloud` selected) → prompt agent; no connected GitHub required.
2. Agent builds in background cloud environment; browser port-forward gives live preview / design mode.
3. **Create repo** button → custom or suggested name + Private/Internal visibility → fully scaffolded Origin repo appears under **Codebase** tab.
4. Connect Vercel and **Publish** for a live URL (per-PR preview deployments on Origin-hosted repos).

### Flow E — App install & Marketplace publishing
1. Repo **Settings → Apps → Manage Apps** or `Codebase Settings → Apps` → search / category pills (`Popular`, `Internal`, `CI`, `Code Review`, `Deployment`, `Security`) → `Install` / `View`; installed apps show `✓ Installed`.
2. Vercel → preview deployment per PR; Depot / Buildkite / CircleCI → CI checks; CodeRabbit / Greptile → code review; Semgrep / Socket → security; Sentry / Linear → monitoring / project management.
3. Private app: create in namespace settings, build against Origin API (app JWT + installation access tokens + webhooks), then **Submit to Marketplace** modal with demo video, description, slug, category, terms.

### Flow F — Permissions, rules, and danger-zone admin
1. Team codebase settings → **Access** → built-in policies (Read, Write, Admin) plus custom policies (`Custom` badge) with repo or codebase scope.
2. Repo **Settings → Rules and Protections** → enable merge methods, **New ruleset** targeting branches (`main [Active]`), required approvals, merge rulesets with no branch patterns (`No branches`, `Not applied`), Agentic Owners policies with names shown on PR page.
3. **Settings → Advanced** → rename repository (redirects old links/clones), hide ref patterns from normal clones (**Hidden from clones**, fetchable by name), manage SSH keys / SSH certificate authorities / IP allowlist in My settings / Security, transfer to another team with Preview + two checkboxes, or detach from GitHub.

---

## 6. Battle-tested UX findings & recommendations

These are real friction points reported by beta users and independent reviewers — the places where a clone should be **better** than Origin rather than merely equivalent.

| Severity | Observed Origin issue (source) | Refweir recommendation |
| :--- | :--- | :--- |
| High | PR list defaults to **my own PRs**, so agent-created or teammate PRs are hidden unless the filter is changed (U1). | Default to **All open PRs** with a prominent `Author: Anyone / Me / Agents` filter, plus an `Agent-authored` badge and count. |
| High | PR list lacks open PR counts and labels at a glance (U1). | Show open/closed counts in the PR tab and inline labels, author, checks summary, and `+/-` in every row. |
| High | Independent semantic judgment before merge is a community concern; Bugbot is the answer but findings are tied to vendor UI (U2 #7, #13). | Make Refweir's automation review check explicit, revision-bound, and exportable to the durable audit log (`internal/audit`), with verdict and evidence accessible outside the UI. |
| Medium | Synced GitHub private repos inherit visibility from only the syncing user; teammates see an empty codebase asking to pick repos (U2 #21, #29). | Make sync/import visibility and team sharing explicit in the sync wizard, with a post-sync "share with team" step and clear permission errors. |
| Medium | Agent panel fails on synced repos while working on Origin-hosted repos (U2 #9). | Ensure `/mcp`, agent console, and PR tools work uniformly across all repos with clear capability messaging instead of silent failure. |
| Medium | CLI is required as an auth wrapper; users asked for SSH key pairs without a ~100 MB Bun binary (U2 #10). | Refweir already ships pure-Go binaries and embedded SSH (`:2222`); document `ssh://` as a first-class path alongside HTTPS/PAT and capability leases. |
| Medium | Basic repo management (README, branch create/delete, file edit) requires CLI/agent/git rather than UI (U1). | Provide in-UI file create/edit, branch create/delete, and README initialization with the same lease/ruleset enforcement as Git pushes. |
| Medium | Modals stay open on previous pages during account/repo switching; rate limits and account switching are rough (U1). | Close modal state on navigation/account change; give explicit 429 guidance and retry timing. |
| Low | No public repos, Issues, Discussions, Insights, Releases, Packages, or native CI/CD in early beta (U1). | Refweir already has issues/releases/rulesets/webhooks; position honestly as self-hosted with native CI via external runners, not a full GitHub clone. |
| Low | Submodules render as a placeholder in PR diffs and cannot be opened in web browser (U2 #37). | Show submodule path + before/after commit SHAs with links to the submodule repo. |
| Low | Windows/WSL setup snags (Docker `docker-desktop` distro not usable, `/mnt/c` ownership/mode bits) (U2 #30). | Document native Windows and WSL paths explicitly and detect invalid WSL distros in `refweir doctor`. |

---

## 7. Mapping to Refweir implementation

| Origin surface | Refweir file(s) | Gap / next step |
| :--- | :--- | :--- |
| Persistent left rail + chat history | `web/src/components/views/Header.tsx`, `GlobalHomeView.tsx`, `AgentConsoleView.tsx` | Adopt consistent active-pill nav, collapsible sidebar state, and diff counters on agent sessions. |
| Codebase home (Recently Viewed + All Repos) | `GlobalHomeView.tsx`, `RepoOverview.tsx` | Add `Find repo...` inline filter, `Last Updated ↓` sort, 3-column Recently Viewed cards, provider icon distinction, pagination footer. |
| Repo `Code` tab, green Code dropdown, `T` search | `RepoOverview.tsx`, `InlineDiffViewer.tsx`, keyboard modal | Add `T` shortcut for Go to file, CLI/HTTPS/SSH clone tabs, branch + `All authors` filters on history. |
| PR header, 4 tabs, right sidebar, Merge gating | `PullRequestsView.tsx`, `RulesetsView.tsx` | Add `Ready to merge` callout, reviewer/checks/assignees/labels sidebar, `+89 -1` header counts, agent Summary/Test plan card, conflict banner. |
| Code Tours (`Diff / Tour`, `T`, section stepper) | `PullRequestsView.tsx`, `InlineDiffViewer.tsx` | Add guided tour view alongside diff, section checkboxes synced to viewed files, dotted glossary hover, `Ask Agent` composer, custom tour menu. |
| Settings tabs, rulesets, danger zone | `RepoSettingsView.tsx`, `RulesetsView.tsx` | Match `General / Access / Apps / Rules and Protections / Advanced` grouping; two-checkbox Preview for transfer/detach. |
| Apps / Marketplace | `web/src/components/views/` (no equivalent yet) | Out of scope for v0.6.0; record as future surface with categories and `Install` / `View` cards. |
| `Ask Cursor ⌘ I` floating pill | `KeyboardShortcutsModal.tsx`, `AgentConsoleView.tsx` | Add contextual bottom-center `Ask Refweir ⌘ I` chip scoped to current repo/PR/section. |

**Keyboard shortcut parity target** (document in `KeyboardShortcutsModal.tsx`):
`T` Go to file (repo) / Diff↔Tour (PR) · `⌘/Ctrl+I` Add to chat · `J/K` next/previous PR or file · `H/L` previous/next tab · `←/→` previous/next Tour step · `/` Search · `⌘/Ctrl+B` Toggle sidebar · `Shift+C` Open chat · `F2` Rename focused item · `Esc` Close overlay.

---

## 8. Polishing & user-validation protocol

To make the recreation "polished and battle-tested with users" rather than a visual approximation:

1. **Screenshot parity gate:** Capture the 6 core states at 1440, 768, and 360 px — Codebase home, Repo Code + search overlay, PR Activity, PR Changes/Diff, PR Changes/Tour, Settings Rules/Protections — and diff against the tokens in §3 (contrast ≥ 4.5:1 for body text, ≥ 3:1 for display; zero horizontal overflow; zero page errors).
2. **Keyboard-only walkthrough:** Complete Flow A → Flow C using only keyboard shortcuts from §7; assert focus lands predictably after every modal/popover closes and `prefers-reduced-motion` suppresses all transitions.
3. **State/transition checks:** Verify no stale modal after account or repo switch, optimistic checkbox rollback on error, live check/conflict updates without reload, background tour `Updating…` state, and `See latest` on stale versions.
4. **Five-user moderated validation:** Ask 5 named external developers (including at least one agent-heavy workflow user) to complete: claim/create repo → push via Git and SSH → open PR via CLI/MCP → review via Tour and Diff → merge; then mirror/import a repo and configure a protection rule. Record task completion, time-to-first-merge, misclicks, and verbatim quotes; file every reproducible friction item as a GitHub issue with screenshot and expected/actual behavior.
5. **Claims and legal check:** `go test ./internal/claims -v` and `cd site && npm run verify` must stay green; no Origin/Cursor brand assets or wire-compatibility claims enter public surfaces; this document stays in `docs/` as internal research, not a published feature claim.

---

## 9. Citation index

- Primary product: https://cursor.com/origin · https://cursor.com/codebase · https://cursor.com/changelog/origin-code-hosting · https://cursor.com/changelog/origin-app-marketplace · https://cursor.com/changelog/start-from-scratch
- Primary docs (originating at `cursor.com/docs/origin`, now republished): https://docs.grok.com/build/agents-window/origin and its `browse`, `pull-requests`, `code-tours`, `settings`, `create-repository`, `mirror-github`, `apps`, `agents`, `cli`, `git`, `ci/getting-started`, `access-policies` subpages (`*.md` variants available for LLM-readable text)
- Release notes & weekly UI changes: https://grok.com/product/build/changelog#origin
- Community release discussion: https://forum.cursor.com/t/origin-code-hosting/168670
- Independent hands-on review: https://appwrite.io/blog/post/cursor-origin-review-an-engineers-perspective
- Unofficial launch tracker & demo video: https://cursor-origin.dev/ · https://cdn.cursor-origin.dev/origin-demo.mp4
