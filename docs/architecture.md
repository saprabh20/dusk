# Architecture — Dusk

## Overview

Dusk is a classic three-tier app with one unusual property: **the API never has elevated database access.** Every query runs as the signed-in user, and Postgres Row Level Security (RLS) is the final authority on who can read or write what.

```text
Browser (React SPA, Vercel)
   │  ① sign in with Supabase Auth (Google / GitHub / magic link, PKCE)  ──▶  Supabase Auth
   │  ② receives a short-lived JWT (auto-refreshed by supabase-js)
   │
   │  ③ fetch https://<api>/api/...   Authorization: Bearer <JWT>
   ▼
Express API (Render)
   │  ④ requireAuth: ask Supabase Auth "who owns this JWT?" — reject guests
   │  ⑤ validate the request body (types, lengths, enums, UUIDs, colours)
   │  ⑥ create a Supabase client that carries the SAME JWT
   ▼
Postgres (Supabase)
      ⑦ RLS policies check user_id = auth.uid() on every row touched
```

If a bug in the API forgot to filter by user, RLS would still hide other users' rows. If someone called Postgres directly with the public anon key, RLS would still apply. That is the core design goal: **security lives in the database, not in the application code.**

---

## Folder Structure

### Client (`client/src`)

| Path | Responsibility |
|---|---|
| `main.jsx` | Mounts `<BrowserRouter>` → `<AuthProvider>` → `<App>` |
| `App.jsx` | Routes (`/`, `/signin`, `/board`, `*`) and the `RequireAuth` / `RedirectIfSignedIn` guards; the env-config error screen |
| `auth/AuthProvider.jsx` | Holds the Supabase session; exposes `signInWithProvider`, `signInWithEmail`, `signOut`; wires the API's token getter |
| `lib/supabase.js` | The single browser Supabase client (PKCE, persisted session, auto-refresh) |
| `services/api.js` | `fetch` wrapper: attaches the current JWT, turns errors into readable messages, signs out on `401` |
| `store/useTaskStore.js` | **All board state and every mutation.** Optimistic updates, rollbacks, toasts, analytics |
| `pages/` | `Landing`, `SignIn`, `BoardPage` (lazy-loaded) |
| `components/` | Board, Column, TaskCard, TaskDrawer (lazy-loaded), modals, filters, navbar |
| `components/ui/` | Design-system primitives: `Aurora`, `Logo`, `ModalShell`, `Pill`, `ToastStack` |
| `utils/` | `constants.js` (columns, priorities, swatches, limits), `date.js`, `env.js`, `classNames.js` |

### Server (`server/src`)

The server is layered so each file has one job:

```text
routes/      URL + method  →  controller function
controllers/ parse params/body with validate.js → call a service → send JSON
services/    build Supabase queries, enforce business rules, shape responses
middleware/  auth.js (who are you?), validate.js (is this input allowed?), errors.js (what went wrong?)
config/      env.js (load + check environment variables)
```

| Path | Responsibility |
|---|---|
| `index.js` | `app.listen(PORT)` |
| `app.js` | Middleware order: `helmet` → `cors` → `express.json(32kb)` → `/health` → rate limits → `requireAuth` → routes → 404 → error handler |
| `middleware/auth.js` | Extracts the Bearer JWT, verifies it with Supabase Auth, rejects anonymous users, sets `req.auth = { token, user }` |
| `middleware/validate.js` | Pure parsing functions (`parseTaskCreate`, `parseTaskUpdate`, `parseComment`, `parseNamedColor`, `requireUuid`) and the shared `LIMITS` |
| `middleware/errors.js` | `HttpError`, `asyncHandler`, Postgres-error → HTTP mapping, 404 and 500 handlers |
| `services/supabaseClient.js` | `createSupabaseClient(token)` — a per-request client that sends the user's JWT |
| `services/taskService.js` | Board bootstrap, task detail, create/update/delete tasks, members, labels, activity |
| `services/commentService.js` | List and create comments (with an ownership check on the task) |

---

## Data Flow

### Page load → board

1. `AuthProvider` calls `supabase.auth.getSession()`. If the URL contains `?code=` (returning from OAuth or a magic link), supabase-js exchanges it for a session first.
2. `RequireAuth` waits for `ready`. No session → redirect to `/signin` (with an error message if a `?code=` was present but failed).
3. `BoardPage` mounts and calls `fetchBootstrap()` → `GET /api/bootstrap`.
4. The API returns `{ tasks, teamMembers, labels, analytics }` in one round trip (three parallel queries).
5. The store recomputes analytics client-side in the **user's** time zone and renders columns.

### Moving a card (optimistic update)

```text
drag ends over "Done"
  → store.moveTask(id, 'done')
  → store.updateTask: snapshot previous state, write the optimistic task into state  (UI updates instantly)
  → PATCH /api/tasks/:id { status: 'done' }
       API: verify JWT → parseTaskUpdate → read previous task (404 if not visible)
            → update → write activity log lines → return fresh task detail
  → success: replace optimistic task with the server's version
  → failure: restore the snapshot, show an error toast
```

