-- One list, a letter for later, a place's first hundred, whether they'd miss it, and the numbers (docs/day.md, docs/numbers.md). The pages call the database itself, like the rest of
-- What day are you two on? (20270101010000_day.sql). Names, days and letters are sealed in the browser, and the key is in the link after its #.

-- ---------- 1. Who's been together the longest? ----------

create table if not exists public.day_lists (
  id text primary key check (id ~ '^[0-9a-f]{24}$'),                 -- the start of the hash of a number only whoever began it has: they can take anybody off
  rev integer not null default 1,
  created_at timestamptz not null default now(),
  touched_at timestamptz not null default now()
);
create index if not exists day_lists_touched on public.day_lists (touched_at);
create table if not exists public.day_twos (
  id text not null references public.day_lists(id) on delete cascade,
  n smallint not null check (n between 1 and 2000),
  mine text not null check (mine ~ '^[0-9a-f]{64}$'),                -- the hash of a number only the phone that put them there has
  two text not null check (char_length(two) between 60 and 520),     -- two names and a day, sealed
  at timestamptz not null default now(),
  primary key (id, n)
);
create unique index if not exists day_twos_mine on public.day_twos (id, mine);

/* Two people go on the list. The same phone can put its own parents there too: a number of its own for each. */
create or replace function public.day_put(p_id text, p_mine text, p_two text, p_via boolean default false) returns jsonb language plpgsql security definer set search_path = public as $$
declare v_n integer; v_all integer;
begin
  if p_id !~ '^[0-9a-f]{24}$' or p_mine !~ '^[a-z2-9]{32}$' or p_two !~ '^[\w-]+$' then raise exception 'bad request' using errcode = '22023'; end if;
  if not word_may('list', 240, 10) then return jsonb_build_object('many', true); end if;
  perform 1 from day_lists where id = p_id for update;
  if not found then
    if (select reltuples from pg_class where oid = 'public.day_twos'::regclass) >= 400000 then return jsonb_build_object('many', true); end if;
    insert into day_lists (id) values (p_id) on conflict do nothing; perform 1 from day_lists where id = p_id for update; perform half_count('list'); if p_via then perform half_count('list_via'); end if;
  end if;
  update day_twos set two = p_two where id = p_id and mine = word_hash(p_mine) returning n into v_n;
  if v_n is null then
    select coalesce(max(n), 0), count(*) into v_n, v_all from day_twos where id = p_id; if v_all >= 200 or v_n >= 2000 then return jsonb_build_object('full', true); end if; v_n := v_n + 1;
    insert into day_twos (id, n, mine, two) values (p_id, v_n, word_hash(p_mine), p_two); perform half_count('list_two'); if v_all = 3 then perform half_count('list_four'); end if;
  end if;
  update day_lists set rev = rev + 1, touched_at = now() where id = p_id; return jsonb_build_object('n', v_n);
end $$;
/* Everybody on it. A few bytes while nothing has changed. */
create or replace function public.day_all(p_id text, p_rev integer default null) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v_rev integer;
begin
  select rev into v_rev from day_lists where id = p_id; if not found then return jsonb_build_object('rev', 0, 'twos', '[]'::jsonb); end if;
  if v_rev = p_rev then return jsonb_build_object('rev', v_rev); end if;
  return jsonb_build_object('rev', v_rev, 'twos', (select coalesce(jsonb_agg(jsonb_build_object('n', n, 'two', two) order by n), '[]'::jsonb) from day_twos where id = p_id));
end $$;
/* Off it: by whoever began the list, or by the phone that put them there. */
create or replace function public.day_out(p_id text, p_key text, p_n integer) returns boolean language plpgsql security definer set search_path = public as $$
begin
  if p_key !~ '^[a-z2-9]{32}$' then return false; end if;
  delete from day_twos where id = p_id and n = p_n and (left(word_hash(p_key), 24) = p_id or mine = word_hash(p_key)); if not found then return false; end if;
  update day_lists set rev = rev + 1, touched_at = now() where id = p_id; return true;
end $$;

-- ---------- 2. A letter for a later day ----------

