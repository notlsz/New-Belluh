-- The kiss (docs/kiss.md): every one that two thumbs on one phone have timed and drawn, what it paid for, and the moment, once a day, when both phones say
-- "now". Nobody can see a moment that's still to come, whoever gave a kiss to the museum can take it down again, and what's owed is only ever said to the two.
create table if not exists public.kisses (
  id uuid primary key,                                               -- made by the phone, so what's sent twice is there once
  owner uuid not null references auth.users(id) on delete cascade,   -- whose phone both thumbs were on
  day date not null,                                                 -- on their own calendar
  at timestamptz not null default now(),
  line text not null check (line ~ '^k1-[0-9a-z]{1,4}-[0-2]{3}-[0-9a-z]{1,3}-[0-9a-g]{4}-[0-9]{1,99}-[0-9]{1,99}$'), -- src/lib/kiss/kiss.ts
  ms integer not null check (ms between 500 and 600000),
  act smallint not null default 0 check (act between 0 and 2),       -- a kiss, a hug, a hand in the other one's
  late integer check (late >= 0),                                    -- how many seconds after both phones had said so
  paid smallint not null default 0 check (paid >= 0)
);
create index if not exists kisses_owner on public.kisses (owner, at desc);
create table if not exists public.kiss_calls (
  a uuid not null references auth.users(id) on delete cascade, b uuid not null references auth.users(id) on delete cascade, day date not null,
  at timestamptz not null, told_at timestamptz, hush boolean not null default false, -- one of them would rather not tonight; the other one isn't told
  primary key (a, b, day), check (a < b)
);
create index if not exists kiss_calls_due on public.kiss_calls (at) where told_at is null;
-- A drawing that was bought for a kiss, and a jinx that was called first, are owed like a slip is. The drawing's is a table of its own: the museum reads
-- drawings with all their columns by name (20261227020000_museum.sql), and one more would break it.
create table if not exists public.kiss_paid (artist uuid not null references auth.users(id) on delete cascade, day date not null, at timestamptz not null default now(), primary key (artist, day));
alter table public.jinx add column if not exists called_at timestamptz, add column if not exists paid_at timestamptz;

alter table public.kisses enable row level security; alter table public.kiss_calls enable row level security; alter table public.kiss_paid enable row level security;
revoke all on public.kisses, public.kiss_calls, public.kiss_paid from anon, authenticated;
-- Everyone's own copy of their data has their own rows in it (src/components/YourData.tsx); everything else goes through the functions
drop policy if exists kisses_own on public.kisses; create policy kisses_own on public.kisses for select to authenticated using (owner = auth.uid());
grant select on public.kisses to authenticated; grant select, insert, update, delete on public.kisses, public.kiss_calls, public.kiss_paid to service_role;

create or replace function public.kiss_json(k public.kisses) returns jsonb language sql immutable set search_path = public as $$
  select jsonb_build_object('id', k.id, 'day', k.day, 'at', word_ms(k.at), 'line', k.line, 'late', k.late, 'paid', k.paid, 'owner', k.owner);
$$;
/* What's still to be paid between the two of them, by whom: what somebody said, a drawing they bought for a kiss, a jinx the other one called first. What a
   slip costs is a coffee and not a kiss where these words are from (src/lib/word/where.ts): that isn't paid like this. */
create or replace function public.kiss_owed(p_me uuid, p_them uuid) returns table (who uuid, kind text, ref text, at timestamptz) language sql stable security definer set search_path = public, auth as $$
  select case when s.mine then s.owner when s.owner = p_me then p_them else p_me end, 'slip', s.id::text, s.at from slips_of(p_me, p_them) s where coalesce(s.plea, 0) = 0 and s.lang not in ('ar', 'bn', 'hi', 'id', 'ms', 'en-IN')
  union all select case when d.user_id = p_me then p_them else p_me end, 'draw', d.user_id || '/' || d.day, d.sold_at from drawings d where d.user_id in (p_me, p_them) and d.slot = 'day' and d.price = 0 and d.sold_at is not null and not d.down and not exists (select 1 from kiss_paid p where p.artist = d.user_id and p.day = d.day and p.at >= d.sold_at)
  union all select case when j.user_id = p_me then p_them else p_me end, 'jinx', j.user_id || '/' || j.day, j.called_at from jinx j where j.user_id in (p_me, p_them) and j.called_at is not null and j.paid_at is null;
