# Deployment — Dusk

Production runs on three services:

| Piece | Service | URL |
|---|---|---|
| Client | Vercel | https://dusk-rust.vercel.app |
| API | Render (free web service) | https://dusk-api.onrender.com |
| Database + Auth | Supabase | `https://<project-ref>.supabase.co` |

Both Vercel and Render deploy automatically on every push to `main` of `saprabh20/dusk`.

---

## Order of Operations (fresh setup)

1. **Supabase** — create the project, run `supabase/schema.sql`, configure providers (see docs/authentication.md).
2. **Render** — deploy the API, note its URL.
3. **Vercel** — deploy the client with `VITE_API_URL` pointing at the Render URL + `/api`.
4. **Render** — set `CLIENT_URL` to include the Vercel URL.
5. **Supabase** — set Site URL and Redirect URLs to the Vercel URL.
6. Run the [smoke test](smoke-test.md).

---

## Supabase

1. Create a project (free tier pauses after about a week without activity — restore it from the dashboard if the app shows "Failed to fetch").
2. **SQL Editor** → paste and run the whole of `supabase/schema.sql`.
3. **Authentication → URL Configuration**
   - Site URL: `https://dusk-rust.vercel.app`
   - Redirect URLs: `https://dusk-rust.vercel.app/**`, `http://127.0.0.1:5173/**`, `http://localhost:5173/**`
4. **Authentication → Sign In / Providers**: Email on, Google on, GitHub on, anonymous **off**.
5. **Project Settings → API**: copy the Project URL and the `anon` public key. Never copy the `service_role` key anywhere.

---

## Render (API)

**New → Web Service → connect `saprabh20/dusk`.**

| Setting | Value |
|---|---|
| Root Directory | `server` |
| Runtime | Node |
| Build Command | `npm install` |
| Start Command | `npm start` |
| Instance type | Free |
| Health Check Path | `/health` |

**Environment variables**

| Key | Value |
|---|---|
| `NODE_ENV` | `production` |
| `SUPABASE_URL` | `https://<ref>.supabase.co` |
| `SUPABASE_ANON_KEY` | anon key |
| `CLIENT_URL` | `https://dusk-rust.vercel.app` (add more origins comma-separated, no trailing slash) |

`PORT` is provided by Render. After deploy, `https://dusk-api.onrender.com/health` should return `{"ok":true}`.

**Free tier behaviour:** the service sleeps after ~15 minutes idle; the next request takes 30–60 s. The client shows "Could not reach the server" if it times out — retry. A paid instance or an external uptime ping on `/health` avoids this.

---

## Vercel (client)

**Add New → Project → import `saprabh20/dusk`.**

| Setting | Value |
|---|---|
| Framework Preset | Vite |
| Root Directory | `client` |
| Build Command | `npm run build` (default) |
| Output Directory | `dist` (default) |

**Environment variables** (Production, and Preview if you use preview deploys)

| Key | Value |
|---|---|
| `VITE_API_URL` | `https://dusk-api.onrender.com/api` — **must end in `/api`** |
| `VITE_SUPABASE_URL` | `https://<ref>.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | anon key |

Vercel warns that `VITE_` variables are exposed to the browser — that is expected; none of them are secret.

`VITE_*` values are baked in at **build time**. After changing one, **Redeploy** (Deployments → ⋯ → Redeploy).

`client/vercel.json` provides the SPA rewrite (so `/board` survives a refresh) and security headers, including a Content-Security-Policy that names the Supabase project and API hosts. **If either URL changes, update `connect-src` in `vercel.json`** or every API/auth call will be blocked.

---

## Production vs Local

Both work at the same time against the same Supabase project:

| | Local | Production |
|---|---|---|
| Client | `http://127.0.0.1:5173` | `https://dusk-rust.vercel.app` |
| API | `http://127.0.0.1:4000/api` | `https://dusk-api.onrender.com/api` |
| `CLIENT_URL` | `http://127.0.0.1:5173,http://localhost:5173` | `https://dusk-rust.vercel.app` |
| Supabase Redirect URLs | the two local entries | the production entry |

Because they share a database, data you create locally appears on the live site for the same account. For an isolated test environment, create a second Supabase project and point local `.env` files at it.

---

## Changing the Domain

If the Vercel domain changes (e.g. a custom domain):

- [ ] Vercel: add the domain
- [ ] Render: add the new origin to `CLIENT_URL`
- [ ] If the **API** URL changes: update `VITE_API_URL` and `connect-src` in `client/vercel.json`
- [ ] Supabase: update Site URL, add `https://<new-domain>/**` to Redirect URLs
- [ ] Google Cloud: add it to Authorized JavaScript origins
- [ ] GitHub OAuth app: update Homepage URL
- [ ] Update README, CLAUDE.md and this file

The OAuth **callback** URLs (`https://<ref>.supabase.co/auth/v1/callback`) do not change.

---

## Troubleshooting

| Symptom | Likely cause |
|---|---|
| Live site shows "Configuration required" | `VITE_*` variables missing in Vercel, or not redeployed after adding them |
| Board shows "Could not reach the server" | Render asleep (wait and retry), wrong `VITE_API_URL`, or API crashed (check Render logs) |
| API requests 404 | `VITE_API_URL` missing the `/api` suffix |
| Browser console: `Refused to connect … Content Security Policy` | API or Supabase URL changed but `connect-src` in `client/vercel.json` was not updated |
| Browser console: CORS error | Vercel origin not in Render's `CLIENT_URL`, or it has a trailing slash |
| Signed in on live site, landed on `127.0.0.1` | Supabase Site URL / Redirect URLs (docs/authentication.md) |
| Refreshing `/board` gives Vercel 404 | `vercel.json` missing from `client/` or Root Directory not `client` |
| Render deploy fails "Missing required server environment variables" | `SUPABASE_URL` / `SUPABASE_ANON_KEY` not set |
| Every request 429 | Rate limit — or `NODE_ENV` not `production`, so every user shares the proxy's IP |
