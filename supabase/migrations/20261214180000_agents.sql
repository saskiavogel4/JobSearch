-- Background agents: per-user on/off switches, an inbox of agent findings, and jobs found by Scout.
-- Agents run server-side with the service role; users can only read and tidy their own rows.

create table if not exists public.agent_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  enabled jsonb not null default '{}'::jsonb,
  last_run_at timestamptz,
  updated_at timestamptz not null default now()
);
alter table public.agent_settings enable row level security;
create policy "own agent settings: select" on public.agent_settings for select to authenticated using ((select auth.uid()) = user_id);
create policy "own agent settings: insert" on public.agent_settings for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "own agent settings: update" on public.agent_settings for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
-- Users may change their switches, not the run timestamp (used for rate limiting).
revoke update on public.agent_settings from authenticated;
grant update (enabled, updated_at) on public.agent_settings to authenticated;

create table if not exists public.agent_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  agent text not null,
  kind text not null default 'info',
  title text not null,
  body text,
  application_id uuid references public.applications(id) on delete cascade,
  data jsonb,
  dedupe_key text,
  read_at timestamptz,
  created_at timestamptz not null default now(),
  unique (user_id, dedupe_key)
);
create index if not exists agent_events_user_created on public.agent_events (user_id, created_at desc);
create index if not exists agent_events_application on public.agent_events (application_id);
alter table public.agent_events enable row level security;
create policy "own agent events: select" on public.agent_events for select to authenticated using ((select auth.uid()) = user_id);
create policy "own agent events: update" on public.agent_events for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own agent events: delete" on public.agent_events for delete to authenticated using ((select auth.uid()) = user_id);
revoke update on public.agent_events from authenticated;
grant update (read_at) on public.agent_events to authenticated;

create table if not exists public.scouted_jobs (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null,
  source text not null,
  job jsonb not null,
  found_at timestamptz not null default now(),
  primary key (user_id, id)
);
create index if not exists scouted_jobs_user_found on public.scouted_jobs (user_id, found_at desc);
alter table public.scouted_jobs enable row level security;
create policy "own scouted jobs: select" on public.scouted_jobs for select to authenticated using ((select auth.uid()) = user_id);
create policy "own scouted jobs: delete" on public.scouted_jobs for delete to authenticated using ((select auth.uid()) = user_id);
