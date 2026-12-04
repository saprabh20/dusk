# CLAUDE.md — Dusk

Rules for AI coding assistants (and humans) working in this repository. Read this before changing anything.

---

## Project Identity

- **Name:** Dusk — "Plan by day · finish by dusk."
- **What it is:** a full-stack Kanban board. Each signed-in user has a private board with tasks, team members (names to assign to), labels, comments and an activity log.
- **Repo:** `github.com/saprabh20/dusk` (`main` is deployed).
- **Live:** client `https://dusk-rust.vercel.app`, API `https://dusk-api.onrender.com`.
- **Packages:** `client/` = `dusk-client`, `server/` = `dusk-server`. They are installed and run separately (no workspace tooling).

---

## Tech Stack (do not swap without a reason written in docs/architecture.md)

| Layer | Choice |
|---|---|
| Client | React 18, React Router 7, Vite 6, Tailwind 3, Zustand 5, @dnd-kit, date-fns, lucide-react |
| API | Node 20+, Express 4 (ES modules), helmet, express-rate-limit, cors, dotenv |
| Data + auth | Supabase Postgres with RLS, Supabase Auth (Google, GitHub, email magic link, PKCE) |
| Hosting | Vercel (client), Render (API), Supabase |

---

## Hard Rules

1. **Never add a Supabase service-role key** to the server or client. The API must query as the user by forwarding their JWT (`createSupabaseClient(token)`). RLS is the security boundary.
2. **Every new table gets RLS** in `supabase/schema.sql`: enable RLS, a `*_owner` policy `for all to authenticated` using `user_id = (select auth.uid()) and (select public.is_real_user())`, cross-ownership `exists` checks in `with check` for any foreign key to another user-owned table, `revoke all ... from anon`, and an index on `user_id`.
3. **`supabase/schema.sql` must stay re-runnable.** Use `if not exists`, `create or replace`, `drop ... if exists` before `create policy` / `add constraint`. New constraints on existing tables use `not valid`.
4. **Validate every request body** with a `parse*` function in `server/src/middleware/validate.js` before it reaches a service. Never pass `req.body` straight to Supabase.
5. **Keep limits in sync** in three places: `LIMITS` in `server/src/middleware/validate.js`, `LIMITS` in `client/src/utils/constants.js`, and the `CHECK` constraints in `schema.sql`.
6. **No anonymous users.** The API rejects `is_anonymous` tokens (403), RLS rejects them via `is_real_user()`, and the client signs them out. Keep anonymous sign-ins off in Supabase.
7. **Errors to clients are generic.** Throw `HttpError(status, message)` for expected cases; let `errorHandler` map Postgres codes and hide everything else behind a 500. Never send `error.message` from Supabase/Postgres to the client.
8. **Due dates are `YYYY-MM-DD` strings.** Parse with `date-fns/parseISO`, compare as strings, get "today" from `todayKey()`. Never `new Date('YYYY-MM-DD')`.
9. **Every store mutation is optimistic with rollback**: snapshot → optimistic `commit()` → API → reconcile or restore + error toast. Always write state through `commit()` so analytics stay correct.
10. **Never commit `.env` files** or paste secrets (OAuth client secrets, keys, tokens) into code, docs or chat. OAuth secrets live only in the Supabase dashboard.
11. **Do not change the live domain** (`dusk-rust.vercel.app`) without updating Supabase Site URL / Redirect URLs, Render `CLIENT_URL`, and these docs together.

---

## Code Style

