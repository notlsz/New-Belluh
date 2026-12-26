-- Don't say it (docs/dont-say-it.md): one word a day nobody can say, played by two people or a whole table behind one link. There's no function in
-- front of this: the pages call the database itself (/rest/v1/rpc/word_*), because calls to a function are counted and calls to the database aren't,
-- and a party looks every few seconds. So everything anybody may do is one of the functions below, and the tables can't be touched.
-- Names and what somebody said are sealed in the browser; the key is in the link, after its #. What's left is a seat's number and a time.
create table if not exists public.word_tables (
  id text primary key check (id ~ '^[a-z2-9]{12}$'),
  owner text not null check (owner ~ '^[0-9a-f]{64}$'),              -- the hash of a number only the phone that set it has
  two boolean not null,
  card text not null check (char_length(card) between 40 and 600),   -- who set it, who it's for, what a slip costs
  lang text not null check (lang ~ '^[a-z]{2}(-[A-Z]{2})?$'),        -- whose words
  tz text not null check (char_length(tz) between 1 and 64),         -- whose midnight
  day date not null,                                                 -- the first day it counts: today, or New Year's Eve
  rev integer not null default 1,                                    -- goes up with everything that happens
  invite text check (char_length(invite) between 40 and 300),        -- once one of the two has a Belluh: the way in, for the other one
  created_at timestamptz not null default now(),
  touched_at timestamptz not null default now()
);
create index if not exists word_tables_touched on public.word_tables (touched_at);
create table if not exists public.word_seats (
  id text not null references public.word_tables(id) on delete cascade,
  n smallint not null check (n between 1 and 400),
  keys text[] not null check (cardinality(keys) between 1 and 6),    -- the hashes of numbers only their own phone has: one for each browser of theirs
  name text not null check (char_length(name) between 40 and 300),
  looked_at timestamptz,                                             -- when they last looked at a day's word: from then on it counts
  primary key (id, n)
);
create table if not exists public.word_slips (
  id text not null references public.word_tables(id) on delete cascade,
  k integer not null,
  day date not null,
  who smallint not null,                                             -- whose mouth it came out of
  by smallint not null,                                              -- who heard it; the same one, if they owned up
  quote text check (char_length(quote) between 40 and 800),
  plea smallint check (plea between 0 and 2),                        -- fair, doesn't count, paid
  at timestamptz not null default now(),
  primary key (id, k)
);
/* How often it was said in a language on a day, by anybody. Nobody is in it. */
create table if not exists public.word_world (day date not null, lang text not null check (char_length(lang) <= 8), n bigint not null default 0, primary key (day, lang));
/* What an address is mixed with before it's hashed, so a limit can be kept for a day and nothing can be told from it afterwards */
create table if not exists public.word_salt (day date primary key, salt text not null default gen_random_uuid()::text);
alter table public.word_tables enable row level security;
alter table public.word_seats enable row level security;
alter table public.word_slips enable row level security;
alter table public.word_world enable row level security;
alter table public.word_salt enable row level security;
revoke all on public.word_tables, public.word_seats, public.word_slips, public.word_world, public.word_salt from anon, authenticated;
grant select, insert, update, delete on public.word_tables, public.word_seats, public.word_slips, public.word_world, public.word_salt to service_role;

create or replace function public.word_ms(t timestamptz) returns bigint language sql immutable set search_path = public as $$ select floor(extract(epoch from t) * 1000)::bigint $$;
create or replace function public.word_hash(v text) returns text language sql immutable set search_path = public as $$ select encode(sha256(convert_to(v, 'UTF8')), 'hex') $$;
/* May this address do one more of these? A dormitory shares one, so the limits stop a script and not a party. Without an address there's nothing to go by. */
create or replace function public.word_may(p_what text, p_max integer, p_minutes integer) returns boolean language plpgsql security definer set search_path = public as $$
declare h json; v_ip text; v_salt text; v_today date := (now() at time zone 'utc')::date;
begin
  begin h := nullif(current_setting('request.headers', true), '')::json; exception when others then h := null; end;
  v_ip := coalesce(nullif(h->>'cf-connecting-ip', ''), nullif(trim(split_part(coalesce(h->>'x-forwarded-for', ''), ',', 1)), '')); if v_ip is null then return true; end if;
  insert into word_salt (day) values (v_today) on conflict do nothing; select salt into v_salt from word_salt where day = v_today;
  return public.half_allowed('word-' || p_what || ':' || left(word_hash(v_ip || v_salt), 24), p_max, p_minutes);