create table if not exists public.day_letters (
  id text primary key check (id ~ '^[a-z2-9]{12}$'),
  mine text not null check (mine ~ '^[0-9a-f]{64}$'),                -- whoever wrote it can take it back
  shut text not null check (char_length(shut) between 40 and 9000),  -- sealed: here it can be held back, not read
  opens date not null,
  opened_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists day_letters_opens on public.day_letters (opens);

create or replace function public.day_write(p_id text, p_mine text, p_shut text, p_opens date) returns jsonb language plpgsql security definer set search_path = public as $$
declare v_today date := (now() at time zone 'utc')::date;
begin
  if p_id !~ '^[a-z2-9]{12}$' or p_mine !~ '^[a-z2-9]{32}$' or p_shut !~ '^[\w-]+$' or p_opens is null or p_opens < v_today or p_opens > v_today + 4100 then raise exception 'bad request' using errcode = '22023'; end if;
  if not word_may('letter', 30, 10) or (select reltuples from pg_class where oid = 'public.day_letters'::regclass) >= 60000 then return jsonb_build_object('many', true); end if;
  insert into day_letters (id, mine, shut, opens) values (p_id, word_hash(p_mine), p_shut, p_opens) on conflict do nothing; if not found then return jsonb_build_object('taken', true); end if;
  perform half_count('letter'); return jsonb_build_object('ok', true);
end $$;
/* Is it time? What's in it only leaves here on the day, where whoever's asking is. A clock set wrong is worth a day at the most. */
create or replace function public.day_letter(p_id text, p_tz text default 'UTC') returns jsonb language plpgsql security definer set search_path = public as $$
declare v day_letters; v_here date;
begin
  select * into v from day_letters where id = p_id; if not found then return null; end if;
  begin v_here := (now() at time zone p_tz)::date; exception when others then v_here := (now() at time zone 'utc')::date; end;
  if v.opens > v_here then return jsonb_build_object('opens', v.opens); end if;
  if v.opened_at is null then update day_letters set opened_at = now() where id = p_id and opened_at is null; if found then perform half_count('letter_open'); end if; end if;
  return jsonb_build_object('opens', v.opens, 'shut', v.shut);
end $$;
create or replace function public.day_unwrite(p_id text, p_mine text) returns boolean language plpgsql security definer set search_path = public as $$
begin if p_mine !~ '^[a-z2-9]{32}$' then return false; end if; delete from day_letters where id = p_id and mine = word_hash(p_mine); return found; end $$;

/* The same letter between two who are both in Belluh: found on both phones, so its key is kept with it (the privacy policy says so). What holds it back until its day is still day_letter. */
create table if not exists public.couple_letters (
  id text primary key references public.day_letters(id) on delete cascade,
  by_user uuid not null references auth.users(id) on delete cascade,
  for_user uuid not null references auth.users(id) on delete cascade,
  key text not null check (key ~ '^[\w-]{22}$'),
  day integer not null check (day between 1 and 999999),             -- what day of the two of them it opens on
  told_at timestamptz,                                               -- their phone has been told that it's today
  created_at timestamptz not null default now(),
  check (by_user <> for_user)
);
create index if not exists couple_letters_for on public.couple_letters (for_user, told_at);
create index if not exists couple_letters_by on public.couple_letters (by_user);
create or replace function public.couple_letter_gone() returns trigger language plpgsql security definer set search_path = public as $$ begin delete from day_letters where id = old.id; return null; end $$;
drop trigger if exists couple_letter_gone on public.couple_letters;
create trigger couple_letter_gone after delete on public.couple_letters for each row execute function public.couple_letter_gone();

-- ---------- 3. A place, and the first hundred there ----------

create table if not exists public.places (
  code text primary key check (code ~ '^[a-z0-9]{2,30}$'),
  name text not null check (char_length(name) between 2 and 60),
  seats integer not null default 100 check (seats between 1 and 1000),
  open boolean not null default true,
  created_at timestamptz not null default now()
);
-- Who's said their day there: the day, and nothing about whose. One a phone.
create table if not exists public.place_twos (
  code text not null references public.places(code) on delete cascade,
  mine text not null check (mine ~ '^[0-9a-f]{64}$'),
  since date not null check (since >= date '1940-01-01'),
  at timestamptz not null default now(),
  primary key (code, mine)
);
create index if not exists place_twos_since on public.place_twos (code, since);
create table if not exists public.place_seats (
  code text not null references public.places(code) on delete cascade,
  n integer not null check (n between 1 and 1000),
  user_a uuid not null references auth.users(id) on delete cascade,
  user_b uuid not null references auth.users(id) on delete cascade,
  at timestamptz not null default now(),
  primary key (code, n)
);
create unique index if not exists place_seats_a on public.place_seats (user_a);
create unique index if not exists place_seats_b on public.place_seats (user_b);

create or replace function public.place_view(p_code text, p_since date default null) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('code', p.code, 'name', p.name, 'seats', p.seats,
    'left', case when p.open then greatest(0, p.seats - (select coalesce(max(s.n), 0) from place_seats s where s.code = p.code)) else 0 end,
    'said', (select count(*) from place_twos t where t.code = p.code),
    'longer', case when p_since is null then null else (select count(*) from place_twos t where t.code = p.code and t.since < p_since) end)
  from places p where p.code = p_code $$;
create or replace function public.place_see(p_code text) returns jsonb language sql stable security definer set search_path = public as $$ select place_view(p_code) $$;
create or replace function public.place_say(p_code text, p_mine text, p_since date) returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if p_mine !~ '^[a-z2-9]{32}$' or p_since is null or p_since < date '1940-01-01' or p_since > (now() at time zone 'utc')::date + 1 then raise exception 'bad request' using errcode = '22023'; end if;
  if not exists (select 1 from places where code = p_code and open) then return place_view(p_code, p_since); end if;
  if not word_may('place', 240, 10) then return jsonb_build_object('many', true); end if;
  insert into place_twos (code, mine, since) values (p_code, word_hash(p_mine), p_since) on conflict (code, mine) do update set since = excluded.since;
  return place_view(p_code, p_since);
end $$;
/* Whoever the one asking is connected to */
create or replace function public.other_one(p_me uuid) returns uuid language sql stable security definer set search_path = public as $$
  select case when user_id = p_me then partner_id else user_id end from partner_connections where status = 'connected' and p_me in (user_id, partner_id) limit 1 $$;
/* One of the first hundred: once the two of them are both in, and once for each of them. Duo is theirs with it, for good: kept like one that's been paid (docs/payments.md, "Once"), at nothing. */
create or replace function public.place_sit(p_code text) returns jsonb language plpgsql security definer set search_path = public as $$
declare v_me uuid := auth.uid(); v_two uuid; v places; v_n integer; v_had place_seats;
begin
  if v_me is null then raise exception 'sign in' using errcode = '42501'; end if;
  v_two := other_one(v_me); if v_two is null then return jsonb_build_object('alone', true); end if;
  select * into v from places where code = p_code for update; if not found then return jsonb_build_object('full', true); end if;
  select * into v_had from place_seats where user_a in (v_me, v_two) or user_b in (v_me, v_two) limit 1;
  if found then return jsonb_build_object('n', v_had.n, 'name', (select name from places where code = v_had.code)); end if;
  select coalesce(max(n), 0) + 1 into v_n from place_seats where code = p_code; if not v.open or v_n > v.seats then return jsonb_build_object('full', true); end if;
  insert into place_seats (code, n, user_a, user_b) values (p_code, v_n, v_me, v_two);
  insert into subscriptions (id, payer, customer, status, every, currency, amount) values ('ever_seat_' || p_code || '_' || v_n, v_me, '', 'active', 'ever', 'USD', 0) on conflict do nothing;
  perform half_count('seat'); return jsonb_build_object('n', v_n, 'name', v.name, 'new', true);
end $$;
create or replace function public.place_mine() returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('n', s.n, 'name', p.name) from place_seats s join places p on p.code = s.code where auth.uid() in (s.user_a, s.user_b) limit 1 $$;

-- ---------- 3b. The two of them's letters ----------

/* Whoever has just sealed one leaves it for the other one here. `p_mine` shows that it's theirs. */
create or replace function public.letter_keep(p_id text, p_mine text, p_key text, p_day integer) returns boolean language plpgsql security definer set search_path = public as $$
declare v_me uuid := auth.uid(); v_two uuid;
begin
  if v_me is null then raise exception 'sign in' using errcode = '42501'; end if; v_two := other_one(v_me);
  if v_two is null or p_mine !~ '^[a-z2-9]{32}$' or p_key !~ '^[\w-]{22}$' or p_day is null or p_day not between 1 and 999999 or not exists (select 1 from day_letters where id = p_id and mine = word_hash(p_mine)) or (select count(*) from couple_letters where by_user = v_me) >= 500 then return false; end if;
  insert into couple_letters (id, by_user, for_user, key, day) values (p_id, v_me, v_two, p_key, p_day) on conflict do nothing; return found;
end $$;
/* Theirs, from one of them to the other, for as long as they're connected: a letter from somebody who has left opens nowhere. */
create or replace function public.letters_ours() returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'mine', c.by_user = auth.uid(), 'key', c.key, 'day', c.day, 'on', l.opens, 'at', c.created_at, 'read', l.opened_at is not null) order by l.opens, c.created_at), '[]'::jsonb)
  from couple_letters c join day_letters l on l.id = c.id where (c.for_user = auth.uid() and c.by_user = other_one(auth.uid())) or (c.by_user = auth.uid() and c.for_user = other_one(auth.uid())) $$;
