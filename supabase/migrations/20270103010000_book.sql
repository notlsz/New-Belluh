-- The book (docs/day.md, "The book"): everybody writes the two of them one line, and it opens on the day they get to where whoever wrote it is now. A couple on day 20,723 is read
-- fifty-six years on. Whoever isn't ahead of them gets a morning: the first one nobody has yet. Names, days and lines are sealed in the browser, and the key is in the link after its #.
-- What this table does is hold them back: a line leaves here for the two of them and nobody else, and not before its day.

create table if not exists public.day_books (
  id text primary key check (id ~ '^[0-9a-f]{24}$'),                 -- the start of the hash of a number only the two of them have
  rev integer not null default 1,
  breaks_at timestamptz,                                             -- they've asked for every seal to be broken: a week after they asked
  created_at timestamptz not null default now(),
  touched_at timestamptz not null default now()
);
create index if not exists day_books_touched on public.day_books (touched_at);
create table if not exists public.day_lines (
  id text not null references public.day_books(id) on delete cascade,
  n smallint not null check (n between 1 and 2000),
  mine text not null check (mine ~ '^[0-9a-f]{64}$'),                -- the hash of a number only the phone that wrote it has
  who text not null check (char_length(who) between 40 and 520),     -- one name or two, and a day: sealed, and read by everybody who has the link
  shut text check (char_length(shut) between 40 and 4000),           -- the line, sealed; none when they only wanted to be on it
  opens date,
  read_at timestamptz,
  at timestamptz not null default now(),
  primary key (id, n)
);
create unique index if not exists day_lines_mine on public.day_lines (id, mine);
create index if not exists day_lines_opens on public.day_lines (opens) where read_at is null;

/* What day it is where somebody is. A clock set wrong is worth a day at the most. */
create or replace function public.day_here(p_tz text) returns date language plpgsql stable set search_path = public as $$
begin return (now() at time zone p_tz)::date; exception when others then return (now() at time zone 'utc')::date; end $$;

/* One line, or only the two of them. `p_opens` is worked out on the phone, which knows what day the two are on; without it, it's the next morning that's free. The same phone changes its own. */
create or replace function public.book_put(p_id text, p_mine text, p_who text, p_shut text default null, p_opens date default null, p_tz text default 'UTC', p_via boolean default false) returns jsonb language plpgsql security definer set search_path = public as $$
declare v_n integer; v_all integer := 0; v_new boolean := false; v_here date := day_here(p_tz); v_opens date := case when p_shut is null then null else p_opens end; v_breaks timestamptz;
begin
  if p_id !~ '^[0-9a-f]{24}$' or p_mine !~ '^[a-z2-9]{32}$' or p_who !~ '^[\w-]+$' or char_length(p_who) not between 40 and 520 or (p_shut is not null and (p_shut !~ '^[\w-]+$' or char_length(p_shut) not between 40 and 4000)) or p_opens < v_here or p_opens > v_here + 40000 then raise exception 'bad request' using errcode = '22023'; end if;
  if not word_may('book', 300, 10) then return jsonb_build_object('many', true); end if;
  select breaks_at into v_breaks from day_books where id = p_id for update;
  if not found then
    if (select reltuples from pg_class where oid = 'public.day_lines'::regclass) >= 200000 then return jsonb_build_object('many', true); end if;
    insert into day_books (id) values (p_id) on conflict do nothing; perform 1 from day_books where id = p_id for update;
  end if;
  if v_breaks <= now() then return jsonb_build_object('full', true); end if;
  select n into v_n from day_lines where id = p_id and mine = word_hash(p_mine);
  if v_n is null then
    select coalesce(max(n), 0) + 1, count(*) into v_n, v_all from day_lines where id = p_id; if v_all >= 400 or v_n > 2000 then return jsonb_build_object('full', true); end if; v_new := true;
  end if;
  if p_shut is not null and v_opens is null then select min(d)::date into v_opens from generate_series(v_here + 1, v_here + 800, interval '1 day') d where not exists (select 1 from day_lines l where l.id = p_id and l.opens = d::date and l.n <> v_n); end if;
  insert into day_lines (id, n, mine, who, shut, opens) values (p_id, v_n, word_hash(p_mine), p_who, p_shut, v_opens)
    on conflict (id, n) do update set who = excluded.who, shut = excluded.shut, opens = excluded.opens where day_lines.read_at is null;
  if v_new then if v_all = 0 then perform half_count('book'); if p_via then perform half_count('book_via'); end if; end if; if p_shut is not null then perform half_count('line'); end if; if v_all = 3 then perform half_count('book_four'); end if; end if;
  update day_books set rev = rev + 1, touched_at = now() where id = p_id; return jsonb_build_object('n', v_n, 'on', v_opens);
