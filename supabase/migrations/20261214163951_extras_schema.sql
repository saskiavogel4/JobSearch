-- Text extracted from uploaded documents (used for match scores and AI tailoring).
alter table public.documents add column if not exists parsed_text text;

-- Extra tracker fields: job description (for interview prep) and interview time (for calendar).
alter table public.applications add column if not exists job_description text;
alter table public.applications add column if not exists interview_at timestamptz;

-- Per-user daily AI usage, written only by server functions (service role). No client policies.
create table if not exists public.ai_usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null default current_date,
  count integer not null default 0,
  primary key (user_id, day)
);
alter table public.ai_usage enable row level security;

-- Atomic increment used by the AI function to enforce a daily limit.
create or replace function public.bump_ai_usage(p_user uuid, p_limit integer)
returns integer language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
  insert into public.ai_usage (user_id, day, count) values (p_user, current_date, 1)
  on conflict (user_id, day) do update set count = public.ai_usage.count + 1
  returning count into n;
  if n > p_limit then
    raise exception 'daily_limit_reached';
  end if;
  return n;
end;
$$;
revoke execute on function public.bump_ai_usage(uuid, integer) from public, anon, authenticated;
