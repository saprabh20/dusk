-- np-task-board schema.
-- Safe to run more than once: it creates what is missing and replaces policies/constraints in place.
-- Run it in Supabase → SQL Editor.

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

-- Pinned search_path prevents search-path hijacking (Supabase linter: function_search_path_mutable).
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(trim(title)) > 0),
  description text default '',
  status text not null default 'todo' check (status in ('todo', 'in_progress', 'in_review', 'done')),
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high')),
  due_date date,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  task_id uuid not null references public.tasks(id) on delete cascade,
  content text not null check (char_length(trim(content)) > 0),
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  task_id uuid not null references public.tasks(id) on delete cascade,
  action text not null,
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.team_members (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) > 0),
  color text not null default '#7c6cff',
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.task_assignees (
  task_id uuid not null references public.tasks(id) on delete cascade,
  member_id uuid not null references public.team_members(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default timezone('utc', now()),
  primary key (task_id, member_id)
);

create table if not exists public.labels (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) > 0),
  color text not null default '#94a3b8',
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.task_labels (
  task_id uuid not null references public.tasks(id) on delete cascade,
  label_id uuid not null references public.labels(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default timezone('utc', now()),
  primary key (task_id, label_id)
);

-- ---------------------------------------------------------------------------
-- Size and format limits (defence in depth: the API validates these too).
-- NOT VALID keeps existing rows untouched while enforcing the rule for new writes.
-- ---------------------------------------------------------------------------

alter table public.tasks drop constraint if exists tasks_title_length;
alter table public.tasks add constraint tasks_title_length check (char_length(title) <= 200) not valid;
alter table public.tasks drop constraint if exists tasks_description_length;
alter table public.tasks add constraint tasks_description_length check (char_length(description) <= 5000) not valid;
alter table public.comments drop constraint if exists comments_content_length;
alter table public.comments add constraint comments_content_length check (char_length(content) <= 2000) not valid;
alter table public.activity_logs drop constraint if exists activity_logs_action_length;
alter table public.activity_logs add constraint activity_logs_action_length check (char_length(action) <= 400) not valid;
alter table public.team_members drop constraint if exists team_members_name_length;
alter table public.team_members add constraint team_members_name_length check (char_length(name) <= 50) not valid;
alter table public.team_members drop constraint if exists team_members_color_hex;
alter table public.team_members add constraint team_members_color_hex check (color ~* '^#[0-9a-f]{6}$') not valid;
alter table public.labels drop constraint if exists labels_name_length;
alter table public.labels add constraint labels_name_length check (char_length(name) <= 50) not valid;
alter table public.labels drop constraint if exists labels_color_hex;
alter table public.labels add constraint labels_color_hex check (color ~* '^#[0-9a-f]{6}$') not valid;

drop trigger if exists set_tasks_updated_at on public.tasks;
create trigger set_tasks_updated_at
before update on public.tasks
for each row
execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- Every row belongs to one signed-in (non-anonymous) user, and rows that point at
-- another row (comment → task, assignee → member, …) may only point at rows that
-- belong to the same user. This stops one account attaching data to another's tasks.
-- `(select auth.uid())` is evaluated once per query instead of once per row.
-- ---------------------------------------------------------------------------

alter table public.tasks enable row level security;
alter table public.comments enable row level security;
alter table public.activity_logs enable row level security;
alter table public.team_members enable row level security;
alter table public.task_assignees enable row level security;
alter table public.labels enable row level security;
alter table public.task_labels enable row level security;

-- Old, looser policies from the first version of this schema.
drop policy if exists "tasks_user_policy" on public.tasks;
drop policy if exists "comments_user_policy" on public.comments;
drop policy if exists "activity_logs_user_policy" on public.activity_logs;
drop policy if exists "team_members_user_policy" on public.team_members;
drop policy if exists "task_assignees_user_policy" on public.task_assignees;
drop policy if exists "labels_user_policy" on public.labels;
drop policy if exists "task_labels_user_policy" on public.task_labels;

-- Signed in with a real account (OAuth / email), not an anonymous guest session.
create or replace function public.is_real_user()
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) is false
$$;