$$;

/* Where the two of them stand: how many there have been, today's, the longest, what's owed, and whether both phones have said "now" today */
create or replace function public.kiss_day(p_day date, p_partner uuid) returns jsonb language plpgsql stable security definer set search_path = public, auth as $$
declare v_me uuid := auth.uid(); v_them uuid := word_them(p_partner);
begin
  if v_me is null then raise exception 'not signed in'; end if;
  return jsonb_build_object('now', word_ms(clock_timestamp()),
    'n', (select count(*) from kisses k where k.owner in (v_me, v_them)), 'best', (select max(k.ms) from kisses k where k.owner in (v_me, v_them)),
    'today', (select coalesce(jsonb_agg(kiss_json(row(x.*)::kisses) order by x.at desc), '[]'::jsonb) from (select * from kisses k where k.owner in (v_me, v_them) and k.day = p_day order by k.at desc limit 20) x),
    'call', (select word_ms(c.told_at) from kiss_calls c where v_them is not null and c.a = least(v_me, v_them) and c.b = greatest(v_me, v_them) and c.day = p_day and c.told_at is not null and not c.hush),
    'owed', case when v_them is null then jsonb_build_object('me', 0, 'them', 0) else (select jsonb_build_object('me', count(*) filter (where o.who = v_me), 'them', count(*) filter (where o.who = v_them)) from kiss_owed(v_me, v_them) o) end);
end $$;

/* One more. It pays for as many as it lasted seconds, on both sides, the oldest first. `p_at`: when it was, for one that had to wait for a connection or came
   along from before there was a Belluh. */
create or replace function public.kiss_keep(p_id uuid, p_day date, p_tz text, p_at bigint, p_line text, p_ms integer, p_act integer, p_partner uuid) returns jsonb language plpgsql security definer set search_path = public, auth as $$
declare v_me uuid := auth.uid(); v_them uuid := word_them(p_partner); v_at timestamptz := least(now(), greatest(now() - interval '400 days', to_timestamp(coalesce(p_at, 0) / 1000.0))); v_call timestamptz; v_paid integer := 0; n integer; r record;
begin
  if v_me is null then raise exception 'not signed in'; end if; if p_day > (now() at time zone p_tz)::date then raise exception 'not yet'; end if;
  if (select count(*) from kisses where owner = v_me and at > now() - interval '1 day') >= 300 then return jsonb_build_object('many', true); end if;
  if v_them is not null then select c.told_at into v_call from kiss_calls c where c.a = least(v_me, v_them) and c.b = greatest(v_me, v_them) and c.day = p_day and c.told_at <= v_at and not c.hush;
    if exists (select 1 from kisses k where k.owner in (v_me, v_them) and k.day = p_day and k.at >= v_call) then v_call := null; end if; end if;
  insert into kisses (id, owner, day, at, line, ms, act, late) values (p_id, v_me, p_day, v_at, p_line, p_ms, p_act, extract(epoch from v_at - v_call)::integer) on conflict do nothing; get diagnostics n = row_count;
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

/* All of them, newest first, and one of them taken down by either */
create or replace function public.kisses_all(p_partner uuid, p_before bigint, p_n integer) returns jsonb language plpgsql stable security definer set search_path = public, auth as $$
declare v_me uuid := auth.uid(); v_them uuid := word_them(p_partner);
begin
  if v_me is null then raise exception 'not signed in'; end if;
  return (select coalesce(jsonb_agg(kiss_json(row(x.*)::kisses) order by x.at desc), '[]'::jsonb) from (select * from kisses k where k.owner in (v_me, v_them) and (p_before is null or k.at < to_timestamp(p_before / 1000.0)) order by k.at desc limit least(greatest(p_n, 1), 400)) x);
