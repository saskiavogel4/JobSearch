-- Free trial: 7 days from sign-up. Users can read it but never change it themselves.
alter table public.profiles add column if not exists trial_ends_at timestamptz not null default (now() + interval '7 days');
update public.profiles p set trial_ends_at = u.created_at + interval '7 days'
  from auth.users u where u.id = p.id;

-- Column-level privileges: users may only edit their own preference columns.
revoke insert, update on public.profiles from anon, authenticated;
grant insert (id, full_name, prefs, theme, notify_daily) on public.profiles to authenticated;
grant update (full_name, prefs, theme, notify_daily) on public.profiles to authenticated;

-- Let users see their own AI usage (for the "x of 7 left today" counter). Writes stay server-only.
create policy "own usage: select" on public.ai_usage for select to authenticated
  using ((select auth.uid()) = user_id);
