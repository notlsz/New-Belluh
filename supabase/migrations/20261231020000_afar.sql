-- From afar (docs/afar.md): a thumb each on two phones, for whoever isn't in one room. What's kept of it is the same line as of any other, with the days since they last were in one
-- room at the end of it: the gap between its two halves. The next real one closes it, a second each. The two phones talk to each other in a room whose name only the two of them
-- can ask for; nothing they say there comes in here.
alter table public.kisses add column if not exists far smallint check (far between 0 and 999), add column if not exists closed_at timestamptz;
alter table public.kisses drop constraint if exists kisses_line_check;
alter table public.kisses add constraint kisses_line_check check (line ~ '^k1-[0-9a-z]{1,4}-[0-2]{3}-[0-9a-z]{1,3}-[0-9a-g]{4}-[0-9]{1,99}-[0-9]{1,99}(-[0-9a-z]{1,2})?$' and (far is not null) = (split_part(line, '-', 8) <> ''));
create index if not exists kisses_open on public.kisses (owner, at) where far is not null and closed_at is null;
/* Two who are apart are called too, at a moment when both are awake */
alter table public.kiss_calls add column if not exists far boolean not null default false;
create table if not exists public.fars (
  a uuid not null references auth.users(id) on delete cascade, b uuid not null references auth.users(id) on delete cascade,
  room uuid not null default gen_random_uuid(), by uuid not null, at timestamptz not null default now(), gone boolean not null default false,
  called_at timestamptz,                                             -- when the other one's phone last said so
  primary key (a, b), check (a < b)
);
alter table public.fars enable row level security; revoke all on public.fars from anon, authenticated; grant select, insert, update, delete on public.fars to service_role;

create or replace function public.kiss_json(k public.kisses) returns jsonb language sql immutable set search_path = public as $$
  select jsonb_build_object('id', k.id, 'day', k.day, 'at', word_ms(k.at), 'line', k.line, 'late', k.late, 'paid', k.paid, 'owner', k.owner, 'place', k.place, 'far', k.far, 'closed', k.closed_at is not null);
$$;
/* How many days since the two of them last had both thumbs on one phone, on the calendar of whoever asks. Null: they never have. */
create or replace function public.kiss_days(p_a uuid, p_b uuid, p_day date) returns integer language sql stable security definer set search_path = public as $$
  select case when max(k.day) is not null then greatest(0, least(999, p_day - max(k.day))) end from kisses k where k.owner in (p_a, p_b) and k.far is null;
$$;

/* Two who live in two places, going by what both of them can already see: where each goes out (date_prefs) is more than 60 kilometres from where the other one does. Never by their clocks:
   that somebody's phone is suddenly in another time zone is theirs to tell. */
create or replace function public.two_places(p_a uuid, p_b uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from date_prefs x join date_prefs y on y.user_id = p_b where x.user_id = p_a and x.lat is not null and x.lng is not null and y.lat is not null and y.lng is not null
    and sqrt(power((x.lat - y.lat) * 111.2, 2) + power((x.lng - y.lng) * 111.2 * cos(radians((x.lat + y.lat) / 2)), 2)) > 60);
$$;

/* Both of them know that they're apart now and then: they live in two places, or they've held on from afar before. Only then does anything say so by itself. */
create or replace function public.known_apart(p_a uuid, p_b uuid) returns boolean language sql stable security definer set search_path = public as $$
  select two_places(p_a, p_b) or exists (select 1 from kisses k where k.owner in (p_a, p_b) and k.far is not null);
$$;