drop policy if exists "tasks_owner" on public.tasks;
create policy "tasks_owner" on public.tasks
for all to authenticated
using (user_id = (select auth.uid()) and (select public.is_real_user()))
with check (user_id = (select auth.uid()) and (select public.is_real_user()));

drop policy if exists "team_members_owner" on public.team_members;
create policy "team_members_owner" on public.team_members
for all to authenticated
using (user_id = (select auth.uid()) and (select public.is_real_user()))
with check (user_id = (select auth.uid()) and (select public.is_real_user()));

drop policy if exists "labels_owner" on public.labels;
create policy "labels_owner" on public.labels
for all to authenticated
using (user_id = (select auth.uid()) and (select public.is_real_user()))
with check (user_id = (select auth.uid()) and (select public.is_real_user()));

drop policy if exists "comments_owner" on public.comments;
create policy "comments_owner" on public.comments
for all to authenticated
using (user_id = (select auth.uid()) and (select public.is_real_user()))
with check (
  user_id = (select auth.uid())
  and (select public.is_real_user())
  and exists (select 1 from public.tasks t where t.id = task_id and t.user_id = (select auth.uid()))
);

drop policy if exists "activity_logs_owner" on public.activity_logs;
create policy "activity_logs_owner" on public.activity_logs
for all to authenticated
using (user_id = (select auth.uid()) and (select public.is_real_user()))
with check (
  user_id = (select auth.uid())
  and (select public.is_real_user())
  and exists (select 1 from public.tasks t where t.id = task_id and t.user_id = (select auth.uid()))
);

drop policy if exists "task_assignees_owner" on public.task_assignees;
create policy "task_assignees_owner" on public.task_assignees
for all to authenticated
using (user_id = (select auth.uid()) and (select public.is_real_user()))
with check (
  user_id = (select auth.uid())
  and (select public.is_real_user())
  and exists (select 1 from public.tasks t where t.id = task_id and t.user_id = (select auth.uid()))
  and exists (select 1 from public.team_members m where m.id = member_id and m.user_id = (select auth.uid()))
);

drop policy if exists "task_labels_owner" on public.task_labels;
create policy "task_labels_owner" on public.task_labels
for all to authenticated
using (user_id = (select auth.uid()) and (select public.is_real_user()))
with check (
  user_id = (select auth.uid())
  and (select public.is_real_user())
  and exists (select 1 from public.tasks t where t.id = task_id and t.user_id = (select auth.uid()))
  and exists (select 1 from public.labels l where l.id = label_id and l.user_id = (select auth.uid()))
);

-- Anonymous (logged-out) requests get no access at all.
revoke all on public.tasks, public.comments, public.activity_logs, public.team_members,
  public.task_assignees, public.labels, public.task_labels from anon;

-- ---------------------------------------------------------------------------
-- Indexes (including the user_id columns every policy filters on)
-- ---------------------------------------------------------------------------

create index if not exists idx_tasks_user_status on public.tasks(user_id, status);
create index if not exists idx_comments_task on public.comments(task_id, created_at desc);
create index if not exists idx_comments_user on public.comments(user_id);
create index if not exists idx_activity_task on public.activity_logs(task_id, created_at desc);
create index if not exists idx_activity_user on public.activity_logs(user_id);
create index if not exists idx_team_members_user on public.team_members(user_id);
create index if not exists idx_labels_user on public.labels(user_id);
create index if not exists idx_task_assignees_member on public.task_assignees(member_id);
create index if not exists idx_task_assignees_user on public.task_assignees(user_id);
create index if not exists idx_task_labels_label on public.task_labels(label_id);
create index if not exists idx_task_labels_user on public.task_labels(user_id);
