# Authentication — Dusk

Dusk uses **Supabase Auth** with three sign-in methods: **Google**, **GitHub** and an **email magic link**. All use the **PKCE** flow. Anonymous (guest) sign-in is **off** and refused everywhere.

---

## How Sign-In Works

```text
/signin  ──click "Continue with Google"──▶  supabase.auth.signInWithOAuth({ provider, redirectTo: <origin>/board })
                                              │  stores a PKCE code_verifier in localStorage
                                              ▼
                                     https://<ref>.supabase.co/auth/v1/authorize
                                              ▼
                                     Google / GitHub consent screen
                                              ▼
                                     https://<ref>.supabase.co/auth/v1/callback   (provider → Supabase)
                                              ▼
                                     <origin>/board?code=...                      (Supabase → Dusk)
                                              ▼
supabase-js (detectSessionInUrl) exchanges code + verifier for a session
                                              ▼
AuthProvider: ready = true, session set → RequireAuth renders the board
```

The magic link follows the same path from the email link onwards (`signInWithOtp` with `emailRedirectTo: <origin>/board`, `shouldCreateUser: true`).

### Key code

| File | What it does |
|---|---|
| `client/src/lib/supabase.js` | `createClient(..., { auth: { flowType: 'pkce', persistSession, autoRefreshToken, detectSessionInUrl } })` |
| `client/src/auth/AuthProvider.jsx` | Loads the session, listens for changes, signs out leftover anonymous sessions, exposes `signInWithProvider`, `signInWithEmail`, `signOut`, and `displayName(user)` |
| `client/src/App.jsx` | `RequireAuth` (waits for `ready`, redirects to `/signin` with an error message if a `?code=` failed) and `RedirectIfSignedIn` |
| `client/src/pages/SignIn.jsx` | Provider buttons, magic-link form, "Not set up" badge, friendly errors |
| `server/src/middleware/auth.js` | Verifies every API request's JWT with `supabase.auth.getUser(token)` and rejects anonymous users |

### Sessions and tokens

- supabase-js keeps the session in `localStorage` and refreshes the access token (about 1 hour lifetime) automatically.
- `api.js` calls `getToken()` → `supabase.auth.getSession()` **before every request**, so a refreshed token is always sent. (An earlier version cached the token and broke after an hour.)
- An API `401` triggers `supabase.auth.signOut({ scope: 'local' })`, which sends the user back to `/signin`.
- Sign-out resets the board store so the next user never sees the previous user's tasks.

### "Not set up" badge

On load, the sign-in page fetches `GET <SUPABASE_URL>/auth/v1/settings` (public, needs only the anon key). If `external.google` or `external.github` is `false`, that button shows **Not set up** and clicking it shows an inline explanation instead of sending the user to Supabase's raw JSON error.

---

## Supabase Dashboard Settings

**Authentication → URL Configuration**

| Setting | Value |
|---|---|
| Site URL | `https://dusk-rust.vercel.app` |
| Redirect URLs | `https://dusk-rust.vercel.app/**`, `http://127.0.0.1:5173/**`, `http://localhost:5173/**` |

If the page you return to is not in this list, Supabase falls back to the **Site URL** — this is why sign-in once sent production users to `127.0.0.1`.

**Authentication → Sign In / Providers**

| Provider | State |
|---|---|
| Email | On (magic link) |
| Google | On |
| GitHub | On |
| Anonymous sign-ins | **Off** |

---

## Setting Up Google

1. Google Cloud Console → **APIs & Services → OAuth consent screen**: app name **Dusk**, user type External, add your email as support/developer contact.
2. **Credentials → Create credentials → OAuth client ID → Web application.**
3. **Authorized JavaScript origins:** `https://dusk-rust.vercel.app` (and `http://127.0.0.1:5173` for local).
4. **Authorized redirect URIs:** `https://<project-ref>.supabase.co/auth/v1/callback` — the **Supabase** callback, not the Dusk URL.
5. Copy the Client ID and Client secret **directly into** Supabase → Authentication → Providers → Google, and enable it.

## Setting Up GitHub

1. GitHub → avatar → **Settings → Developer settings** (bottom of the left sidebar) → **OAuth Apps → New OAuth App**.
2. Application name **Dusk**, Homepage URL `https://dusk-rust.vercel.app`.
3. **Authorization callback URL:** `https://<project-ref>.supabase.co/auth/v1/callback`.
4. Register, then **Generate a new client secret**.
5. Paste Client ID and secret into Supabase → Providers → GitHub, and enable it.

> Secrets go **only** into the Supabase dashboard. Never into `.env`, code, docs, or chat.

## Email Magic Link

Works out of the box with Supabase's built-in mailer, which is heavily rate-limited (a few emails per hour). For real use, set up custom SMTP under **Authentication → Emails → SMTP Settings**.

---

## Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| Google/GitHub button "does nothing" or shows *Not set up* | Provider disabled in Supabase | Enable it with Client ID + secret |
| `redirect_uri_mismatch` (Google) | Redirect URI in Google Cloud is not the Supabase callback | Use `https://<ref>.supabase.co/auth/v1/callback` |
| Sent to `127.0.0.1` after signing in on the live site | Live URL missing from Redirect URLs, or Site URL wrong | Add `https://dusk-rust.vercel.app/**`, set Site URL |
| "That sign-in link is invalid or has expired" | Magic link opened in a different browser/origin (PKCE verifier missing), reused, or expired | Request a new link and open it in the same browser |
| Works on `localhost`, fails on `127.0.0.1` (or the reverse) | Verifier stored per origin | Use one host consistently |
| `403 Guest sessions are not allowed` | Old anonymous session token | Sign out and in again; keep anonymous sign-ins off |
| `401 Your session has expired` repeatedly | Clock skew or a revoked session | Sign out and in again |
| `503 Authentication service is unavailable` | API cannot reach Supabase (project paused, wrong `SUPABASE_URL`) | Restore the project / fix the env var |
| "Failed to fetch" on sign-in | Supabase project paused (free tier pauses after a week idle) | Restore it in the Supabase dashboard |

---

## Why not Auth0?

Auth0 was evaluated and rejected. RLS policies use `auth.uid()` from Supabase-issued JWTs; Auth0 would need Supabase's third-party auth integration, text user IDs instead of `uuid` foreign keys to `auth.users`, schema and policy rewrites, and new server verification. Supabase Auth gives the same OAuth providers with none of that work.