end $$;
/* Who's written, and when each one opens; never what. A few bytes while nothing has changed. */
create or replace function public.book_all(p_id text, p_rev integer default null) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v day_books;
begin
  select * into v from day_books where id = p_id; if not found then return jsonb_build_object('rev', 0, 'lines', '[]'::jsonb); end if; if v.rev = p_rev then return jsonb_build_object('rev', v.rev); end if;
  return jsonb_build_object('rev', v.rev, 'breaks', v.breaks_at, 'lines', (select coalesce(jsonb_agg(jsonb_build_object('n', n, 'who', who, 'on', opens, 'read', read_at is not null) order by n), '[]'::jsonb) from day_lines where id = p_id));
end $$;
/* One line, for the two of them: whoever has the number the book's name was made from. Not before its day, unless every seal has been broken. */
create or replace function public.book_line(p_id text, p_owner text, p_n integer, p_tz text default 'UTC') returns jsonb language plpgsql security definer set search_path = public as $$
declare v day_lines; v_open boolean;
begin
  if p_owner !~ '^[a-z2-9]{32}$' or left(word_hash(p_owner), 24) <> p_id then return null; end if;
  select * into v from day_lines where id = p_id and n = p_n; if not found or v.shut is null then return null; end if; select coalesce(breaks_at <= now(), false) into v_open from day_books where id = p_id;
  if v.opens > day_here(p_tz) and not v_open then return jsonb_build_object('on', v.opens); end if;
  if v.read_at is null then update day_lines set read_at = now() where id = p_id and n = p_n and read_at is null; if found then perform half_count('line_open'); update day_books set rev = rev + 1 where id = p_id; end if; end if;
  return jsonb_build_object('on', v.opens, 'shut', v.shut);
end $$;
/* Off it: by the two of them, or by the phone that wrote it */
create or replace function public.book_out(p_id text, p_key text, p_n integer) returns boolean language plpgsql security definer set search_path = public as $$
begin
  if p_key !~ '^[a-z2-9]{32}$' then return false; end if;
  delete from day_lines where id = p_id and n = p_n and (left(word_hash(p_key), 24) = p_id or mine = word_hash(p_key)); if not found then return false; end if;
  update day_books set rev = rev + 1, touched_at = now() where id = p_id; return true;
end $$;
/* Every seal at once, a week after it's asked for, or not after all. For when they have to, not for when they're curious. */
create or replace function public.book_break(p_id text, p_owner text, p_yes boolean) returns jsonb language plpgsql security definer set search_path = public as $$
declare v timestamptz;
begin
  if p_owner !~ '^[a-z2-9]{32}$' or left(word_hash(p_owner), 24) <> p_id then return null; end if;
  if p_yes then update day_books set breaks_at = coalesce(breaks_at, now() + interval '7 days'), rev = rev + 1, touched_at = now() where id = p_id;
  else update day_books set breaks_at = null, rev = rev + 1, touched_at = now() where id = p_id and breaks_at > now(); end if;
  select breaks_at into v from day_books where id = p_id; return jsonb_build_object('breaks', v);
end $$;