Every mutation in the store follows this **snapshot → optimistic write → API call → reconcile or roll back** pattern. Analytics are recomputed inside a single `commit()` helper so they can never drift from the task list, including after a rollback.

### Creating a task

The store inserts a temporary card with id `temp-<uuid>` and `optimistic: true`. Temporary cards cannot be opened or dragged (they have no server id yet). When the API responds, the temporary card is swapped for the real one in place.

---

## Key Design Decisions

### Why a separate Express API instead of calling Supabase directly from the browser?

The browser *could* query Supabase directly (RLS would keep it safe). The API exists to:

- **Validate** input with clear error messages before it reaches Postgres.
- **Compose** multi-step operations: creating a task also writes assignees, labels and an activity entry, and rolls the task back if a relation insert fails.
- **Shape** responses (`due_date` → `dueDate`, flattened assignees/labels) so the UI stays simple.
- **Rate-limit** writes.

The trade-off is an extra hop and an extra deployment (Render).

### Why does the API use the anon key and the user's JWT, not a service-role key?

A service-role key bypasses RLS. With it, one missing `.eq('user_id', …)` would leak every user's data. Using the user's own JWT means the database enforces isolation even if the API has a bug. **Do not add a service-role key to this project.**

### Why Supabase Auth instead of Auth0?

Supabase is already the database, and RLS policies read `auth.uid()` from Supabase-issued JWTs. Auth0 would need Supabase's third-party-auth integration, text user IDs instead of UUIDs, schema changes, and a new server verification path. Auth0 was evaluated and rejected for this reason.

### Why PKCE?

The OAuth code is exchanged in the same browser that started the sign-in, using a secret verifier stored in `localStorage`. A leaked redirect URL alone cannot be replayed. The cost: a magic link must be opened in the **same browser and origin** that requested it.

### Why compute analytics on the client?

"Overdue" and "due soon" depend on what *today* is, which depends on the user's time zone. The server also returns analytics (computed in the server's time zone) but the client recomputes them with `todayKey()` so a user in California and one in India both see correct numbers.

### Why compare dates as `YYYY-MM-DD` strings?

`new Date('2026-12-03')` is parsed as **UTC midnight**, which is the previous evening west of UTC. That caused off-by-one due dates. Dates are kept as plain `YYYY-MM-DD` strings, parsed with `date-fns/parseISO` (local midnight) for display, and compared as strings for logic.

### Why `pointerWithin` collision detection for drag and drop?

The original `closestCorners` strategy measured distances between card and column corners. A tall or empty column's corners are far from the dragged card, so a neighbouring card in the *same* column "won" and the drop did nothing. `pointerWithin` asks "which droppable is under the pointer?", with `rectIntersection` as the fallback for keyboard drags.

### Why Zustand with one store?

The board is one screen with tightly coupled state (a task edit changes the card, the drawer and the stats). A single store with plain functions is easier to follow than context providers or a heavier library, and selectors keep re-renders narrow.

### Why lazy-load `BoardPage` and `TaskDrawer`?

Visitors to the landing and sign-in pages never download the board, drag-and-drop or drawer code. The drawer is loaded the first time a task is opened.

---

## Request Lifecycle in the API (detailed)

```text
request
  │
  ├─ helmet()                    security headers on every response
  ├─ cors()                      only origins listed in CLIENT_URL get CORS headers
  ├─ express.json({ limit: 32kb })   larger bodies → 413, malformed JSON → 400
  ├─ GET /health                 { ok: true }  (no auth, used for uptime checks)
  ├─ apiLimiter                  600 req / 15 min / IP   → 429
  ├─ writeLimiter                60 non-GET req / min / IP → 429
  ├─ requireAuth                 no/invalid token → 401, guest → 403, auth down → 503
  ├─ route → controller          validate.js throws HttpError(400) on bad input
  │            └─ service        Supabase query as the user; HttpError(404) if not visible
  ├─ notFoundHandler             unknown route → 404
  └─ errorHandler                HttpError → its status; Postgres codes → 400/403/404/409;
                                 anything else → logged + generic 500
```

---

## Dependencies

| Package | Why it is here |
|---|---|
| `@supabase/supabase-js` | Auth in the browser; per-request queries on the server |
| `react-router-dom` | Client routing and route guards |
| `zustand` | Board state |
| `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities` | Accessible drag and drop |
| `date-fns` | Local-time date parsing and formatting |
| `lucide-react` | Icons |
| `helmet` | API security headers |
| `express-rate-limit` | Per-IP rate limits |
| `cors` | Origin allow-list |
| `dotenv` | Loads `server/.env` |
| `clsx`, `@dnd-kit/modifiers` | **Unused** — safe to remove |
