-- Other Half (docs/other-half.md): one face made of two people, each of whom took half of it. Only the server reads and
-- writes any of this (supabase/functions/belluh-half), and nothing here says who anyone is.

-- One half on its way to the other phone. The picture is in the private bucket `halves`, sealed on the phone that took it;
-- the key is in the link, after the #, so it can't be opened here. A week, then gone.
create table if not exists public.half_packets (
  id text primary key check (id ~ '^[a-z2-9]{12}$'),
  proof text not null check (proof ~ '^[A-Za-z0-9_-]{24}$'),       -- shows that whoever drops it has the link
  lang text check (char_length(lang) <= 12),
  answered_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists half_packets_created on public.half_packets (created_at);

-- A picture two people put up for their friends: both halves, first names, and what each told on the other. Open for a
-- day, gone after a week, or the moment anyone in it says so. The picture is in the public bucket `posters`, under a
-- name nobody can guess.
create table if not exists public.half_votes (
  id text primary key check (id ~ '^[a-z2-9]{10}$'),
  owner text not null check (owner ~ '^[0-9a-f]{64}$'),            -- the hash of a number only the phone that put it up has
  names text[] not null check (cardinality(names) = 2),
  told jsonb not null check (jsonb_typeof(told) = 'array' and pg_column_size(told) < 1000),
  pair smallint not null default 0 check (pair between 0 and 20),
  ends real not null, top real not null,
  file text not null check (char_length(file) <= 60),
  lang text check (char_length(lang) <= 12),
  taps_a integer not null default 0, taps_b integer not null default 0,
  closes_at timestamptz not null default now() + interval '1 day',
  created_at timestamptz not null default now()
);
create index if not exists half_votes_created on public.half_votes (created_at);

-- One tap for each browser: a number it made up itself, tied to nothing
create table if not exists public.half_taps (
  vote text not null references public.half_votes(id) on delete cascade,
  who text not null check (who ~ '^[0-9a-f]{24}$'),
  side smallint not null check (side in (0, 1)),
  primary key (vote, who)
);

-- So one address can't flood it: what was asked, by a hash that changes every day. Kept a day.
create table if not exists public.half_limits (k text not null check (char_length(k) <= 80), at timestamptz not null default now());
create index if not exists half_limits_k on public.half_limits (k, at);

-- How it spreads, in whole numbers for each day and nobody in them: is every picture bringing in the next one?
create table if not exists public.half_days (day date not null, what text not null check (char_length(what) <= 24), n integer not null default 0, primary key (day, what));

alter table public.half_packets enable row level security;
alter table public.half_votes enable row level security;
alter table public.half_taps enable row level security;
alter table public.half_limits enable row level security;
alter table public.half_days enable row level security;
revoke all on public.half_packets, public.half_votes, public.half_taps, public.half_limits, public.half_days from anon, authenticated;

/* Whether this may be asked again, and that it was. One statement, so two at once can't both be the last. */
create or replace function public.half_allowed(p_key text, p_max integer, p_minutes integer) returns boolean
language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  perform pg_advisory_xact_lock(hashtext(p_key));
  select count(*) into n from half_limits where k = p_key and at > now() - make_interval(mins => p_minutes);
  if n >= p_max then return false; end if;
  insert into half_limits (k) values (p_key); return true;
end $$;

create or replace function public.half_count(p_what text) returns void
language sql security definer set search_path = public as $$
  insert into half_days (day, what, n) values ((now() at time zone 'utc')::date, p_what, 1) on conflict (day, what) do update set n = half_days.n + 1;
$$;

/* A tap: the first one from this browser counts, and only while it's open. What comes back is where it stands. */
create or replace function public.half_tap(p_vote text, p_who text, p_side integer) returns table (taps_a integer, taps_b integer, mine smallint, fresh boolean)
language plpgsql security definer set search_path = public as $$
declare v half_votes; got integer := 0;
begin
  select * into v from half_votes where id = p_vote for update;
  if not found then return; end if;
  if p_side in (0, 1) and v.closes_at > now() then
    insert into half_taps (vote, who, side) values (p_vote, p_who, p_side) on conflict do nothing;
    get diagnostics got = row_count;
    if got > 0 then
      update half_votes h set taps_a = h.taps_a + (1 - p_side), taps_b = h.taps_b + p_side where h.id = p_vote returning * into v;
    end if;
  end if;
  return query select v.taps_a, v.taps_b, (select t.side from half_taps t where t.vote = p_vote and t.who = p_who), got > 0;
end $$;

revoke all on function public.half_allowed(text, integer, integer), public.half_count(text), public.half_tap(text, text, integer) from public, anon, authenticated;
grant execute on function public.half_allowed(text, integer, integer), public.half_count(text), public.half_tap(text, text, integer) to service_role;

-- The numbers, for the page only Belluh's owner opens
create or replace function public.admin_half_days() returns table (day date, what text, n integer)
language sql stable security definer set search_path = public as $$
  select d.day, d.what, d.n from public.half_days d
  where d.day > (now() at time zone 'utc')::date - 90 and auth.uid() = 'd95a25a6-e873-41d1-80ef-26258d3ff3b7'::uuid order by d.day;
$$;
revoke all on function public.admin_half_days() from public, anon;
grant execute on function public.admin_half_days() to authenticated;

insert into storage.buckets (id, name, public) values ('halves', 'halves', false), ('posters', 'posters', true) on conflict (id) do nothing;
