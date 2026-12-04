# API Reference — Dusk

Base URL: `http://127.0.0.1:4000` locally, `https://dusk-api.onrender.com` in production.
All application routes live under **`/api`** and return JSON.

---

## Conventions

### Authentication

Every `/api/*` route requires a Supabase access token:

```http
Authorization: Bearer <supabase-access-token>
```

The client gets this token from `supabase.auth.getSession()` before every request (`client/src/services/api.js`), so refreshed tokens are always used.

| Situation | Status | Body |
|---|---|---|
| Header missing or not a JWT | `401` | `{ "message": "You need to sign in." }` |
| Token invalid or expired | `401` | `{ "message": "Your session has expired. Please sign in again." }` |
| Token belongs to an anonymous (guest) user | `403` | `{ "message": "Guest sessions are not allowed. Please sign in." }` |
| Supabase Auth unreachable | `503` | `{ "message": "Authentication service is unavailable. Please try again." }` |

The client signs the user out locally on any `401`.

### Request bodies

- `Content-Type: application/json`, maximum **32 KB**.
- Strings are **trimmed** before validation and storage.
- Unknown fields are ignored.
- IDs must be UUIDs; dates must be `YYYY-MM-DD`; colours must be `#rrggbb`.

### Errors

Every error has the same shape:

```json
{ "message": "Human-readable explanation." }
```

| Status | When |
|---|---|
| `400` | Validation failed, malformed JSON, invalid UUID, referenced member/label does not exist, CHECK constraint violated |
| `401` / `403` / `503` | See authentication table above |
| `403` | Database refused the write (RLS, Postgres code `42501`) |
| `404` | Item does not exist **or belongs to another user** (indistinguishable on purpose), or unknown route |
| `409` | Unique constraint violation |
| `413` | Body larger than 32 KB |
| `429` | Rate limit hit |
| `500` | Unexpected error. The message is generic; details are only in the server log |

### Rate limits

| Limiter | Applies to | Limit |
|---|---|---|
| `apiLimiter` | All `/api/*` requests | 600 per 15 minutes per IP |
| `writeLimiter` | `POST`, `PATCH`, `DELETE` under `/api` | 60 per minute per IP |

Responses include standard `RateLimit-*` headers (draft-7). Limits are in memory per server instance.

### Validation limits

| Field | Rule |
|---|---|
| `title` | Required on create; 1–200 characters |
| `description` | 0–5000 characters |
| `content` (comment) | Required; 1–2000 characters |
| `name` (member/label) | Required; 1–50 characters |
| `status` | `todo` · `in_progress` · `in_review` · `done` |
| `priority` | `low` · `medium` · `high` |
| `dueDate` | `YYYY-MM-DD`, or `null` / `""` to clear |
| `assigneeIds`, `labelIds` | Arrays of UUIDs, at most 25, duplicates removed, every id must belong to you |
| `color` | `#rrggbb`, stored lowercase; default `#7c6cff` |

These limits are defined once in `server/src/middleware/validate.js` and mirrored in `client/src/utils/constants.js` and the database `CHECK` constraints. **Change all three together.**

---

## Shared shapes

### Task

```json
{
  "id": "uuid",
  "title": "Drag-and-drop polish",
  "description": "Overlay tilt and keyboard support.",
  "status": "in_progress",
  "priority": "high",
  "dueDate": "2026-12-05",
  "createdAt": "2026-12-03T18:00:00.000Z",
  "updatedAt": "2026-12-03T18:30:00.000Z",
  "assignees": [{ "id": "uuid", "name": "Ada", "color": "#ff8a5b" }],
  "labels":    [{ "id": "uuid", "name": "Design", "color": "#e879f9" }]
}
```

### Task detail

```json
{
  "task": { "...": "Task" },
  "comments": [{ "id": "uuid", "taskId": "uuid", "content": "Looks good", "createdAt": "…" }],
  "activity": [{ "id": "uuid", "taskId": "uuid", "action": "Moved from To Do to In Progress", "createdAt": "…" }]
}
```

Comments are oldest-first. Activity is newest-first, capped at 100 entries.

---

## Endpoints

### `GET /health`

No authentication. Used by uptime checks and to wake the Render free instance.

```json
{ "ok": true }
```

---

### `GET /api/bootstrap`

Everything the board needs in one request.