/* Where the two of them stand, as before; and whether the other one's thumb is waiting somewhere else, how long it's been, and how many gaps there are to close */
create or replace function public.kiss_day(p_day date, p_partner uuid) returns jsonb language plpgsql stable security definer set search_path = public, auth as $$
declare v_me uuid := auth.uid(); v_them uuid := word_them(p_partner); c kiss_calls;
begin
  if v_me is null then raise exception 'not signed in'; end if;
  if v_them is not null then select * into c from kiss_calls k where k.a = least(v_me, v_them) and k.b = greatest(v_me, v_them) and k.told_at is not null and not k.hush and (k.day = p_day or (k.far and k.told_at > now() - interval '14 hours')) order by k.told_at desc limit 1; end if;
  return jsonb_build_object('now', word_ms(clock_timestamp()),
    'n', (select count(*) from kisses k where k.owner in (v_me, v_them) and k.far is null), 'best', (select max(k.ms) from kisses k where k.owner in (v_me, v_them) and k.far is null),
    'today', (select coalesce(jsonb_agg(kiss_json(row(x.*)::kisses) order by x.at desc), '[]'::jsonb) from (select * from kisses k where k.owner in (v_me, v_them) and k.day = p_day order by k.at desc limit 20) x),
    'call', word_ms(c.told_at), 'apart', coalesce(c.far, false),
    -- Home begins with two phones: they live in two places, or that's how they did it last
    'away', v_them is not null and (two_places(v_me, v_them) or coalesce((select k.far is not null from kisses k where k.owner in (v_me, v_them) order by k.at desc limit 1), false)),
    'far', (select word_ms(f.at) from fars f where v_them is not null and f.a = least(v_me, v_them) and f.b = greatest(v_me, v_them) and f.by = v_them and not f.gone and f.at > now() - interval '10 minutes'),
    'days', kiss_days(v_me, v_them, p_day), 'gaps', (select count(*) from kisses k where v_them is not null and k.owner in (v_me, v_them) and k.far is not null and k.closed_at is null),
    'owed', case when v_them is null then jsonb_build_object('me', 0, 'them', 0) else (select jsonb_build_object('me', count(*) filter (where o.who = v_me), 'them', count(*) filter (where o.who = v_them)) from kiss_owed(v_me, v_them) o) end);
end $$;

/* One more. `p_far`: it was held from two phones, that many days after the last real one. Both phones send it, with the same name, so it's there once however one of them
   loses its line; it pays for nothing. A real one closes as many gaps as it lasted seconds, the oldest first. */
drop function if exists public.kiss_keep(uuid, date, text, bigint, text, integer, integer, uuid, text);
create or replace function public.kiss_keep(p_id uuid, p_day date, p_tz text, p_at bigint, p_line text, p_ms integer, p_act integer, p_partner uuid, p_place text default null, p_far integer default null) returns jsonb language plpgsql security definer set search_path = public, auth as $$
declare v_me uuid := auth.uid(); v_them uuid := word_them(p_partner); v_at timestamptz := least(now(), greatest(now() - interval '400 days', to_timestamp(coalesce(p_at, 0) / 1000.0))); v_call timestamptz; v_paid integer := 0; v_closed integer := 0; n integer; r record;
begin
  if v_me is null then raise exception 'not signed in'; end if; if p_day > (now() at time zone p_tz)::date then raise exception 'not yet'; end if;
  if (select count(*) from kisses where owner = v_me and at > now() - interval '1 day') >= 300 then return jsonb_build_object('many', true); end if;
  if v_them is not null then select c.told_at into v_call from kiss_calls c where c.a = least(v_me, v_them) and c.b = greatest(v_me, v_them) and (c.day = p_day or (c.far and c.told_at > now() - interval '14 hours')) and c.told_at <= v_at and not c.hush order by c.told_at desc limit 1;
    if exists (select 1 from kisses k where k.owner in (v_me, v_them) and k.day = p_day and k.at >= v_call) then v_call := null; end if; end if;
  insert into kisses (id, owner, day, at, line, ms, act, late, place, far) values (p_id, case when p_far is null then v_me else least(v_me, coalesce(v_them, v_me)) end, p_day, v_at, p_line, p_ms, p_act, extract(epoch from v_at - v_call)::integer, case when p_place ~ '^[A-Z]{2}$' then p_place end, p_far) on conflict do nothing; get diagnostics n = row_count;
  if n > 0 and p_far is null and v_them is not null and v_at > now() - interval '1 day' then
    for r in select * from (select o.*, row_number() over (partition by o.who order by o.at) k from kiss_owed(v_me, v_them) o) q where q.k <= greatest(1, p_ms / 1000) loop
      if r.kind = 'slip' then update slips set plea = 2 where id in (select slip_same(r.ref::uuid, v_me));
      elsif r.kind = 'draw' then insert into kiss_paid (artist, day) values (split_part(r.ref, '/', 1)::uuid, split_part(r.ref, '/', 2)::date) on conflict (artist, day) do update set at = now();
      else update jinx set paid_at = now() where user_id = split_part(r.ref, '/', 1)::uuid and day = split_part(r.ref, '/', 2)::date; end if; v_paid := v_paid + 1;
    end loop;
    update kisses set paid = v_paid where id = p_id;
    update kisses set closed_at = v_at where id in (select k.id from kisses k where k.owner in (v_me, v_them) and k.far is not null and k.closed_at is null and k.at < v_at order by k.at limit greatest(1, p_ms / 1000)); get diagnostics v_closed = row_count;
  end if;
  return public.kiss_day(p_day, p_partner) || jsonb_build_object('paid', v_paid, 'closed', v_closed);
