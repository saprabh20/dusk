# Security — Dusk

This document lists what Dusk protects, the threats considered, and the mitigation for each, with the file where it lives.

---

## Assets

| Asset | Why it matters |
|---|---|
| Each user's tasks, comments, members, labels, activity | Private work data |
| Supabase sessions / JWTs | Grant full access to one user's board |
| OAuth client secrets | Would let someone impersonate the Dusk OAuth app |
| Supabase project | Hosts all data and auth |

## Trust Boundaries

```text
[ Browser — untrusted ] ──HTTPS──▶ [ Express API — trusted code, untrusted input ] ──JWT──▶ [ Postgres RLS — final authority ]
          │
          └──HTTPS──▶ [ Supabase Auth ]
```

Everything the browser sends is untrusted, including the anon key (public by design) and anything in a JWT except what Supabase has signed.

---

## Threat Model

### S1 — Reading or changing another user's data

**Threat:** user A guesses or obtains a task id belonging to user B and calls `GET/PATCH/DELETE /api/tasks/<id>`, or queries Supabase directly with the anon key.

**Mitigations**
- API queries run with the caller's JWT; RLS `*_owner` policies restrict every table to `user_id = auth.uid()` (`supabase/schema.sql`).
- No service-role key exists anywhere in the project.
- Not-visible rows return **404**, not 403, so ids are not confirmed (`taskService.js`, `deleteOwned`).
- `revoke all ... from anon` on every table.

### S2 — Attaching data to another user's rows

**Threat:** A inserts a comment, assignee or label link whose `user_id` is A but whose `task_id` / `member_id` / `label_id` belongs to B.

**Mitigations**
- RLS `with check` `exists (...)` ownership checks on `comments`, `activity_logs`, `task_assignees`, `task_labels`.
- API pre-checks: `assertOwnedIds` (assignees/labels) and `assertTaskVisible` (comments) return a clean 400/404.

### S3 — Anonymous / guest access

**Threat:** anyone creates an anonymous Supabase session and uses the API or database.

**Mitigations**
- Anonymous sign-ins **off** in Supabase.
- API returns 403 for `is_anonymous` users (`middleware/auth.js`).
- RLS requires `is_real_user()`.
- The client signs out any leftover anonymous session (`AuthProvider.jsx`).

### S4 — Forged or expired tokens

**Mitigations**
- Header must match a three-part JWT pattern; then `supabase.auth.getUser(token)` verifies it with Supabase (signature, expiry, revocation).
- Failure → 401 and the client signs out locally. Auth outage → 503 (fail closed).

### S5 — OAuth / magic-link interception and open redirects

**Mitigations**
- PKCE flow: a stolen `?code=` is useless without the verifier in the originating browser (`lib/supabase.js`).
- `redirectTo` is always `${window.location.origin}/board`; never built from user input.
- Supabase only redirects to URLs in its allow-list (production + two local origins).
- OAuth secrets stored only in the Supabase dashboard.

### S6 — Malicious or oversized input

**Threat:** huge payloads, wrong types, bad enums, invalid UUIDs, script in colours.

**Mitigations**
- `express.json({ limit: '32kb' })` → 413.
- `validate.js`: type checks, trimming, length limits, enums, UUID regex, `YYYY-MM-DD` dates, `#rrggbb` colours, max 25 relation ids, de-duplication.
- Same limits as Postgres `CHECK` constraints (`NOT VALID`).
- Supabase client uses parameterised queries; no SQL is built from strings.

### S7 — Cross-site scripting

**Mitigations**
- React escapes all text; no `dangerouslySetInnerHTML` anywhere.
- User colours only reach `style=` through `safeColor()` (strict hex regex) on the client, plus server and DB validation.
- **Content-Security-Policy** on the client (`client/vercel.json`): scripts only from the site itself (no inline scripts, no `eval`), styles from the site and Google Fonts, fonts from `fonts.gstatic.com`, images from the site, `data:` and the Google/GitHub avatar hosts, network calls only to the site, the Supabase project and the API. `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, `frame-ancestors 'none'`, `upgrade-insecure-requests`.
- Other client headers via `vercel.json`: `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` disabling camera/mic/geolocation.

**Residual risk:** tokens live in `localStorage`, so an XSS that got past React and the CSP would expose them.

#### Changing the CSP

The policy names exact hosts. Update it when you:

| Change | Directive to edit |
|---|---|
| Move the API (new Render URL or custom domain) | `connect-src` |
| Use a different Supabase project | `connect-src` |
| Add an OAuth provider whose avatars you show | `img-src` |
| Add a third-party script, font or analytics | `script-src` / `font-src` / `connect-src` |

The policy only applies on Vercel; `npm run dev` is unaffected. Check a change by building and opening the deploy with DevTools open — violations appear in the console as `Refused to …`.

### S8 — Clickjacking

**Mitigations:** `X-Frame-Options: DENY` and CSP `frame-ancestors 'none'` on the client; `frame-ancestors 'none'` in the API CSP.

### S9 — Cross-origin abuse of the API

**Mitigations**
- CORS allow-list from `CLIENT_URL` only; unknown origins get no CORS headers.
- Methods limited to GET/POST/PATCH/DELETE; headers to `Content-Type`, `Authorization`.
- Auth is a Bearer header, not a cookie, so classic CSRF does not apply.

### S10 — Brute force and abuse

**Mitigations**
- `apiLimiter`: 600 requests / 15 min / IP. `writeLimiter`: 60 writes / min / IP.
- `trust proxy = 1` in production so limits use the real client IP behind Render's proxy.
- Supabase's own auth rate limits on sign-in and email sending.

**Residual risk:** limits are in memory per instance and reset on restart.

### S11 — Information leakage through errors

**Mitigations**
- `errorHandler` maps known Postgres codes (`PGRST116`, `22P02`, `23503`, `23505`, `23514`, `42501`) to clean messages; everything else is a generic 500.
- Stack traces and DB messages are only logged server-side. `x-powered-by` disabled.

### S12 — Secrets in the repository

**Mitigations**
- `.env` and `.env.local` are git-ignored; only `.env.example` files are committed.
- Only public values (`VITE_*`, anon key) reach the browser bundle.

### S13 — Vulnerable dependencies

**Mitigations:** `npm audit` clean in both packages at the time of writing (Express 4.22.3, React Router 7.18.7). Re-run before every dependency change.

### S14 — Database function hijacking

**Mitigations:** `set_updated_at()` and `is_real_user()` use `set search_path = ''` with schema-qualified names.

### S15 — Cross-account data after sign-out

**Threat:** user B signs in on a shared machine and briefly sees A's board from memory.

**Mitigations:** the store is `reset()` on sign-out and on `SIGNED_OUT` events.

---

## Security Checklist for Changes

- [ ] New table → RLS + ownership checks + `revoke ... from anon` (see docs/database-schema.md)
- [ ] New endpoint → behind `requireAuth`, body parsed by a `validate.js` function
- [ ] New user-controlled field → length/format limit in API, client and DB
- [ ] New colour/URL rendered from user data → validated and sanitised
- [ ] No secrets in code, `VITE_*` variables or logs
- [ ] `npm audit` clean
- [ ] Supabase **Advisors** (security) shows no new warnings

## Hardening Backlog

1. Shared rate-limit store (e.g. Redis) if the API scales beyond one instance.
2. Custom SMTP for magic links so Supabase's tiny default email quota is not a denial-of-service vector.
3. Automated tests for RLS (two users, cross-access attempts).

## Reporting a Vulnerability

Do not open a public issue. Contact the repository owner privately via GitHub.
