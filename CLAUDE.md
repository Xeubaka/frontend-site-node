# CLAUDE.md — Frontend

Guidance for working in the **frontend** package. See the root
[`implementation-plan.md`](../implementation-plan.md) for overall architecture.

## What this is

A static, multi-page frontend for the Horus Awards stone-design platform. Served
directly by nginx. **No SPA framework** (no React/Vue/Angular/Svelte), **no
bundler required**. Plain HTML + MaterializeCSS + vanilla JS with jQuery.

## Stack & constraints

- **CSS/UI**: [MaterializeCSS](https://materializecss.com/) (v1). Use its grid,
  cards, buttons, navbar, and form components. Custom overrides live in
  `assets/css/theme.css`.
- **JS**: Vanilla ES (browser-native `fetch`, DOM APIs) + jQuery for DOM
  convenience and Materialize component init. Do **not** add a framework or a
  build step. Keep scripts as plain `<script>` includes.
- **No transpilation**: write JS that runs in modern evergreen browsers as-is.
- Third-party libs are vendored locally under `assets/vendor/` (do not rely on
  external CDNs in production — CSP is strict).

## Layout

```
frontend/
├── index.html              # Landing page (matches the mockup)
├── competitors.html        # Full gallery + "See more"
├── submission.html         # Detail + 5-star voting + comments + (admin) judge score
├── login.html              # Login + register
├── submit.html             # Auth-gated design submission
├── notifications.html      # Auth-gated notifications list (live via WebSocket)
├── admin/
│   └── index.html          # Admin-only: moderation queue + competitions
├── rules.html faq.html privacy.html policies.html regulaments.html
├── assets/
│   ├── css/theme.css       # Dark + gold palette, overrides on Materialize
│   ├── js/
│   │   ├── api.js          # fetch wrapper around /api/*, attaches Bearer token (unit-tested)
│   │   ├── auth.js         # JWT storage + login state + role helpers (unit-tested)
│   │   ├── ws.js           # native WebSocket client: connect, auth msg, reconnect (unit-tested)
│   │   ├── notifications.js# subscribes to ws.js, updates navbar badge + list
│   │   ├── rating.js       # 5-star voting widget (unit-tested)
│   │   ├── comments.js     # comment list + form, renders admin badge
│   │   ├── validators.js   # form validation helpers (unit-tested)
│   │   └── pages/*.js       # per-page glue code
│   ├── img/
│   └── vendor/             # materialize, jquery (local copies)
└── tests/                  # Jest + jsdom unit tests
```

## Design language (from the mockup)

- **Palette**: near-black background (`#1c1a19`), warm gold/tan accent
  (`#c69a5d`), off-white text. Defined as CSS custom properties in `theme.css`.
- **Day/night theme**: `partials.js` sets `data-theme` on `<html>` from
  localStorage (`horus_theme`); `:root[data-theme="light"]` remaps the palette
  variables. A nav toggle (sun/moon) flips it. Prefer the theme variables
  (`--bg`, `--panel`, `--text`, `--border`, `--thumb`, `--gold`, …) over
  hardcoded colours so both themes adapt.
- **Nav is icon-based** (inline SVG + Materialize tooltips). Each item also
  carries a `.nav-label` — hidden in the desktop top bar, shown beside the icon
  in the mobile sidenav. On mobile the logo stays left and the hamburger floats
  right.
- **Type**: bold condensed display headings ("THE BEST STONES DESIGN"),
  clean sans body. Uppercase section labels (MATCH / CHALLENGE / COMPETE).
- **Components to reproduce**: top nav with "Submit now" + "Log In"; hero with
  centered CTA; 3-column gold "match/challenge/compete" band; featured award
  banner card with bullet list + "ENTER NOW"; masonry-ish gallery grid; footer
  with Explore/About/Support columns + social icons.
- Must be responsive — Materialize grid collapses columns on mobile.

## Conventions

- Keep logic **out of HTML**. Markup in `.html`, behavior in `assets/js/`.
- **Auth is JWT bearer tokens.** `auth.js` owns the token (localStorage), exposes
  `getToken()`/`setToken()`/`clear()`/`isLoggedIn()`/`isAdmin()`; `api.js`
  attaches `Authorization: Bearer <token>` automatically. On a 401, clear the
  token and redirect to `login.html`.
- **Admin dashboard** (`admin/index.html`) calls an `auth.js` guard on load that
  redirects non-admins. This is **UX only** — the API's `role=admin` check is the
  real boundary. Never assume the client guard is security.
- **Voting**: `rating.js` renders a 5-star widget on `submission.html` for any
  logged-in user (`PUT /api/submissions/:id/ratings`), showing the public average
  and the viewer's own vote. Admins additionally see the judge score. Anonymous
  visitors see averages read-only.
- **Comments**: `comments.js` lists and posts flat comments on `submission.html`,
  rendering an **"admin" badge** for admin authors. Escape bodies with
  `.text()`/`textContent`.
- **Notifications (WebSocket)**: `ws.js` owns a native `WebSocket` to `/api/ws`
  (`ws(s)://` same-origin), sends `{type:"auth",token}` on open, auto-reconnects
  with backoff, and closes on logout. `notifications.js` subscribes to it to
  update the navbar badge and the notifications list live. On (re)connect it also
  calls `GET /api/notifications?unread=1` to backfill anything missed. No polling
  loop, no WS client library.
- All network calls go through `api.js` — never call `fetch` directly from page
  scripts. This keeps auth headers and error handling in one place.
- **XSS discipline is critical**: because the JWT lives in localStorage, any XSS
  can exfiltrate it. Never insert user-provided text via `.html()`/`innerHTML` —
  always `.text()`/`textContent`.
- Same-origin API: call `/api/...` (nginx proxies it). No hardcoded hostnames.
- Initialize Materialize components on `DOMContentLoaded`.
- Show loading and empty states for any list fetched from the API.
- Escape/encode any user-provided text before inserting into the DOM (avoid XSS);
  prefer `.text()` / `textContent` over `.html()` / `innerHTML`.

## Testing

- **Unit**: Node's built-in `node:test` (no Jest/jsdom, no install) over the UMD
  logic modules `assets/js/{validators,util,gallery,rating,comments,auth,api,ws}.js`.
  Mock `fetch` and the `WebSocket` global (assert auth message sent on open,
  reconnect/backoff logic, message dispatch to subscribers).
- Logic modules are UMD: they `require()` in Node and expose globals in the
  browser. The UMD root is `globalThis` (not `this`) so Node resolves globals.
- Target ≥70% line coverage on logic modules; markup/pages excluded.
- Run: `npm test` (from `frontend/`). Coverage: `npm run test:coverage`.
- Keep DOM-glue (`pages/*.js`) thin so most logic sits in testable pure modules.

## Local development

- Preferred: `docker compose up` from repo root, then open the nginx host port.
- Quick static preview: any static server pointed at `frontend/`, but API calls
  need nginx/backend running, so compose is the real workflow.

## Keep docs current

Whenever you add/rename a page, change a JS module's public API, or change setup
steps, update [`README.md`](./README.md) in the same change. The README must never
drift from the actual pages and scripts.

## Don't

- Don't introduce React/Vue/Svelte, TypeScript build steps, or webpack/vite as a
  requirement.
- Don't pull runtime assets from public CDNs — vendor them.
- Don't duplicate auth/fetch logic in page scripts.
