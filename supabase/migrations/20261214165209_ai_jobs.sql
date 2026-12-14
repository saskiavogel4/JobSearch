-- AI drafts run in a background function (they can take longer than a normal web request).
-- The function writes the result here; the app polls its own rows. Writes are server-only.
create table if not exists public.ai_jobs (
  id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  application_id uuid references public.applications (id) on delete cascade,
  task text not null,
  status text not null default 'pending' check (status in ('pending', 'done', 'error')),
  result text,
  error text,
  created_at timestamptz not null default now()
);
create index if not exists ai_jobs_user_id_idx on public.ai_jobs (user_id);
create index if not exists ai_jobs_application_id_idx on public.ai_jobs (application_id);
alter table public.ai_jobs enable row level security;
create policy "own ai jobs: select" on public.ai_jobs for select to authenticated
  using ((select auth.uid()) = user_id);