**200**
```json
{
  "tasks": [ "Task", "…" ],
  "teamMembers": [{ "id": "uuid", "name": "Ada", "color": "#ff8a5b", "created_at": "…" }],
  "labels":      [{ "id": "uuid", "name": "Design", "color": "#e879f9", "created_at": "…" }],
  "analytics": {
    "totalTasks": 6, "completedTasks": 1, "overdueTasks": 0, "dueSoonTasks": 3,
    "memberCount": 3, "labelCount": 3, "currentUserId": "uuid"
  }
}
```

Tasks are newest-first; members and labels oldest-first. `analytics` uses the **server's** time zone; the client recomputes it locally.

---

### `GET /api/tasks`

Same as `bootstrap` but returns only the `tasks` array.

### `GET /api/tasks/:id`

**200** → Task detail. **400** if `:id` is not a UUID. **404** if not found / not yours.

---

### `POST /api/tasks`

```json
{
  "title": "Write release notes",
  "description": "",
  "status": "todo",
  "priority": "medium",
  "dueDate": "2026-12-10",
  "assigneeIds": ["uuid"],
  "labelIds": ["uuid"]
}
```

Only `title` is required. Defaults: `description ""`, `status "todo"`, `priority "medium"`, `dueDate null`, empty relations.

**201** → Task detail.

Behaviour:
1. Every `assigneeIds` / `labelIds` entry is checked to exist and belong to you (`400` otherwise).
2. The task is inserted, then assignees, then labels.
3. If a relation insert fails, the task is **deleted again** so no half-created task remains.
4. An activity entry `Created task "<title>"` is written.

---

### `PATCH /api/tasks/:id`

Send only the fields you want to change. At least one field is required (`400 Nothing to update.`).

```json
{ "status": "done" }
```

```json
{ "assigneeIds": ["uuid-a", "uuid-b"] }
```

`assigneeIds` / `labelIds` **replace** the full set (send `[]` to clear).

**200** → Task detail. **404** if not found / not yours.

Activity entries are written for: column change, rename, priority change, due-date set/cleared, assignees updated, labels updated. Description edits are not logged.

---

### `DELETE /api/tasks/:id`

**200** → `{ "success": true }`. **404** if not found / not yours.
Comments, activity, assignee and label links are removed by `ON DELETE CASCADE`.

---

### `GET /api/comments/:taskId`

**200** → `[{ "id", "taskId", "content", "createdAt" }]`, oldest-first.

### `POST /api/comments`

```json
{ "taskId": "uuid", "content": "Blocked on design review." }
```

**201** → the created comment. **404** if the task is not yours. Also writes an `Added a comment` activity entry (a failure there is logged, not returned).

---

### `POST /api/team-members` · `POST /api/labels`

```json
{ "name": "Ada", "color": "#ff8a5b" }
```

**201** → `{ "id", "name", "color", "created_at" }`.

### `DELETE /api/team-members/:id` · `DELETE /api/labels/:id`

**200** → `{ "success": true }`. **404** if not found / not yours.
Links from tasks are removed by cascade; the tasks themselves remain.

---

## Trying the API by hand

Get a token from a signed-in browser tab (DevTools console on the app):

```js
(await (await import('/src/lib/supabase.js')).supabase.auth.getSession()).data.session.access_token
```

Then:

```bash
TOKEN=eyJ...
curl -s http://127.0.0.1:4000/api/bootstrap -H "Authorization: Bearer $TOKEN"
curl -s -X POST http://127.0.0.1:4000/api/tasks \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"title":"From curl","priority":"high"}'
```

The DevTools snippet only works against the Vite dev server (`npm run dev`), not a production build. Treat tokens like passwords: they grant full access to that user's board until they expire (about an hour).

---

## Adding a new endpoint

1. **Validate:** add a `parseX` function in `middleware/validate.js` (and any limits to `LIMITS`).
2. **Service:** add the Supabase query in `services/`. Use `createSupabaseClient(token)`; throw `HttpError(404)` when a row is not visible.
3. **Controller:** wrap with `asyncHandler`, call `parseX(req.body)`, call the service, `res.json(...)`.
4. **Route:** register it in `routes/`.
5. **Database:** if it touches a new table, add RLS policies in `supabase/schema.sql` first.
6. **Client:** add a method to `api` in `client/src/services/api.js` and an action in the store.
7. Update this document.
