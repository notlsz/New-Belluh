-- What a kiss sounds like (docs/kiss-song.md): the country it was in, which is what the song that begins with it is made of. And trying Belluh out (docs/try.md): two people somebody
-- made up are gone a day later if nobody deleted them, and whoever is trying it may see both phones say "now" without waiting for the evening.
alter table public.kisses add column if not exists place text check (place ~ '^[A-Z]{2}$');

create or replace function public.kiss_json(k public.kisses) returns jsonb language sql immutable set search_path = public as $$
  select jsonb_build_object('id', k.id, 'day', k.day, 'at', word_ms(k.at), 'line', k.line, 'late', k.late, 'paid', k.paid, 'owner', k.owner, 'place', k.place);
$$;

-- One more thing to say about a kiss. The one without it has to go first: with both there, a call that leaves the place out would fit either.
drop function if exists public.kiss_keep(uuid, date, text, bigint, text, integer, integer, uuid);
create or replace function public.kiss_keep(p_id uuid, p_day date, p_tz text, p_at bigint, p_line text, p_ms integer, p_act integer, p_partner uuid, p_place text default null) returns jsonb language plpgsql security definer set search_path = public, auth as $$
declare v_me uuid := auth.uid(); v_them uuid := word_them(p_partner); v_at timestamptz := least(now(), greatest(now() - interval '400 days', to_timestamp(coalesce(p_at, 0) / 1000.0))); v_call timestamptz; v_paid integer := 0; n integer; r record;
begin
  if v_me is null then raise exception 'not signed in'; end if; if p_day > (now() at time zone p_tz)::date then raise exception 'not yet'; end if;
  if (select count(*) from kisses where owner = v_me and at > now() - interval '1 day') >= 300 then return jsonb_build_object('many', true); end if;
  if v_them is not null then select c.told_at into v_call from kiss_calls c where c.a = least(v_me, v_them) and c.b = greatest(v_me, v_them) and c.day = p_day and c.told_at <= v_at and not c.hush;
    if exists (select 1 from kisses k where k.owner in (v_me, v_them) and k.day = p_day and k.at >= v_call) then v_call := null; end if; end if;
  insert into kisses (id, owner, day, at, line, ms, act, late, place) values (p_id, v_me, p_day, v_at, p_line, p_ms, p_act, extract(epoch from v_at - v_call)::integer, case when p_place ~ '^[A-Z]{2}$' then p_place end) on conflict do nothing; get diagnostics n = row_count;
  if n > 0 and v_them is not null and v_at > now() - interval '1 day' then
    for r in select * from (select o.*, row_number() over (partition by o.who order by o.at) k from kiss_owed(v_me, v_them) o) q where q.k <= greatest(1, p_ms / 1000) loop
      if r.kind = 'slip' then update slips set plea = 2 where id in (select slip_same(r.ref::uuid, v_me));
      elsif r.kind = 'draw' then insert into kiss_paid (artist, day) values (split_part(r.ref, '/', 1)::uuid, split_part(r.ref, '/', 2)::date) on conflict (artist, day) do update set at = now();
      else update jinx set paid_at = now() where user_id = split_part(r.ref, '/', 1)::uuid and day = split_part(r.ref, '/', 2)::date; end if; v_paid := v_paid + 1;
    end loop;
    update kisses set paid = v_paid where id = p_id;
  end if;
  return public.kiss_day(p_day, p_partner) || jsonb_build_object('paid', v_paid);
end $$;
revoke all on function public.kiss_keep(uuid, date, text, bigint, text, integer, integer, uuid, text) from public, anon;
grant execute on function public.kiss_keep(uuid, date, text, bigint, text, integer, integer, uuid, text) to authenticated;

/* Somebody who's only trying it out: a guest whose account says so, from the page that made it (src/lib/try.ts) */
create or replace function public.is_trying(p_user uuid) returns boolean language sql stable security definer set search_path = public, auth as $$
  select coalesce((select u.is_anonymous and u.raw_user_meta_data ->> 'trying' = 'true' from auth.users u where u.id = p_user), false);
$$;
/* "Now.", when whoever's trying it wants to see it. Only between two who were both made up for that. */
create or replace function public.try_now(p_day date, p_partner uuid) returns boolean language plpgsql security definer set search_path = public, auth as $$
declare v_me uuid := auth.uid(); v_them uuid := word_them(p_partner);
begin
  if v_me is null then raise exception 'not signed in'; end if;
  if v_them is null or not is_trying(v_me) or not is_trying(v_them) or p_day not between (now() at time zone 'utc')::date - 1 and (now() at time zone 'utc')::date + 1 then return false; end if;
  insert into kiss_calls (a, b, day, at, told_at) values (least(v_me, v_them), greatest(v_me, v_them), p_day, now(), now()) on conflict (a, b, day) do update set at = now(), told_at = now(), hush = false; return true;
end $$;
revoke all on function public.is_trying(uuid) from public, anon, authenticated; revoke all on function public.try_now(date, uuid) from public, anon;
grant execute on function public.is_trying(uuid) to service_role; grant execute on function public.try_now(date, uuid) to authenticated;

-- The same sweep as before (20261225020000_names_kept.sql), and whoever was made up for trying it out goes after a day, whatever they've left. Tables from before this folder don't
-- all go along with the account, so theirs go first.
create or replace function public.sweep_guests(p_max integer default 200) returns integer
language plpgsql security definer set search_path = public, auth as $$
declare v_ids uuid[]; v_try uuid[];
begin
  select array_agg(x.id) into v_try from (select u.id from auth.users u where u.is_anonymous and u.raw_user_meta_data ->> 'trying' = 'true' and u.created_at < now() - interval '1 day' order by u.created_at limit p_max) x;
  if v_try is not null then
    delete from public.journal_entries where user_id = any(v_try);
    delete from public.partner_connections where user_id = any(v_try) or partner_id = any(v_try);
    if to_regclass('public.conflict_logs') is not null then execute 'delete from public.conflict_logs where user_id::text = any($1::text[])' using v_try; end if;
  end if;
  select array_agg(x.id) into v_ids from (
    select u.id from auth.users u
    where u.is_anonymous and u.created_at < now() - interval '30 days'
      and not exists (select 1 from auth.sessions s where s.user_id = u.id and s.updated_at > now() - interval '30 days')
      and not exists (select 1 from public.journal_entries e where e.user_id = u.id)
      and not exists (select 1 from public.partner_connections c where u.id in (c.user_id, c.partner_id))
      and not exists (select 1 from public.occasions o where o.user_id = u.id)
      and not exists (select 1 from public.agent_messages m where m.user_id = u.id and m.role = 'user')
    order by u.created_at limit p_max) x;
  v_ids := coalesce(v_ids, '{}') || coalesce(v_try, '{}');
  if array_length(v_ids, 1) is null then return 0; end if;
  if to_regclass('public.analytics_events') is not null then execute 'delete from public.analytics_events where user_id::text = any($1::text[])' using v_ids; end if;
  delete from public.profiles where id = any(v_ids);
  delete from auth.users where id = any(v_ids);
  return array_length(v_ids, 1);
end $$;
revoke all on function public.sweep_guests(integer) from public, anon, authenticated;
grant execute on function public.sweep_guests(integer) to service_role;
