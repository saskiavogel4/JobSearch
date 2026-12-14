-- Remembers which job searches the server already ran today for each user, so a paid job API
-- is asked at most once per set of preferences and at most 3 times a day. Written only by the server.
alter table public.agent_settings add column if not exists job_searches jsonb not null default '{}'::jsonb;