end $$;

/* The room the two of them meet in. It changes after half a day, so an old one leads nowhere. */
create or replace function public.far_open(p_partner uuid, p_day date) returns jsonb language plpgsql security definer set search_path = public, auth as $$
declare v_me uuid := auth.uid(); v_them uuid := word_them(p_partner); r fars;
begin
  if v_me is null then raise exception 'not signed in'; end if; if v_them is null then return null; end if;
  insert into fars as f (a, b, by) values (least(v_me, v_them), greatest(v_me, v_them), v_me)
    on conflict (a, b) do update set room = case when f.at < now() - interval '12 hours' then gen_random_uuid() else f.room end, by = v_me, at = now(), gone = false returning * into r;
  return jsonb_build_object('room', r.room, 'side', case when v_me = r.a then 0 else 1 end, 'days', kiss_days(v_me, v_them, p_day));
end $$;
/* Whoever was waiting has stopped */
create or replace function public.far_shut(p_partner uuid) returns boolean language plpgsql security definer set search_path = public, auth as $$
declare v_me uuid := auth.uid(); v_them uuid := word_them(p_partner);
begin if v_me is null then raise exception 'not signed in'; end if; update fars set gone = true where a = least(v_me, v_them) and b = greatest(v_me, v_them) and by = v_me; return found; end $$;

