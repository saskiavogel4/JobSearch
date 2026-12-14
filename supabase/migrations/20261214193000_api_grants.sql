-- This project doesn't give the API roles table access by default, so every table needs explicit grants.
-- Row level security still decides which rows each user can touch; these grants only open the doors
-- the policies already describe. Column-limited grants from earlier migrations stay as they are.

-- Signed-in users (the browser)
grant select on public.profiles to authenticated;  -- insert/update are column-limited (demo_trial migration)
grant select, insert, update, delete on public.documents to authenticated;
grant select, insert, update, delete on public.applications to authenticated;
grant select, insert, update, delete on public.push_subscriptions to authenticated;
grant select on public.ai_jobs, public.ai_usage, public.agent_runs, public.agent_settings to authenticated;
grant select, delete on public.agent_events to authenticated;  -- update is read_at only (agents migration)
grant select, delete on public.scouted_jobs to authenticated;

-- Server functions (service role key, bypasses row level security)
grant select, insert, update, delete on all tables in schema public to service_role;
grant execute on function public.bump_ai_usage(uuid, integer) to service_role;

-- Visitors who aren't signed in get nothing.
revoke all on all tables in schema public from anon;