/* The same book kept in Belluh, on both phones. Its key and its number are kept with it (the privacy policy says so); what holds a line back until its day is still book_line. */
create table if not exists public.couple_books (
  id text primary key references public.day_books(id) on delete cascade,
  a uuid references auth.users(id) on delete set null,               -- whoever kept it
  b uuid references auth.users(id) on delete set null,               -- the other one, once both are in
  owner text not null check (owner ~ '^[a-z2-9]{32}$'),
  key text not null check (key ~ '^[\w-]{22}$'),
  since date not null,                                               -- the day the two of them count from in it
  told_a date, told_b date,                                          -- the last day their phone was told about
  created_at timestamptz not null default now()
);
create index if not exists couple_books_a on public.couple_books (a);
create index if not exists couple_books_b on public.couple_books (b);
/* When neither of them is here any more, nor is it */
create or replace function public.couple_book_gone() returns trigger language plpgsql security definer set search_path = public as $$ begin if new.a is null and new.b is null then delete from day_books where id = new.id; end if; return null; end $$;
drop trigger if exists couple_book_gone on public.couple_books;
create trigger couple_book_gone after update on public.couple_books for each row execute function public.couple_book_gone();

create or replace function public.book_keep(p_id text, p_owner text, p_key text, p_since date) returns boolean language plpgsql security definer set search_path = public as $$
declare v_me uuid := auth.uid(); v_two uuid;
begin
  if v_me is null then raise exception 'sign in' using errcode = '42501'; end if; v_two := other_one(v_me);
  if p_owner !~ '^[a-z2-9]{32}$' or left(word_hash(p_owner), 24) <> p_id or p_key !~ '^[\w-]{22}$' or p_since is null or (select count(*) from couple_books where v_me in (a, b)) >= 5 then return false; end if;
  insert into day_books (id) values (p_id) on conflict do nothing;
  insert into couple_books (id, a, b, owner, key, since) values (p_id, v_me, v_two, p_owner, p_key, p_since) on conflict (id) do update set b = coalesce(couple_books.b, case when couple_books.a = v_me then v_two when couple_books.a = v_two then v_me end); return true;
end $$;
/* Theirs, for as long as they're together; before the other one is in, whoever kept it sees it alone */
create or replace function public.books_ours() returns jsonb language plpgsql security definer set search_path = public as $$
declare v_me uuid := auth.uid(); v_two uuid;
begin
  if v_me is null then return '[]'::jsonb; end if; v_two := other_one(v_me); if v_two is not null then update couple_books set b = v_two where a = v_me and b is null; update couple_books set b = v_me where a = v_two and b is null; end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'owner', owner, 'key', key, 'since', since) order by created_at desc), '[]'::jsonb) from couple_books where (a = v_me and b is not distinct from v_two) or (b = v_me and a is not distinct from v_two));
end $$;
/* Put away for good, by either of them. Nobody who wrote in it is told. */
create or replace function public.book_end(p_id text, p_owner text) returns boolean language plpgsql security definer set search_path = public as $$
begin if p_owner !~ '^[a-z2-9]{32}$' or left(word_hash(p_owner), 24) <> p_id then return false; end if; delete from day_books where id = p_id; return found; end $$;
/* Whose lines open about now, for the two phones that are told at nine in the morning (_shared/lettertell.ts) */
create or replace function public.lines_today(p_users uuid[]) returns table (id text, a uuid, b uuid, opens date, told_a date, told_b date) language sql stable security definer set search_path = public as $$
  select distinct c.id, c.a, c.b, l.opens, c.told_a, c.told_b from couple_books c join day_lines l on l.id = c.id where (c.a = any(p_users) or c.b = any(p_users)) and l.shut is not null and l.read_at is null and l.opens between (now() at time zone 'utc')::date - 1 and (now() at time zone 'utc')::date + 1 $$;

