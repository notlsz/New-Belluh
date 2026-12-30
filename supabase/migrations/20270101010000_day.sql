-- What day are you two on? (docs/day.md). Two things a link needs somewhere to meet, and nothing else:
--   an answer: whoever was asked has said which day it started. Both answers, sealed. Whoever asked sends nothing at all, so a question nobody answers was never here.
--   a table: who's coming to dinner on somebody's day 999,999. It's there from the first guest on. The two of them, and the date, are only in the link.
-- The pages call the database itself (/rest/v1/rpc/day_*), like Don't say it (20261228010000_word.sql): there's no function in front of it to count. Names are sealed in
-- the browser, and the key is in the link after its #. What's left is a number, what somebody brings, and a time.
create table if not exists public.day_answers (
  id text primary key check (id ~ '^[a-z2-9]{12}$'),
  said text not null check (char_length(said) between 60 and 700),   -- both answers, sealed
  settled smallint check (settled in (0, 1)),                        -- whose day they count from: 0 whoever asked, 1 whoever was asked
  created_at timestamptz not null default now()
);
create index if not exists day_answers_created on public.day_answers (created_at);
create table if not exists public.day_tables (
  id text primary key check (id ~ '^[0-9a-f]{24}$'),                 -- the start of the hash of a number only the two of them have: whoever knows it can take a name off
  rev integer not null default 1,
  kept boolean not null default false,                               -- they have a Belluh, so it stays
  created_at timestamptz not null default now(),
  touched_at timestamptz not null default now()
);
create index if not exists day_tables_touched on public.day_tables (touched_at);
create table if not exists public.day_guests (
  id text not null references public.day_tables(id) on delete cascade,
  n smallint not null check (n between 1 and 2000),
  mine text not null check (mine ~ '^[0-9a-f]{64}$'),                -- the hash of a number only the guest's own phone has
  name text not null check (char_length(name) between 40 and 300),
  brings smallint not null check (brings between 0 and 11),
  at timestamptz not null default now(),
  primary key (id, n)
);
create unique index if not exists day_guests_mine on public.day_guests (id, mine);
alter table public.day_answers enable row level security;
alter table public.day_tables enable row level security;
alter table public.day_guests enable row level security;
revoke all on public.day_answers, public.day_tables, public.day_guests from anon, authenticated;
grant select, insert, update, delete on public.day_answers, public.day_tables, public.day_guests to service_role;

/* Whoever was asked has said it. The first answer counts; the same one can come twice, when a phone wasn't sure that it got through. */
create or replace function public.day_answer(p_id text, p_said text) returns jsonb language plpgsql security definer set search_path = public as $$
declare v_had text;
begin
  if p_id !~ '^[a-z2-9]{12}$' or p_said !~ '^[\w-]+$' then raise exception 'bad request' using errcode = '22023'; end if;
  select said into v_had from day_answers where id = p_id; if found then return jsonb_build_object('ok', v_had = p_said, 'taken', v_had <> p_said); end if;
  -- About half a KB each, on a plan that ends at 500 MB: beyond this many at a time the link itself still carries both answers (src/lib/day/link.ts)
  if not word_may('day', 60, 10) or (select reltuples from pg_class where oid = 'public.day_answers'::regclass) >= 200000 then return jsonb_build_object('many', true); end if;
  insert into day_answers (id, said) values (p_id, p_said) on conflict do nothing; if not found then return jsonb_build_object('taken', true); end if;
  perform half_count('day_answered'); return jsonb_build_object('ok', true);
end $$;
/* Has it been said? Asked every few seconds by whoever's waiting. */
create or replace function public.day_look(p_id text) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('said', said, 'settled', settled) from day_answers where id = p_id $$;
/* Which of the two days counts. Either of them says so, and the last word is the last word. */
create or replace function public.day_settle(p_id text, p_side integer) returns boolean language plpgsql security definer set search_path = public as $$
begin if p_side not in (0, 1) then return false; end if; update day_answers set settled = p_side where id = p_id; return found; end $$;