end $$;
create or replace function public.kiss_drop(p_id uuid) returns boolean language plpgsql security definer set search_path = public, auth as $$
declare v_me uuid := auth.uid();
begin if v_me is null then raise exception 'not signed in'; end if; delete from kisses where id = p_id and (owner = v_me or public.are_partners(v_me, owner)); return found; end $$;
/* Not tonight. Nobody's told why, or that it was said. */
create or replace function public.kiss_hush(p_day date, p_partner uuid) returns boolean language plpgsql security definer set search_path = public, auth as $$
declare v_me uuid := auth.uid(); v_them uuid := word_them(p_partner);
begin
  if v_me is null then raise exception 'not signed in'; end if; if v_them is null or p_day not between (now() at time zone 'utc')::date - 1 and (now() at time zone 'utc')::date + 1 then return false; end if;
  insert into kiss_calls (a, b, day, at, hush) values (least(v_me, v_them), greatest(v_me, v_them), p_day, now(), true) on conflict (a, b, day) do update set hush = true; return true;
end $$;
/* Jinx: whoever calls it first is owed one. Once both have played, once a day, and only if they agreed on something. */
create or replace function public.jinx_call(p_day date, p_partner uuid) returns jsonb language plpgsql security definer set search_path = public, auth as $$
declare v_me uuid := auth.uid(); v_them uuid := word_them(p_partner); m jinx; o jinx;
begin
  if v_me is null then raise exception 'not signed in'; end if; if v_them is null then return null; end if;
  -- One of them at a time, always the same one first, so two thumbs at once can't both win
  perform 1 from jinx where user_id in (v_me, v_them) and day = p_day order by user_id for update; select * into m from jinx where user_id = v_me and day = p_day; select * into o from jinx where user_id = v_them and day = p_day;
  if m.user_id is not null and o.user_id is not null and m.called_at is null and o.called_at is null and m.picks && o.picks and exists (select 1 from generate_subscripts(m.picks, 1) i where m.picks[i] = o.picks[i]) then update jinx set called_at = now() where user_id = v_me and day = p_day; return jsonb_build_object('by', 'me', 'won', true); end if;
  return jsonb_build_object('by', case when m.called_at is not null then 'me' when o.called_at is not null then 'them' end, 'won', false);
end $$;
create or replace function public.jinx_day(p_day date, p_partner uuid) returns jsonb language plpgsql stable security definer set search_path = public, auth as $$
declare v_me uuid := auth.uid(); m jinx; o jinx; v_run integer := 0; v_at date := p_day;
begin
  if v_me is null then raise exception 'not signed in'; end if;
  select * into m from jinx where user_id = v_me and day = p_day;
  if p_partner is not null and public.are_partners(v_me, p_partner) then
    select * into o from jinx where user_id = p_partner and day = p_day;
    if m.user_id is null or o.user_id is null then v_at := p_day - 1; end if;
    while v_run < 400 and exists (select 1 from jinx a join jinx b on b.day = a.day and b.user_id = p_partner where a.user_id = v_me and a.day = v_at) loop v_run := v_run + 1; v_at := v_at - 1; end loop;
  end if;
  return jsonb_build_object('mine', m.picks, 'played', o.user_id is not null, 'theirs', case when m.user_id is not null then o.picks end, 'run', v_run, 'called', case when m.user_id is null or o.user_id is null then null when m.called_at is not null then 'me' when o.called_at is not null then 'them' end);
end $$;

/* The moment, once a day. First, whoever has none yet for today is given one, somewhere between half past five and half past nine in the evening, on weekends from
   half past ten in the morning, on the evening of a date an hour or two into it, and on December 31 a few minutes before midnight, whatever else there was that day; then everybody whose moment has come is handed back, once. Only two whose clocks agree: apart, it keeps until they aren't. Not for
   whoever asked for quiet, not when there's been one already, and once a week for two who haven't answered the last five. */