/* Whoever wrote it can take it back, on any phone they're signed in on */
create or replace function public.letter_take(p_id text) returns boolean language plpgsql security definer set search_path = public as $$
begin if auth.uid() is null then return false; end if; delete from couple_letters where id = p_id and by_user = auth.uid(); return found; end $$;

-- ---------- 4. Would they miss it? ----------

create table if not exists public.misses (
  user_id uuid primary key references auth.users(id) on delete cascade,
  how smallint not null check (how between 0 and 2),                 -- 2 very much, 1 a little, 0 not really
  why text check (char_length(why) <= 500),                          -- they've been told that the people who make Belluh read it
  lang text check (char_length(lang) <= 12),
  at timestamptz not null default now()
);
create or replace function public.miss_say(p_how integer, p_why text default null, p_lang text default null) returns boolean language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'sign in' using errcode = '42501'; end if; if p_how is null or p_how not between 0 and 2 then return false; end if;
  insert into misses (user_id, how, why, lang) values (auth.uid(), p_how, nullif(left(trim(coalesce(p_why, '')), 500), ''), left(p_lang, 12))
    on conflict (user_id) do update set how = excluded.how, why = coalesce(excluded.why, misses.why), lang = excluded.lang, at = now(); return true;
end $$;
/* Whether it's time to ask: both of them are in, they've had two weeks to get to know it, and it's never been answered, on any phone */
create or replace function public.miss_due() returns boolean language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and other_one(auth.uid()) is not null and not exists (select 1 from misses where user_id = auth.uid()) and exists (select 1 from auth.users where id = auth.uid() and created_at < now() - interval '14 days') $$;

