-- The orchestrator's log of each run: the messages the agents sent each other.
create table if not exists public.agent_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  messages jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists agent_runs_user_created on public.agent_runs (user_id, created_at desc);
alter table public.agent_runs enable row level security;
create policy "own agent runs: select" on public.agent_runs for select to authenticated using ((select auth.uid()) = user_id);
