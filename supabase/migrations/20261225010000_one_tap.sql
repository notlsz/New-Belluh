-- In with one tap (docs/one-tap.md). Supabase calls it an anonymous sign-in: an account this browser holds and nothing else opens,
-- until they give it an email or a Google account. Here it's called a guest. The rules on what they may read and write are the ones
-- everybody has; this is what differs.

-- They haven't given an email, and somebody who was invited hasn't said a word yet
do $$ declare c text; begin
  foreach c in array array['email', 'full_name', 'partner_name', 'avatar_url'] loop
    if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'profiles' and column_name = c and is_nullable = 'NO') then
      execute format('alter table public.profiles alter column %I drop not null', c);
    end if;
  end loop;
end $$;

create or replace function public.is_guest(p_user uuid) returns boolean
language sql stable security definer set search_path = public, auth as $$
  select coalesce((select u.is_anonymous from auth.users u where u.id = p_user), false);
$$;
revoke all on function public.is_guest(uuid) from public, anon, authenticated;
grant execute on function public.is_guest(uuid) to service_role;

-- "I'm in", said by someone who has typed nothing: until they say otherwise they're called what their partner calls them
create or replace function public.accept_partner_invite(p_token text) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_me uuid := auth.uid();
  v_inv public.partner_invites%rowtype;
begin
  if v_me is null then raise exception 'not signed in'; end if;
  select * into v_inv from public.partner_invites where token = p_token for update;
  if not found or v_inv.expires_at < now() then raise exception 'invite not found or expired'; end if;
  if v_inv.inviter = v_me then raise exception 'cannot accept your own invite'; end if;
  if v_inv.used_by is not null and v_inv.used_by <> v_me then raise exception 'invite already used'; end if;

  if public.is_guest(v_me) then
    insert into public.profiles (id, full_name) values (v_me, (select nullif(trim(p.partner_name), '') from public.profiles p where p.id = v_inv.inviter))
    on conflict (id) do update set full_name = coalesce(nullif(trim(public.profiles.full_name), ''), excluded.full_name);
  end if;

  -- Both people chose this: the inviter made the link, the invitee opened it while signed in
  update public.partner_connections set status = 'connected'
   where (user_id = v_inv.inviter and partner_id = v_me) or (user_id = v_me and partner_id = v_inv.inviter);
  if not found then
    insert into public.partner_connections (user_id, partner_id, status) values (v_inv.inviter, v_me, 'connected');
  end if;
  update public.partner_invites set used_by = v_me, used_at = now() where token = p_token;
  return v_inv.inviter;
end $$;
revoke all on function public.accept_partner_invite(text) from public, anon;
grant execute on function public.accept_partner_invite(text) to authenticated;

-- Whether an email has a Belluh is not for anyone who taps a button to look up
create or replace function public.find_user_by_email(p_email text) returns uuid
language sql stable security definer set search_path = public, auth as $$
  select u.id from auth.users u
  join public.profiles p on p.id = u.id
  where auth.uid() is not null and not public.is_guest(auth.uid())
    and length(trim(coalesce(p_email, ''))) between 3 and 254
    and lower(u.email) = lower(trim(p_email))
    and u.email_confirmed_at is not null
  order by u.created_at
  limit 1;
$$;
revoke all on function public.find_user_by_email(text) from public, anon;
grant execute on function public.find_user_by_email(text) to authenticated;

-- Bella answers a guest as she answers anyone, for a good evening's talk an hour. All guests together get a quarter of what there is, so
-- a crowd of made-up ones can never leave a couple without her, or run up a bill.
create or replace function public.ai_take_call(p_user uuid, p_limit integer, p_kind text default 'proxy', p_global_limit integer default 3000)
returns boolean language plpgsql security definer set search_path = public as $$
declare v_mine integer; v_all integer; v_guests integer := 0; v_guest boolean := public.is_guest(p_user);
begin
  insert into public.ai_usage (user_id, kind, hour, calls) values (p_user, p_kind, date_trunc('hour', now()), 1)
  on conflict (user_id, kind, hour) do update set calls = public.ai_usage.calls + 1
  returning calls into v_mine;
  insert into public.ai_usage_global (kind, hour, calls) values (p_kind, date_trunc('hour', now()), 1)
  on conflict (kind, hour) do update set calls = public.ai_usage_global.calls + 1
  returning calls into v_all;
  if v_guest then
    insert into public.ai_usage_global (kind, hour, calls) values (p_kind || ':guests', date_trunc('hour', now()), 1)
    on conflict (kind, hour) do update set calls = public.ai_usage_global.calls + 1
    returning calls into v_guests;
  end if;
  return v_mine <= (case when v_guest then least(p_limit, 30) else p_limit end) and v_all <= p_global_limit and v_guests <= p_global_limit / 4;
end $$;
revoke all on function public.ai_take_call(uuid, integer, text, integer) from public, anon, authenticated;
grant execute on function public.ai_take_call(uuid, integer, text, integer) to service_role;

-- Came in with a tap, wrote nothing, joined nobody, and hasn't been back for thirty days: there's nothing to keep. Anyone who left a
-- single line is never touched.
create or replace function public.sweep_guests(p_max integer default 200) returns integer
language plpgsql security definer set search_path = public, auth as $$
declare v_ids uuid[];
begin
  select array_agg(x.id) into v_ids from (
    select u.id from auth.users u
    where u.is_anonymous and u.created_at < now() - interval '30 days'
      and not exists (select 1 from auth.sessions s where s.user_id = u.id and s.updated_at > now() - interval '30 days')
      and not exists (select 1 from public.journal_entries e where e.user_id = u.id)
      and not exists (select 1 from public.partner_connections c where u.id in (c.user_id, c.partner_id))
      and not exists (select 1 from public.occasions o where o.user_id = u.id)
      and not exists (select 1 from public.agent_messages m where m.user_id = u.id and m.role = 'user')
    order by u.created_at limit p_max) x;
  if v_ids is null then return 0; end if;
  if to_regclass('public.analytics_events') is not null then execute 'delete from public.analytics_events where user_id = any($1)' using v_ids; end if;
  delete from public.profiles where id = any(v_ids);
  delete from auth.users where id = any(v_ids);
  return array_length(v_ids, 1);
end $$;
revoke all on function public.sweep_guests(integer) from public, anon, authenticated;
grant execute on function public.sweep_guests(integer) to service_role;