/* What they said themselves, for the download of everything that's theirs (src/components/YourData.tsx) */
create or replace function public.miss_mine() returns jsonb language sql stable security definer set search_path = public as $$ select jsonb_build_object('how', how, 'why', why, 'at', at) from misses where user_id = auth.uid() $$;

-- ---------- 5. The numbers, for whoever runs Belluh ----------

/* Whoever has the link to belluh.com/numbers has a number whose hash this is. The hash says nothing about the number, so it can stand here for everybody to read. */
create or replace function public.numbers_key(p_key text) returns boolean language sql immutable set search_path = public as $$ select coalesce(p_key, '') ~ '^[a-z2-9]{32}$' and word_hash(p_key) = 'e7565de9ce84538e6427d73908eda56a1bd60f507e4be51d940b4d4e13f26dd9' $$;
/* The couples there are, and since when: the connection's own time, where there's one, or the younger of the two accounts. Not the ones somebody made up to try it out (docs/try.md). */
create or replace function public.twos_since() returns table (a uuid, b uuid, since timestamptz) language sql stable security definer set search_path = public as $$
  select c.user_id, c.partner_id, coalesce(nullif(to_jsonb(c)->>'created_at', '')::timestamptz, greatest(x.created_at, y.created_at)) from partner_connections c join auth.users x on x.id = c.user_id join auth.users y on y.id = c.partner_id where c.status = 'connected' and not is_trying(c.user_id) $$;