end $$;

/* Somebody sets a table and sits down at it */
create or replace function public.word_lay(p_id text, p_mine text, p_two boolean, p_card text, p_name text, p_lang text, p_tz text, p_day date, p_looked boolean, p_via boolean default false) returns jsonb language plpgsql security definer set search_path = public as $$
declare v_today date;
begin
  if p_id !~ '^[a-z2-9]{12}$' or p_mine !~ '^[a-z2-9]{32}$' or p_card !~ '^[\w-]+$' or p_name !~ '^[\w-]+$' then raise exception 'bad request' using errcode = '22023'; end if;
  v_today := (now() at time zone p_tz)::date; if p_day < v_today or p_day > v_today + 400 then raise exception 'bad day' using errcode = '22023'; end if;
  -- A table with everything on it takes about 3 KB, and the plan this runs on ends at 500 MB: beyond this many at a time nothing new is set, so that the rest of
  -- Belluh goes on. (The planner's own count: it costs nothing to ask.) On a larger plan, raise it.
  if not word_may('lay', 60, 10) or (select reltuples from pg_class where oid = 'public.word_tables'::regclass) >= 110000 then return jsonb_build_object('many', true); end if;
  insert into word_tables (id, owner, two, card, lang, tz, day) values (p_id, word_hash(p_mine), p_two, p_card, p_lang, p_tz, p_day);
  insert into word_seats (id, n, keys, name, looked_at) values (p_id, 1, array[word_hash(p_mine)], p_name, case when p_looked and p_day = v_today then now() end);
  perform half_count('word_laid'); if p_via then perform half_count('word_via'); end if;
  return jsonb_build_object('rev', 1, 'now', word_ms(clock_timestamp()));
end $$;

/* Somebody sits down. The same browser gets the same seat again, and at a table for two whoever was asked may say it's them in another one: a link
   opens inside one app today and in the browser tomorrow. The seat of whoever set the table is never given away. */
create or replace function public.word_sit(p_id text, p_mine text, p_name text, p_looked boolean, p_again boolean default false) returns jsonb language plpgsql security definer set search_path = public as $$
declare t word_tables; v_n integer; v_all integer; v_room integer;
begin
  if p_mine !~ '^[a-z2-9]{32}$' or p_name !~ '^[\w-]+$' then raise exception 'bad request' using errcode = '22023'; end if;
  select * into t from word_tables where id = p_id for update; if not found then return null; end if;
  select n into v_n from word_seats where id = p_id and word_hash(p_mine) = any(keys);
  if found then if p_looked then update word_seats set looked_at = now() where id = p_id and n = v_n; update word_tables set rev = rev + 1, touched_at = now() where id = p_id; end if; return jsonb_build_object('n', v_n); end if;
  if p_again and t.two then
    update word_seats set keys = array_append(keys[greatest(1, cardinality(keys) - 4):], word_hash(p_mine)), looked_at = case when p_looked then now() else looked_at end where id = p_id and n = (select min(n) from word_seats where id = p_id and not t.owner = any(keys)) returning n into v_n;
    if found then update word_tables set rev = rev + 1, touched_at = now() where id = p_id; return jsonb_build_object('n', v_n); end if;
  end if;
  v_room := case when t.two then 2 else 40 end;
  select coalesce(max(n), 0), count(*) into v_n, v_all from word_seats where id = p_id; if v_all >= v_room or v_n >= 400 then return jsonb_build_object('full', true); end if;
  if not word_may('sit', 240, 10) then return jsonb_build_object('many', true); end if;
  insert into word_seats (id, n, keys, name, looked_at) values (p_id, v_n + 1, array[word_hash(p_mine)], p_name, case when p_looked then now() end);
  update word_tables set rev = rev + 1, touched_at = now() where id = p_id; perform half_count('word_sat'); return jsonb_build_object('n', v_n + 1);
end $$;

/* How it stands. Asked again and again, and answered in a few bytes while nothing has happened. */
create or replace function public.word_see(p_id text, p_rev integer default null) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare t word_tables;
begin
  select * into t from word_tables where id = p_id; if not found then return null; end if;
  if p_rev = t.rev then return jsonb_build_object('rev', t.rev, 'now', word_ms(clock_timestamp())); end if;
  return jsonb_build_object('rev', t.rev, 'now', word_ms(clock_timestamp()), 'two', t.two, 'card', t.card, 'lang', t.lang, 'tz', t.tz, 'day', t.day, 'invite', t.invite,
    'seats', (select coalesce(jsonb_agg(jsonb_build_object('n', s.n, 'name', s.name, 'looked', word_ms(s.looked_at)) order by s.n), '[]'::jsonb) from word_seats s where s.id = p_id),
    'slips', (select coalesce(jsonb_agg(jsonb_build_object('k', x.k, 'day', x.day, 'who', x.who, 'by', x.by, 'quote', x.quote, 'plea', x.plea, 'at', word_ms(x.at)) order by x.k), '[]'::jsonb) from (select * from word_slips w where w.id = p_id order by w.k desc limit 160) x));
end $$;

/* The curtain went up on this phone: from now until midnight it counts */
create or replace function public.word_look(p_id text, p_mine text) returns boolean language plpgsql security definer set search_path = public as $$
begin
  update word_seats set looked_at = now() where id = p_id and word_hash(p_mine) = any(keys); if not found then return false; end if;
  update word_tables set rev = rev + 1, touched_at = now() where id = p_id; return true;
end $$;

/* Somebody said it. The day is the one it is at that table, by the clock here. */
create or replace function public.word_slip(p_id text, p_mine text, p_who integer) returns jsonb language plpgsql security definer set search_path = public as $$
declare t word_tables; v_by smallint; v_looked timestamptz; v_day date; v_k integer; v_all integer; v_now timestamptz := clock_timestamp();
begin
  select * into t from word_tables where id = p_id for update; if not found then return null; end if;
  select n into v_by from word_seats where id = p_id and word_hash(p_mine) = any(keys); if not found then return null; end if;
  select looked_at into v_looked from word_seats where id = p_id and n = p_who; if not found then return null; end if;
  v_day := (v_now at time zone t.tz)::date; if v_day < t.day or v_looked is null or (v_looked at time zone t.tz)::date <> v_day then return jsonb_build_object('early', true); end if;
  select coalesce(max(k), 0), count(*) into v_k, v_all from word_slips where id = p_id;
  if v_all >= 1500 or (select count(*) from word_slips where id = p_id and at > v_now - interval '1 minute') >= 40 then return jsonb_build_object('many', true); end if;
  insert into word_slips (id, k, day, who, by, at) values (p_id, v_k + 1, v_day, p_who, v_by, v_now);
  update word_tables set rev = rev + 1, touched_at = now() where id = p_id; perform half_count('word_said');
  insert into word_world (day, lang, n) values (v_day, t.lang, 1) on conflict (day, lang) do update set n = word_world.n + 1;
  return jsonb_build_object('k', v_k + 1, 'day', v_day, 'at', word_ms(v_now));
end $$;

/* What they said, word for word: from whoever heard it, or whoever said it */
create or replace function public.word_quote(p_id text, p_mine text, p_k integer, p_line text) returns boolean language plpgsql security definer set search_path = public as $$
declare v_n smallint;
begin
  if p_line !~ '^[\w-]+$' then raise exception 'bad request' using errcode = '22023'; end if;
  perform 1 from word_tables where id = p_id for update; select n into v_n from word_seats where id = p_id and word_hash(p_mine) = any(keys); if not found then return false; end if;
  update word_slips set quote = p_line where id = p_id and k = p_k and v_n in (who, by) and plea is distinct from 1; if not found then return false; end if;
  update word_tables set rev = rev + 1, touched_at = now() where id = p_id; return true;
end $$;

/* Whoever said it decides whether it counts, and whoever heard it can take it back; that it's been paid, either of them can say, and between two that's
   both of them, also when somebody owned up. What doesn't count leaves nothing behind. */
create or replace function public.word_plea(p_id text, p_mine text, p_k integer, p_plea integer) returns boolean language plpgsql security definer set search_path = public as $$
declare v_n smallint; v_two boolean;
begin
  select two into v_two from word_tables where id = p_id for update; select n into v_n from word_seats where id = p_id and word_hash(p_mine) = any(keys); if not found or p_plea not between 0 and 2 then return false; end if;
  update word_slips set plea = p_plea, quote = case when p_plea = 1 then null else quote end where id = p_id and k = p_k and (who = v_n or (p_plea > 0 and by = v_n) or (p_plea = 2 and v_two)); if not found then return false; end if;
  update word_tables set rev = rev + 1, touched_at = now() where id = p_id; return true;
end $$;

/* Somebody gets up, or whoever set the table shows them out. When the one who set it goes, so does the table. */
create or replace function public.word_rise(p_id text, p_mine text, p_n integer) returns boolean language plpgsql security definer set search_path = public as $$
declare t word_tables; v_n smallint;
begin
  select * into t from word_tables where id = p_id for update; if not found then return false; end if;
  select n into v_n from word_seats where id = p_id and word_hash(p_mine) = any(keys); if not found then return false; end if;
  if t.owner = word_hash(p_mine) and p_n = v_n then delete from word_tables where id = p_id; return true; end if;
  if p_n <> v_n and t.owner <> word_hash(p_mine) then return false; end if;
  delete from word_slips where id = p_id and who = p_n; delete from word_seats where id = p_id and n = p_n;
  update word_tables set rev = rev + 1, touched_at = now() where id = p_id; return true;
end $$;

/* Whichever of the two has a Belluh leaves the way in for the other one, sealed like the rest. The last one left counts. */
create or replace function public.word_door(p_id text, p_mine text, p_sealed text) returns boolean language plpgsql security definer set search_path = public as $$
begin
  if p_sealed !~ '^[\w-]+$' or not exists (select 1 from word_seats where id = p_id and word_hash(p_mine) = any(keys)) then return false; end if;
  update word_tables set invite = p_sealed, rev = rev + 1, touched_at = now() where id = p_id and two; return found;
end $$;

/* One more by somebody who plays alone, and how many there have been today: a number nobody is told before it's one worth telling */
create or replace function public.word_tick(p_lang text) returns bigint language plpgsql security definer set search_path = public as $$
declare v_n bigint;
begin
  if p_lang !~ '^[a-z]{2}(-[A-Z]{2})?$' then return null; end if;
  if word_may('tick', 90, 10) then insert into word_world (day, lang, n) values ((now() at time zone 'utc')::date, p_lang, 1) on conflict (day, lang) do update set n = word_world.n + 1; end if;
  select n into v_n from word_world where day = (now() at time zone 'utc')::date and lang = p_lang; return case when v_n >= 1000 then v_n end;
end $$;

/* Set for somebody who never came: gone after a few days, so that there's room for those who are playing */
create or replace function public.word_empty(p_days integer) returns integer language plpgsql security definer set search_path = public as $$
declare v_n integer;
begin
  delete from word_tables t where t.touched_at < now() - make_interval(days => p_days) and t.day < current_date - 1 and not exists (select 1 from word_seats s where s.id = t.id and s.n > 1); get diagnostics v_n = row_count; return v_n;
end $$;

revoke all on function public.word_empty(integer) from public, anon, authenticated; grant execute on function public.word_empty(integer) to service_role;
revoke all on function public.word_ms(timestamptz), public.word_hash(text), public.word_may(text, integer, integer) from public, anon, authenticated;
revoke all on function public.word_lay(text, text, boolean, text, text, text, text, date, boolean, boolean), public.word_sit(text, text, text, boolean, boolean), public.word_see(text, integer), public.word_look(text, text), public.word_slip(text, text, integer), public.word_quote(text, text, integer, text), public.word_plea(text, text, integer, integer), public.word_rise(text, text, integer), public.word_door(text, text, text), public.word_tick(text) from public;
grant execute on function public.word_lay(text, text, boolean, text, text, text, text, date, boolean, boolean), public.word_sit(text, text, text, boolean, boolean), public.word_see(text, integer), public.word_look(text, text), public.word_slip(text, text, integer), public.word_quote(text, text, integer, text), public.word_plea(text, text, integer, integer), public.word_rise(text, text, integer), public.word_door(text, text, text), public.word_tick(text) to anon, authenticated, service_role;
