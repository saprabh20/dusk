# Database Schema — Dusk

The whole database is defined in **[`supabase/schema.sql`](../supabase/schema.sql)**. It is **re-runnable**: run it again after any change and it creates what is missing and replaces policies and constraints in place. There is no migration tool.

---

## Entity Relationship

```text
auth.users (Supabase)
   │ 1
   │
   ├──< tasks ───────────────┬──< comments
   │      │                  ├──< activity_logs
   │      │                  │
   │      ├──< task_assignees >── team_members ──┐
   │      └──< task_labels    >── labels ────────┤
   │                                             │
   └──────────── every table has user_id ────────┘
```

Every table carries `user_id uuid not null references auth.users(id) on delete cascade`. Deleting an account deletes all of its data.

---

## Tables

### `tasks`

| Column | Type | Rules |
|---|---|---|
| `id` | uuid PK | `gen_random_uuid()` |
| `user_id` | uuid | owner |
| `title` | text | not blank, ≤ 200 |
| `description` | text | default `''`, ≤ 5000 |
| `status` | text | `todo` · `in_progress` · `in_review` · `done`, default `todo` |
| `priority` | text | `low` · `medium` · `high`, default `medium` |
| `due_date` | date | nullable |
| `created_at` | timestamptz | UTC now |
| `updated_at` | timestamptz | set by trigger `set_tasks_updated_at` on every update |

### `comments`

`id`, `user_id`, `task_id → tasks (cascade)`, `content` (not blank, ≤ 2000), `created_at`.

### `activity_logs`

`id`, `user_id`, `task_id → tasks (cascade)`, `action` (≤ 400), `created_at`. Written by the API only; the UI never edits it.

### `team_members`

`id`, `user_id`, `name` (not blank, ≤ 50), `color` (`#rrggbb`, default `#7c6cff`), `created_at`.

These are **names**, not accounts. Assigning a task to "Ada" does not give anyone else access.

### `labels`

`id`, `user_id`, `name` (not blank, ≤ 50), `color` (`#rrggbb`, default `#94a3b8` in SQL; the API defaults to `#7c6cff`), `created_at`.

### `task_assignees` / `task_labels` (join tables)

| Column | Notes |
|---|---|
| `task_id` | → `tasks`, cascade |
| `member_id` / `label_id` | → `team_members` / `labels`, cascade |
| `user_id` | owner (must match both sides — enforced by RLS) |
| `created_at` | |

Primary key is `(task_id, member_id)` / `(task_id, label_id)`, so a pair cannot be linked twice.

---

## Constraints

Two kinds:

1. **Inline** (on `create table`): non-blank text, status/priority enums.
2. **Named, `NOT VALID`** (added with `alter table`): lengths and hex colours.

```sql
alter table public.tasks drop constraint if exists tasks_title_length;
alter table public.tasks add constraint tasks_title_length check (char_length(title) <= 200) not valid;
```

### Why `NOT VALID`?

`NOT VALID` enforces the rule for every **new** insert/update but does not scan existing rows. Old data that broke a new rule will not make the script fail. To check old rows later:

```sql
alter table public.tasks validate constraint tasks_title_length;
```

### Why repeat the limits in the database?

Defence in depth. The API validates first (with friendly messages); the database is the last line if someone bypasses the API with the public anon key. A violation that reaches Postgres becomes `400` (code `23514`).

---

## Row Level Security

RLS is **enabled on all seven tables**. Each table has exactly one policy named `<table>_owner`:

```sql
create policy "tasks_owner" on public.tasks
for all to authenticated
using      (user_id = (select auth.uid()) and (select public.is_real_user()))
with check (user_id = (select auth.uid()) and (select public.is_real_user()));
```

- `using` decides which existing rows you can **see, update or delete**.
- `with check` decides which rows you may **write**.
- `to authenticated` means the `anon` role matches no policy at all.

### Cross-ownership checks

Tables that point at another user-owned row also check that row belongs to you:

| Table | Extra `with check` |
|---|---|
| `comments`, `activity_logs` | the `task_id` is your task |
| `task_assignees` | the task **and** the `member_id` are yours |
| `task_labels` | the task **and** the `label_id` are yours |

Without these, user A could insert a comment row with `user_id = A` pointing at user B's task id.

### `is_real_user()`

```sql
create or replace function public.is_real_user()
returns boolean language sql stable set search_path = ''
as $$ select coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) is false $$;
```

Refuses anonymous (guest) sessions at the database level, even if anonymous sign-ins were switched back on by mistake.

### Why `(select auth.uid())` instead of `auth.uid()`?

Wrapping it in a sub-select lets Postgres evaluate it **once per query** instead of once per row. Supabase's performance advisor recommends this.

### Why `set search_path = ''` on functions?

A function without a pinned `search_path` could be tricked into calling a same-named object in another schema. Supabase's linter flags this as `function_search_path_mutable`. All objects inside are schema-qualified (`public.`, `auth.`).

### `revoke all ... from anon`

Belt and braces: even without policies, the `anon` role has no table privileges.

---

## Indexes

| Index | Serves |
|---|---|
| `idx_tasks_user_status (user_id, status)` | RLS filter + board load |
| `idx_comments_task (task_id, created_at desc)` | task drawer comments |
| `idx_activity_task (task_id, created_at desc)` | task drawer activity |
| `idx_*_user (user_id)` on comments, activity_logs, team_members, labels, task_assignees, task_labels | RLS filters |
| `idx_task_assignees_member`, `idx_task_labels_label` | cascade deletes and reverse lookups |

---

## Making a Schema Change

1. Edit `supabase/schema.sql`, keeping it re-runnable (`if not exists`, `drop ... if exists` before `create`).
2. Run the **whole file** in Supabase → SQL Editor. Check for errors.
3. Run Supabase → **Advisors** (security + performance) and fix new warnings.
4. Update the API service mapping and validation (and the client's `LIMITS` if a limit changed).
5. Update this document.

### Checklist for a new table

- [ ] `user_id uuid not null references auth.users(id) on delete cascade`
- [ ] `alter table ... enable row level security`
- [ ] `<table>_owner` policy with `is_real_user()` and, for every foreign key to a user-owned table, an `exists` ownership check
- [ ] Added to the `revoke all ... from anon` list
- [ ] Index on `user_id` (and on any foreign key used for lookups)
- [ ] Length / format constraints matching the API validator

---

## Useful queries (SQL Editor)

```sql
-- Which tables have RLS on?
select relname, relrowsecurity from pg_class
where relnamespace = 'public'::regnamespace and relkind = 'r';

-- All policies
select tablename, policyname, cmd, roles from pg_policies where schemaname = 'public';

-- Row counts per user
select user_id, count(*) from public.tasks group by user_id;
```