/* What the ten scores in docs/growth/ten-founders.md are worked out from (src/lib/numbers.ts). Counts, and what people wrote to us; nobody's name, address or anything they keep in Belluh. */
create or replace function public.numbers(p_key text) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v_today date := (now() at time zone 'utc')::date; v jsonb; v_used jsonb := '[]'; v_late integer := 0; v_back jsonb;
begin
  if not numbers_key(p_key) then return null; end if;
  -- What's opened by people who've been in Belluh for more than a week, by the first word of what's counted (services/analytics.ts), only from people who allow it
  if to_regclass('public.analytics_events') is not null then
    execute $q$ with e as (select ev.user_id u, split_part(ev.event_name, '_', 1) w from analytics_events ev join auth.users a on a.id = ev.user_id where ev.created_at > now() - interval '28 days' and ev.created_at > a.created_at + interval '7 days'),
      c as (select w, count(distinct u) n from e group by w) select coalesce((select jsonb_agg(jsonb_build_array(w, n) order by n desc) from (select * from c order by n desc limit 40) x), '[]'::jsonb), (select count(distinct u) from e) $q$ into v_used, v_late;
    -- Of the couples who've been in Belluh for seven weeks: how many were both there on four of the last seven days
    execute $q$ with t as (select a, b from twos_since() where since < now() - interval '49 days'),
      d as (select user_id u, count(distinct (created_at at time zone 'utc')::date) n from analytics_events where created_at >= now() - interval '7 days' group by 1)
      select jsonb_build_object('of', count(*), 'n', count(*) filter (where coalesce((select n from d where u = a), 0) >= 4 and coalesce((select n from d where u = b), 0) >= 4)) from t $q$ into v_back;
  end if;
  select jsonb_build_object('today', v_today, 'counts', (select coalesce(jsonb_object_agg(what, jsonb_build_array(all_, month_, week_)), '{}'::jsonb) from (select what, sum(n) all_, sum(n) filter (where day > v_today - 28) month_, sum(n) filter (where day > v_today - 7) week_ from half_days group by what) x),
    'people', (select count(*) from auth.users u where not (coalesce(u.is_anonymous, false) and coalesce(u.raw_user_meta_data ->> 'trying', '') = 'true')), 'couples', (select count(*) from twos_since()), 'couples_week', (select count(*) from twos_since() where since > now() - interval '7 days'),
    'used', v_used, 'late', v_late, 'back', v_back,
    'lists', (select count(*) from (select id from day_twos group by id having count(*) >= 4) x),
    'kept', (select jsonb_build_object('of', count(*), 'n', count(*) filter (where days >= 100)) from (select t.a, (select count(distinct d) from (select (e.created_at at time zone 'utc')::date d from journal_entries e where e.user_id in (t.a, t.b) union select k.day from kisses k where k.owner in (t.a, t.b)) y) days from twos_since() t) x),
    'zones', (select coalesce(jsonb_object_agg(timezone, n), '{}'::jsonb) from (select s.timezone, count(*) n from twos_since() c join agent_settings s on s.user_id = c.a group by 1 order by 2 desc limit 200) x),
    'dated', (select jsonb_build_object('of', count(*), 'n', count(*) filter (where exists (select 1 from subscriptions s where s.payer in (user_a, user_b) and s.status = 'active' and s.amount > 0))) from (select user_a, user_b from date_nights where status = 'on' and starts_at < now() and user_b is not null group by 1, 2 having count(*) >= 2) x),
    'paying', (select count(*) from subscriptions where status = 'active' and amount > 0),
    'miss', (select jsonb_build_object('very', count(*) filter (where how = 2), 'little', count(*) filter (where how = 1), 'no', count(*) filter (where how = 0)) from misses),
    'said', (select coalesce(jsonb_agg(jsonb_build_object('how', how, 'why', why, 'lang', lang, 'on', at::date) order by at desc), '[]'::jsonb) from (select * from misses where why is not null order by at desc limit 40) x),
    'places', (select coalesce(jsonb_agg(place_view(code) || jsonb_build_object('open', open) order by created_at desc), '[]'::jsonb) from places)) into v;
  return v;