/* The moment, once a day, as before (20261229010000_kisses.sql); and for two who know that they're apart and whose clocks don't agree, one when both are awake, outside of working hours if there is any */
drop function if exists public.kiss_due(timestamptz);
create or replace function public.kiss_due(p_now timestamptz default now()) returns table (a uuid, b uuid, day date, far boolean) language plpgsql security definer set search_path = public, auth as $$
begin
  drop table if exists pg_temp.kiss_two;
  create temp table kiss_two on commit drop as
    select distinct on (least(c.user_id, c.partner_id), greatest(c.user_id, c.partner_id)) least(c.user_id, c.partner_id) as a, greatest(c.user_id, c.partner_id) as b,
      case when c.user_id < c.partner_id then s.timezone else o.timezone end as tz, case when c.user_id < c.partner_id then o.timezone else s.timezone end as tz2, c.created_at as since
    from partner_connections c join agent_settings s on s.user_id = c.user_id join agent_settings o on o.user_id = c.partner_id
    where c.status = 'connected' and s.timezone in (select name from pg_timezone_names) and o.timezone in (select name from pg_timezone_names) and s.reminders_enabled is not false and o.reminders_enabled is not false and coalesce(s.proactivity, '') <> 'quiet' and coalesce(o.proactivity, '') <> 'quiet'
      -- Somebody who knows what it is: they've done it lately, or they've only just come
      and (c.created_at > p_now - interval '7 days' or exists (select 1 from kisses k where k.owner in (c.user_id, c.partner_id) and k.at > p_now - interval '21 days'));
  insert into kiss_calls (a, b, day, far, at)
  select p.a, p.b, p.d, public.two_places(p.a, p.b), case when to_char(p.d, 'MM-DD') = '12-31' then p.d0 + interval '23 hours 54 minutes' else coalesce((select n.starts_at + interval '55 minutes' + random() * interval '75 minutes' from date_nights n where n.status = 'on' and not n.apart and ((n.user_a = p.a and n.user_b = p.b) or (n.user_a = p.b and n.user_b = p.a)) and (n.starts_at at time zone p.tz)::date = p.d and n.starts_at > p_now - interval '45 minutes' order by n.starts_at limit 1),
    p.d0 + greatest(p.from_s, extract(epoch from p.t) + 420) * interval '1 second' + random() * (77400 - greatest(p.from_s, extract(epoch from p.t) + 420)) * interval '1 second') end
  from (
    select x.a, x.b, x.tz, (p_now at time zone x.tz)::date as d, (p_now at time zone x.tz)::time as t, ((p_now at time zone x.tz)::date::timestamp at time zone x.tz) as d0, case when extract(isodow from (p_now at time zone x.tz)) >= 6 then 37800 else 63000 end as from_s
    from kiss_two x where (p_now at time zone x.tz) = (p_now at time zone x.tz2)
  ) p
  where p.t between '08:00' and '21:10' and not exists (select 1 from kiss_calls k where k.a = p.a and k.b = p.b and k.day = p.d) and public.kiss_worth(p.a, p.b, p.d)
  on conflict do nothing;
  insert into kiss_calls (a, b, day, at, far)
  select q.a, q.b, q.d, q.m, true from (
    select p.a, p.b, p.d, (select g + random() * interval '9 minutes' from generate_series(p_now + interval '8 minutes', p_now + interval '23 hours', interval '10 minutes') g
      where (g at time zone p.tz)::date = p.d and (g at time zone p.tz)::time between '08:30' and '21:20' and (g at time zone p.tz2)::time between '08:30' and '21:20'
      order by (select count(*) from (values (p.tz), (p.tz2)) z(tz) where extract(isodow from g at time zone z.tz) < 6 and (g at time zone z.tz)::time between '09:00' and '17:00'), random() limit 1) m
    from (select x.*, (p_now at time zone x.tz)::date as d from kiss_two x where (p_now at time zone x.tz) <> (p_now at time zone x.tz2) and public.known_apart(x.a, x.b)) p
    where not exists (select 1 from kiss_calls k where k.a = p.a and k.b = p.b and k.day = p.d) and public.kiss_worth(p.a, p.b, p.d)
  ) q where q.m is not null on conflict do nothing;
  return query with due as (update kiss_calls k set told_at = p_now where k.told_at is null and not k.hush and k.at <= p_now and k.at > p_now - interval '40 minutes' and ((to_char(k.day, 'MM-DD') = '12-31' and not k.far) or not exists (select 1 from kisses z where z.owner in (k.a, k.b) and z.day = k.day)) returning k.a, k.b, k.day, k.far) select due.a, due.b, due.day, due.far from due;
  delete from kiss_calls k where k.day < (p_now at time zone 'utc')::date - 60;
end $$;
/* Once a week for two who haven't answered the last five */
create or replace function public.kiss_worth(p_a uuid, p_b uuid, p_day date) returns boolean language sql stable security definer set search_path = public as $$
  select extract(isodow from p_day) = 6 or (select count(*) from (select k.day from kiss_calls k where k.a = p_a and k.b = p_b and k.told_at is not null order by k.day desc limit 5) l where not exists (select 1 from kisses z where z.owner in (p_a, p_b) and z.day = l.day)) < 5;
$$;

revoke all on function public.kiss_json(public.kisses), public.kiss_days(uuid, uuid, date), public.two_places(uuid, uuid), public.known_apart(uuid, uuid), public.kiss_worth(uuid, uuid, date), public.kiss_due(timestamptz) from public, anon, authenticated;
revoke all on function public.kiss_day(date, uuid), public.kiss_keep(uuid, date, text, bigint, text, integer, integer, uuid, text, integer), public.far_open(uuid, date), public.far_shut(uuid) from public, anon;
grant execute on function public.kiss_day(date, uuid), public.kiss_keep(uuid, date, text, bigint, text, integer, integer, uuid, text, integer), public.far_open(uuid, date), public.far_shut(uuid) to authenticated;
grant execute on function public.kiss_due(timestamptz), public.known_apart(uuid, uuid) to service_role;
