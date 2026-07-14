# Frontend — Horus Awards

Static multi-page frontend for the Horus Awards stone-design platform. Plain
HTML + **MaterializeCSS** + **vanilla JS / jQuery** — **no SPA framework, no
build step**. Served directly by nginx; talks to the API at same-origin
`/api/*`.

> Conventions and coding rules live in [`CLAUDE.md`](./CLAUDE.md). Overall
> architecture is in [`../implementation-plan.md`](../implementation-plan.md).
> **Keep this README current whenever pages, scripts, or setup change.**

## Requirements

- A running backend + nginx (API calls need `/api/*` proxied). Use the repo-root
  `docker compose` — that's the real workflow.
- Node.js only for running the **tests** (Jest + jsdom). Not needed to serve the
  site.

## Layout

```
frontend/
├── index.html              # Landing page (matches the mockup)
├── awards.html             # Carousel: all competitions (open → submit, ended → winner + contestants)
├── competitors.html        # Gallery + "See more"
├── submission.html         # Detail + 5-star voting + comments + (admin) judge score
├── login.html              # Login + register
├── submit.html             # Auth-gated submission (select an open competition)
├── my-submissions.html     # Auth-gated: the user's own designs, any status
├── notifications.html      # User notifications (live via WebSocket)
├── admin/index.html        # Admin-only: moderation queue
├── admin/competitions.html # Admin-only: competitions, windows, most-voted, award
├── rules|faq|privacy|policies|regulaments.html
└── assets/{css,js,img,vendor}
```

Key JS modules: `api.js` (fetch wrapper), `auth.js` (JWT + roles), `ws.js`
(native WebSocket client), `notifications.js` (badge + live), `rating.js`
(5-star), `comments.js`, `gallery.js` (tiles + loader), `partials.js` (icon nav
+ footer). Nav uses inline-SVG icons + Materialize tooltips (no icon web font).

Third-party libs (MaterializeCSS, jQuery) are **vendored** under `assets/vendor/`
— no external CDNs (production CSP is strict).

## Setup — vendor the libraries (once)

MaterializeCSS + jQuery are vendored locally (no CDN in production). Fetch them
once after cloning:

```bash
bash frontend/scripts/fetch-vendor.sh
# Windows PowerShell:
powershell -ExecutionPolicy Bypass -File frontend/scripts/fetch-vendor.ps1
```

This writes `assets/vendor/jquery/jquery.min.js` and
`assets/vendor/materialize/{css,js}/…`. These are git-ignored; each environment
fetches its own copy.

## Setup — run the site

Preferred, from the **repo root** (after vendoring):

```bash
docker compose up --build     # frontend served by nginx + backend
```

Then open `http://localhost:8080/`. API calls resolve to `/api/*` via nginx.

> A bare static server pointed at `frontend/` will render pages, but anything
> that calls the API (login, gallery, submit, notifications) needs nginx +
> backend running — so use compose.

## Auth, roles, voting & comments (client side)

- JWT bearer tokens; `assets/js/auth.js` stores the token and exposes
  `isLoggedIn()` / `isAdmin()`. `assets/js/api.js` attaches the `Authorization`
  header and redirects to `login.html` on 401.
- The admin dashboard guards on load and redirects non-admins — this is **UX
  only**; the API's `role=admin` check is the real security boundary.
- **Voting**: `rating.js` gives every logged-in user a 5-star widget on
  `submission.html`; it shows the public average and their own vote. An admin's
  rating is the judge score and notifies the owner.
- **Comments**: `comments.js` lets any logged-in user comment; admin authors show
  an **"admin" badge**. Bodies are escaped on render.

## Real-time notifications (WebSocket)

- `assets/js/ws.js` opens a native `WebSocket` to `/api/ws` (same-origin
  `ws(s)://`), sends `{type:"auth",token}` on open, and auto-reconnects with
  backoff; it closes on logout.
- `assets/js/notifications.js` subscribes to it to update the navbar badge and
  the notifications list in real time, and backfills via
  `GET /api/notifications?unread=1` on connect. No polling, no WS client library.
- nginx must proxy `/api/ws` with `Upgrade`/`Connection` headers (configured in
  the repo-root nginx service).

## Design language (from the mockup)

- Near-black background `#1c1a19`, warm gold accent `#c69a5d`, off-white text
  (defined as CSS custom properties in `assets/css/theme.css`).
- Bold condensed display headings; uppercase section labels
  (MATCH / CHALLENGE / COMPETE); responsive via the Materialize grid.

## Testing

No install needed — tests use Node's built-in test runner (`node:test`). The
logic modules are authored as UMD, so they `require()` cleanly in Node while the
browser gets globals.

```bash
cd frontend
npm test                      # runs test/*.test.js with node --test
npm run test:coverage         # built-in coverage (node --test --experimental-test-coverage)
```

Covered: `validators`, `util`, `gallery`, `rating`, `comments`, `auth` (pure /
logic), plus `api` (mocked `fetch`) and `ws` (mocked `WebSocket`). Markup-heavy
glue (`partials`, `pages/*`) is exercised via the running app, not unit tests.
Requires Node 22+ (developed on Node 24).

## Notes

- Don't introduce React/Vue/Svelte, TypeScript builds, or webpack/vite.
- Don't call `fetch` directly from page scripts — always go through `api.js`.
- Escape user text with `.text()` / `textContent` (never `.html()`); the JWT is
  in localStorage, so XSS discipline is critical.
