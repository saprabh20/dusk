create extension if not exists "pgcrypto";

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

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
  color text not null default '#4f7cff',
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

drop trigger if exists set_tasks_updated_at on public.tasks;
create trigger set_tasks_updated_at
before update on public.tasks
for each row
execute function public.set_updated_at();

alter table public.tasks enable row level security;
alter table public.comments enable row level security;
alter table public.activity_logs enable row level security;
alter table public.team_members enable row level security;
alter table public.task_assignees enable row level security;
alter table public.labels enable row level security;
alter table public.task_labels enable row level security;

create policy "tasks_user_policy" on public.tasks
for all
using (user_id = auth.uid())
with check (user_id = auth.uid());

create policy "comments_user_policy" on public.comments
for all
using (user_id = auth.uid())
with check (user_id = auth.uid());

create policy "activity_logs_user_policy" on public.activity_logs
for all
using (user_id = auth.uid())
with check (user_id = auth.uid());

create policy "team_members_user_policy" on public.team_members
for all
using (user_id = auth.uid())
with check (user_id = auth.uid());

create policy "task_assignees_user_policy" on public.task_assignees
for all
using (user_id = auth.uid())
with check (user_id = auth.uid());

create policy "labels_user_policy" on public.labels
for all
using (user_id = auth.uid())
with check (user_id = auth.uid());

create policy "task_labels_user_policy" on public.task_labels
for all
using (user_id = auth.uid())
with check (user_id = auth.uid());

create index if not exists idx_tasks_user_status on public.tasks(user_id, status);
create index if not exists idx_comments_task on public.comments(task_id, created_at desc);
create index if not exists idx_activity_task on public.activity_logs(task_id, created_at desc);
create index if not exists idx_task_assignees_member on public.task_assignees(member_id);
create index if not exists idx_task_labels_label on public.task_labels(label_id);