end $$;
/* Opens a place, or changes how many seats it has. Its name in a link is made from its name. */
create or replace function public.place_open(p_key text, p_name text, p_seats integer default 100, p_open boolean default true) returns jsonb language plpgsql security definer set search_path = public as $$
declare v_name text := trim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g')); v_code text;
begin
  if not numbers_key(p_key) then return null; end if; if char_length(v_name) not between 2 and 60 or p_seats not between 1 and 1000 then return jsonb_build_object('bad', true); end if;
  select code into v_code from places where lower(name) = lower(v_name);
  if v_code is null then
    v_code := left(regexp_replace(lower(v_name), '[^a-z0-9]', '', 'g'), 30); if char_length(v_code) < 2 or exists (select 1 from places where code = v_code) then v_code := left(v_code, 22) || left(word_hash(v_name || clock_timestamp()::text), 6); end if;
    insert into places (code, name, seats, open) values (v_code, v_name, p_seats, p_open);
  else update places set seats = p_seats, open = p_open where code = v_code; end if;
  return place_view(v_code) || jsonb_build_object('open', p_open);
end $$;

-- ---------- 6. What goes by itself, and who may do what ----------

create or replace function public.day_sweep() returns integer language plpgsql security definer set search_path = public as $$
declare v_n integer; v_all integer := 0;
begin
  delete from day_answers where created_at < now() - interval '60 days'; get diagnostics v_n = row_count; v_all := v_all + v_n;
  delete from day_tables where not kept and touched_at < now() - interval '365 days'; get diagnostics v_n = row_count; v_all := v_all + v_n;
  delete from day_lists where touched_at < now() - interval '3 years'; get diagnostics v_n = row_count; v_all := v_all + v_n;
  delete from day_letters l where opens < now() - interval '3 years' and not exists (select 1 from couple_letters c where c.id = l.id); get diagnostics v_n = row_count; v_all := v_all + v_n;
  delete from place_twos where at < now() - interval '400 days'; get diagnostics v_n = row_count; return v_all + v_n;
end $$;

do $$ declare t text; begin
  foreach t in array array['day_lists', 'day_twos', 'day_letters', 'places', 'place_twos', 'place_seats', 'misses', 'couple_letters'] loop
    execute format('alter table public.%I enable row level security', t); execute format('revoke all on public.%I from anon, authenticated', t); execute format('grant select, insert, update, delete on public.%I to service_role', t);
  end loop; end $$;
revoke all on function public.day_put(text, text, text, boolean), public.day_all(text, integer), public.day_out(text, text, integer), public.day_write(text, text, text, date), public.day_letter(text, text), public.day_unwrite(text, text), public.place_view(text, date), public.place_see(text), public.place_say(text, text, date), public.other_one(uuid), public.twos_since(), public.place_sit(text), public.place_mine(), public.miss_say(integer, text, text), public.miss_due(), public.miss_mine(), public.numbers_key(text), public.numbers(text), public.place_open(text, text, integer, boolean), public.letter_keep(text, text, text, integer), public.letters_ours(), public.letter_take(text), public.couple_letter_gone(), public.day_sweep() from public, anon, authenticated;
grant execute on function public.day_put(text, text, text, boolean), public.day_all(text, integer), public.day_out(text, text, integer), public.day_write(text, text, text, date), public.day_letter(text, text), public.day_unwrite(text, text), public.place_see(text), public.place_say(text, text, date), public.numbers(text), public.place_open(text, text, integer, boolean) to anon, authenticated, service_role;
grant execute on function public.place_sit(text), public.place_mine(), public.miss_say(integer, text, text), public.miss_due(), public.miss_mine(), public.letter_keep(text, text, text, integer), public.letters_ours(), public.letter_take(text) to authenticated;
grant execute on function public.place_view(text, date), public.other_one(uuid), public.twos_since(), public.numbers_key(text), public.day_sweep() to service_role;