create or replace function public.kiss_due(p_now timestamptz default now()) returns table (a uuid, b uuid, day date) language plpgsql security definer set search_path = public, auth as $$
begin
  insert into kiss_calls (a, b, day, at)
  select p.a, p.b, p.d, case when to_char(p.d, 'MM-DD') = '12-31' then p.d0 + interval '23 hours 54 minutes' else coalesce((select n.starts_at + interval '55 minutes' + random() * interval '75 minutes' from date_nights n where n.status = 'on' and not n.apart and ((n.user_a = p.a and n.user_b = p.b) or (n.user_a = p.b and n.user_b = p.a)) and (n.starts_at at time zone p.tz)::date = p.d and n.starts_at > p_now - interval '45 minutes' order by n.starts_at limit 1),
    p.d0 + greatest(p.from_s, extract(epoch from p.t) + 420) * interval '1 second' + random() * (77400 - greatest(p.from_s, extract(epoch from p.t) + 420)) * interval '1 second') end
  from (
    select x.a, x.b, x.tz, (p_now at time zone x.tz)::date as d, (p_now at time zone x.tz)::time as t, ((p_now at time zone x.tz)::date::timestamp at time zone x.tz) as d0, case when extract(isodow from (p_now at time zone x.tz)) >= 6 then 37800 else 63000 end as from_s, x.since
    from (
      select distinct on (least(c.user_id, c.partner_id), greatest(c.user_id, c.partner_id)) least(c.user_id, c.partner_id) as a, greatest(c.user_id, c.partner_id) as b, s.timezone as tz, o.timezone as tz2, c.created_at as since
      from partner_connections c join agent_settings s on s.user_id = c.user_id join agent_settings o on o.user_id = c.partner_id
      where c.status = 'connected' and s.timezone in (select name from pg_timezone_names) and o.timezone in (select name from pg_timezone_names) and s.reminders_enabled is not false and o.reminders_enabled is not false and coalesce(s.proactivity, '') <> 'quiet' and coalesce(o.proactivity, '') <> 'quiet'
    ) x where (p_now at time zone x.tz) = (p_now at time zone x.tz2)
  ) p
  where p.t between '08:00' and '21:10' and not exists (select 1 from kiss_calls k where k.a = p.a and k.b = p.b and k.day = p.d)
    -- Somebody who knows what it is: they've done it lately, or they've only just come
    and (p.since > p_now - interval '7 days' or exists (select 1 from kisses k where k.owner in (p.a, p.b) and k.at > p_now - interval '21 days'))
    and (extract(isodow from p.d) = 6 or (select count(*) from (select k.day from kiss_calls k where k.a = p.a and k.b = p.b and k.told_at is not null order by k.day desc limit 5) l where not exists (select 1 from kisses z where z.owner in (p.a, p.b) and z.day = l.day)) < 5)
  on conflict do nothing;
  return query with due as (update kiss_calls k set told_at = p_now where k.told_at is null and not k.hush and k.at <= p_now and k.at > p_now - interval '40 minutes' and (to_char(k.day, 'MM-DD') = '12-31' or not exists (select 1 from kisses z where z.owner in (k.a, k.b) and z.day = k.day)) returning k.a, k.b, k.day) select due.a, due.b, due.day from due;
  delete from kiss_calls k where k.day < (p_now at time zone 'utc')::date - 60;
end $$;

revoke all on function public.kiss_json(public.kisses), public.kiss_owed(uuid, uuid), public.kiss_due(timestamptz) from public, anon, authenticated;
revoke all on function public.kiss_day(date, uuid), public.kiss_keep(uuid, date, text, bigint, text, integer, integer, uuid), public.kisses_all(uuid, bigint, integer), public.kiss_drop(uuid), public.kiss_hush(date, uuid), public.jinx_call(date, uuid), public.jinx_day(date, uuid) from public, anon;
grant execute on function public.kiss_day(date, uuid), public.kiss_keep(uuid, date, text, bigint, text, integer, integer, uuid), public.kisses_all(uuid, bigint, integer), public.kiss_drop(uuid), public.kiss_hush(date, uuid), public.jinx_call(date, uuid), public.jinx_day(date, uuid) to authenticated;
grant execute on function public.kiss_due(timestamptz), public.kiss_owed(uuid, uuid) to service_role;