- ES modules everywhere (`"type": "module"`). Named exports, except `App` and lazy-loaded pages (`BoardPage`) which default-export.
- Arrow-function components; hooks at the top; early returns for loading/empty states.
- Server: one job per layer — `routes → controllers → services`, with `middleware/` for cross-cutting concerns. Controllers are wrapped in `asyncHandler` and contain no Supabase calls.
- API responses use **camelCase** (`dueDate`, `createdAt`, `taskId`). Database columns are **snake_case**. Map in the service layer.
- Styling: Tailwind utilities plus the design-system classes in `client/src/index.css` (`glass`, `glass-strong`, `field`, `btn-primary`, `btn-ghost`, `eyebrow`, `text-dusk`). Use theme colours (`night`, `mist`, `dusk`, `status`) rather than raw hex.
- User-supplied colours are rendered only through `safeColor()`.
- Comments explain *why*, not *what*.
- Accessibility: interactive elements are real `<button>`/`<a>`; modals use `ModalShell` (Escape closes, focus moves into the dialog on open and returns on close); icons get `aria-hidden` or a label.

---

## Environment Variables

| File | Variable | Notes |
|---|---|---|
| `client/.env` | `VITE_API_URL` | Must end in `/api` |
| `client/.env` | `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | Public by design |
| `server/.env` | `SUPABASE_URL`, `SUPABASE_ANON_KEY` | Required; server throws on start if missing |
| `server/.env` | `CLIENT_URL` | Comma-separated CORS allow-list, no trailing slash |
| `server/.env` | `PORT`, `NODE_ENV` | `NODE_ENV=production` enables `trust proxy` |

`VITE_*` values are compiled into the public bundle — never put a secret in one.

---

## File Organisation

```text
client/src/
  App.jsx                routes + guards
  auth/AuthProvider.jsx  session, sign-in/out, API token wiring
  lib/supabase.js        the only Supabase client in the browser
  services/api.js        the only place that calls fetch() on the API
  store/useTaskStore.js  the only place board state is mutated
  pages/ components/ components/ui/ hooks/ utils/
server/src/
  app.js                 middleware order (do not reorder casually)
  config/env.js
  middleware/{auth,validate,errors}.js
  routes/ controllers/ services/
supabase/schema.sql      single source of truth for the database
docs/                    developer documentation (update with the code)
```

---

## Security Rules

- CORS origins come only from `CLIENT_URL`; never use `origin: '*'` or reflect the request origin.
- Keep `express.json({ limit: '32kb' })` and the two rate limiters in front of `requireAuth`.
- Keep `helmet` first. The API serves JSON only; its CSP is `default-src 'none'`.
- The client CSP in `client/vercel.json` names exact hosts. Moving the API or Supabase project means updating `connect-src`; never loosen it with `'unsafe-inline'`, `'unsafe-eval'` or `*`.
- Auth redirects always go to `${window.location.origin}/board` — never to a URL taken from query parameters.
- Relation IDs (`assigneeIds`, `labelIds`, `taskId`) must be checked for ownership in the service (`assertOwnedIds`, `assertTaskVisible`) *and* by RLS.
- Return `404`, not `403`, for rows the user cannot see, so IDs of other users' data are not confirmed.
- Run `npm audit` in both packages before shipping dependency changes.

See [docs/security.md](docs/security.md) for the threat model.

---

## Before You Finish a Change

- [ ] `npm run build --prefix client` succeeds
- [ ] The server starts (`npm run dev --prefix server`) and `GET /health` returns `{ "ok": true }`
- [ ] Relevant rows of [docs/smoke-test.md](docs/smoke-test.md) pass locally
- [ ] Docs updated (API shape → `docs/api.md`, schema → `docs/database-schema.md`, etc.)
- [ ] No `.env`, tokens or secrets in the diff

---

## Do Not

- Do not add a service-role key, disable RLS, or add `using (true)` policies.
- Do not re-enable anonymous sign-ins or bring back guest mode.
- Do not call Supabase tables directly from React components; go through the API.
- Do not use `closestCorners` for board drag and drop (see docs/architecture.md).
- Do not log tokens, request bodies or user emails on the server.
- Do not add `dangerouslySetInnerHTML`.
- Do not commit `.claude/`, `.env*`, `dist/` or `node_modules/`.