/* Somebody's coming. The same phone keeps its place and may change its mind about what it brings. */
create or replace function public.day_come(p_id text, p_mine text, p_name text, p_brings integer, p_via boolean default false) returns jsonb language plpgsql security definer set search_path = public as $$
declare v_n integer; v_all integer;
begin
  if p_id !~ '^[0-9a-f]{24}$' or p_mine !~ '^[a-z2-9]{32}$' or p_name !~ '^[\w-]+$' or p_brings not between 0 and 11 then raise exception 'bad request' using errcode = '22023'; end if;
  if not word_may('come', 240, 10) then return jsonb_build_object('many', true); end if;
  perform 1 from day_tables where id = p_id for update;
  if not found then
    if (select reltuples from pg_class where oid = 'public.day_guests'::regclass) >= 600000 then return jsonb_build_object('many', true); end if;
    insert into day_tables (id) values (p_id) on conflict do nothing; perform 1 from day_tables where id = p_id for update; perform half_count('day_table'); if p_via then perform half_count('day_via'); end if;
  end if;
  update day_guests set name = p_name, brings = p_brings where id = p_id and mine = word_hash(p_mine) returning n into v_n;
  if v_n is null then
    select coalesce(max(n), 0), count(*) into v_n, v_all from day_guests where id = p_id; if v_all >= 500 or v_n >= 2000 then return jsonb_build_object('full', true); end if; v_n := v_n + 1;
    insert into day_guests (id, n, mine, name, brings) values (p_id, v_n, word_hash(p_mine), p_name, p_brings); perform half_count('day_guest');
  end if;
  update day_tables set rev = rev + 1, touched_at = now() where id = p_id; return jsonb_build_object('n', v_n);
end $$;
/* Who's coming: how many, and the last sixty of them by name. A few bytes while nothing has changed. */
create or replace function public.day_who(p_id text, p_rev integer default null) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v_rev integer;
begin
  select rev into v_rev from day_tables where id = p_id; if not found then return jsonb_build_object('rev', 0, 'all', 0, 'guests', '[]'::jsonb); end if;
  if v_rev = p_rev then return jsonb_build_object('rev', v_rev); end if;
  return jsonb_build_object('rev', v_rev, 'all', (select count(*) from day_guests where id = p_id),
    'guests', (select coalesce(jsonb_agg(jsonb_build_object('n', g.n, 'name', g.name, 'brings', g.brings) order by g.n desc), '[]'::jsonb) from (select n, name, brings from day_guests where id = p_id order by n desc limit 60) g));
end $$;
/* Off the list: by the two whose evening it is, or by the guest. */
create or replace function public.day_off(p_id text, p_key text, p_n integer) returns boolean language plpgsql security definer set search_path = public as $$
begin
  if p_key !~ '^[a-z2-9]{32}$' then return false; end if;
  delete from day_guests where id = p_id and n = p_n and (left(word_hash(p_key), 24) = p_id or mine = word_hash(p_key)); if not found then return false; end if;
  update day_tables set rev = rev + 1, touched_at = now() where id = p_id; return true;
end $$;
/* The two of them have a Belluh now, so their table stays; or they put all of it away */
create or replace function public.day_keep(p_id text, p_key text, p_keep boolean) returns boolean language plpgsql security definer set search_path = public as $$
begin
  if p_key !~ '^[a-z2-9]{32}$' or left(word_hash(p_key), 24) <> p_id then return false; end if;
  if p_keep then insert into day_tables (id, kept) values (p_id, true) on conflict (id) do update set kept = true; else delete from day_tables where id = p_id; end if; return true;
end $$;
/* Every hour, by belluh-nudges: answers go after two months, tables nobody has come to for a year unless they're kept */
create or replace function public.day_sweep() returns integer language plpgsql security definer set search_path = public as $$
declare v_n integer; v_m integer;
begin
  delete from day_answers where created_at < now() - interval '60 days'; get diagnostics v_n = row_count;
  delete from day_tables where not kept and touched_at < now() - interval '365 days'; get diagnostics v_m = row_count; return v_n + v_m;
end $$;

revoke all on function public.day_sweep() from public, anon, authenticated; grant execute on function public.day_sweep() to service_role;
revoke all on function public.day_answer(text, text), public.day_look(text), public.day_settle(text, integer), public.day_come(text, text, text, integer, boolean), public.day_who(text, integer), public.day_off(text, text, integer), public.day_keep(text, text, boolean) from public;
grant execute on function public.day_answer(text, text), public.day_look(text), public.day_settle(text, integer), public.day_come(text, text, text, integer, boolean), public.day_who(text, integer), public.day_off(text, text, integer), public.day_keep(text, text, boolean) to anon, authenticated, service_role;