-- ---------- The numbers, with the books in them ----------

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
    'lists', (select count(*) from (select id from day_twos group by id having count(*) >= 4) x) + (select count(*) from (select id from day_lines group by id having count(*) >= 4) x),
    'kept', (select jsonb_build_object('of', count(*), 'n', count(*) filter (where days >= 100)) from (select t.a, (select count(distinct d) from (select (e.created_at at time zone 'utc')::date d from journal_entries e where e.user_id in (t.a, t.b) union select k.day from kisses k where k.owner in (t.a, t.b)) y) days from twos_since() t) x),
    'zones', (select coalesce(jsonb_object_agg(timezone, n), '{}'::jsonb) from (select s.timezone, count(*) n from twos_since() c join agent_settings s on s.user_id = c.a group by 1 order by 2 desc limit 200) x),
    'dated', (select jsonb_build_object('of', count(*), 'n', count(*) filter (where exists (select 1 from subscriptions s where s.payer in (user_a, user_b) and s.status = 'active' and s.amount > 0))) from (select user_a, user_b from date_nights where status = 'on' and starts_at < now() and user_b is not null group by 1, 2 having count(*) >= 2) x),
    'paying', (select count(*) from subscriptions where status = 'active' and amount > 0),
    'miss', (select jsonb_build_object('very', count(*) filter (where how = 2), 'little', count(*) filter (where how = 1), 'no', count(*) filter (where how = 0)) from misses),
    'said', (select coalesce(jsonb_agg(jsonb_build_object('how', how, 'why', why, 'lang', lang, 'on', at::date) order by at desc), '[]'::jsonb) from (select * from misses where why is not null order by at desc limit 40) x),
    'places', (select coalesce(jsonb_agg(place_view(code) || jsonb_build_object('open', open) order by created_at desc), '[]'::jsonb) from places)) into v;
  return v;
end $$;

-- ---------- What goes by itself, and who may do what ----------

create or replace function public.day_sweep() returns integer language plpgsql security definer set search_path = public as $$
declare v_n integer; v_all integer := 0;
begin
  delete from day_answers where created_at < now() - interval '60 days'; get diagnostics v_n = row_count; v_all := v_all + v_n;
  delete from day_tables where not kept and touched_at < now() - interval '365 days'; get diagnostics v_n = row_count; v_all := v_all + v_n;
  delete from day_lists where touched_at < now() - interval '3 years'; get diagnostics v_n = row_count; v_all := v_all + v_n;
  delete from day_letters l where opens < now() - interval '3 years' and not exists (select 1 from couple_letters c where c.id = l.id); get diagnostics v_n = row_count; v_all := v_all + v_n;
  -- A book that isn't kept in Belluh stays until three years after its last line has opened, however long that is
  delete from day_books b where touched_at < now() - interval '3 years' and not exists (select 1 from couple_books c where c.id = b.id) and not exists (select 1 from day_lines l where l.id = b.id and l.opens > now() - interval '3 years'); get diagnostics v_n = row_count; v_all := v_all + v_n;
  delete from place_twos where at < now() - interval '400 days'; get diagnostics v_n = row_count; return v_all + v_n;
end $$;

do $$ declare t text; begin
  foreach t in array array['day_books', 'day_lines', 'couple_books'] loop
    execute format('alter table public.%I enable row level security', t); execute format('revoke all on public.%I from anon, authenticated', t); execute format('grant select, insert, update, delete on public.%I to service_role', t);
  end loop; end $$;
revoke all on function public.day_here(text), public.book_put(text, text, text, text, date, text, boolean), public.book_all(text, integer), public.book_line(text, text, integer, text), public.book_out(text, text, integer), public.book_break(text, text, boolean), public.book_end(text, text), public.couple_book_gone(), public.book_keep(text, text, text, date), public.books_ours(), public.lines_today(uuid[]), public.numbers(text), public.day_sweep() from public, anon, authenticated;
grant execute on function public.book_put(text, text, text, text, date, text, boolean), public.book_all(text, integer), public.book_line(text, text, integer, text), public.book_out(text, text, integer), public.book_break(text, text, boolean), public.book_end(text, text), public.numbers(text) to anon, authenticated, service_role;
grant execute on function public.book_keep(text, text, text, date), public.books_ours() to authenticated;
grant execute on function public.day_here(text), public.lines_today(uuid[]), public.day_sweep() to service_role;
