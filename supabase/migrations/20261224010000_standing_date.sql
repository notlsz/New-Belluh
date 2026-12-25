-- The standing date: one evening, every week or two, that neither of them had to plan (supabase/functions/_shared/dates.ts),
-- and Duo, the plan that keeps them coming (belluh-pay). Only the server reads and writes these tables: what one person
-- asked to avoid, how each felt about an evening and who pays never reach the other, so the app gets its view from
-- belluh-agent and there are no policies here on purpose.

-- ---------- 1. what the two of them set up ----------

create table if not exists public.date_rhythms (
  id           uuid primary key default gen_random_uuid(),
  user_a       uuid not null references auth.users(id) on delete cascade,   -- the couple, smaller id first; one person until their partner joins
  user_b       uuid references auth.users(id) on delete cascade,
  started_by   uuid not null references auth.users(id) on delete cascade,
  every        text not null default 'two_weeks' check (every in ('week', 'two_weeks', 'month')),
  hour         text check (hour ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),       -- null: when people there go out
  budget       integer check (budget >= 0),                                 -- for both of them, in their money; null: no limit
  apart        boolean not null default false,                              -- they live in different places
  guest_place  text check (char_length(guest_place) <= 80),                 -- where a partner who hasn't joined, or hasn't said, lives
  guest_lat    double precision,
  guest_lng    double precision,
  guest_country text check (char_length(guest_country) <= 2),
  guest_tz     text check (char_length(guest_tz) <= 64),
  paused_at    timestamptz,
  not_before   timestamptz,                                                 -- when Bella looks again; set after every try, whatever the reason
  keep_asked_at timestamptz,                                                -- when she asked whether to go on after the free ones
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  check (user_b is null or user_a < user_b)
);
create unique index if not exists date_rhythms_pair on public.date_rhythms (user_a, user_b) where user_b is not null;
create unique index if not exists date_rhythms_alone on public.date_rhythms (user_a) where user_b is null;
create index if not exists date_rhythms_user_b on public.date_rhythms (user_b);
create index if not exists date_rhythms_started_by on public.date_rhythms (started_by);

-- Each person's own side: the evenings that suit them, where they are, and what to avoid (never shown to the other)
create table if not exists public.date_prefs (
  user_id     uuid primary key references auth.users(id) on delete cascade,
  evenings    smallint[] not null default '{}' check (evenings <@ array[0, 1, 2, 3, 4, 5, 6]::smallint[]),   -- 0 is Sunday; empty: hasn't said
  place       text check (char_length(place) <= 80),
  lat         double precision,
  lng         double precision,
  country     text check (char_length(country) <= 2),
  avoid       text check (char_length(avoid) <= 200),
  updated_at  timestamptz not null default now()
);

-- ---------- 2. the evenings ----------

create table if not exists public.date_nights (
  id          uuid primary key default gen_random_uuid(),
  rhythm_id   uuid references public.date_rhythms(id) on delete set null,
  user_a      uuid not null references auth.users(id) on delete cascade,
  user_b      uuid references auth.users(id) on delete cascade,
  on_day      date not null,                                 -- on the calendar of whoever started the rhythm
  starts_at   timestamptz not null,
  apart       boolean not null default false,
  idea        jsonb not null check (jsonb_typeof(idea) = 'object'),
  spare       jsonb not null default '[]' check (jsonb_typeof(spare) = 'array'),
  tried       text[] not null default '{}',
  swaps       smallint not null default 0,
  status      text not null default 'open' check (status in ('open', 'on', 'off')),
  in_a        timestamptz,                                   -- when each said "I'm in"
  in_b        timestamptz,
  no_by       uuid references auth.users(id) on delete set null,
  felt_a      text check (felt_a in ('loved', 'fine', 'not_us')),
  felt_b      text check (felt_b in ('loved', 'fine', 'not_us')),
  said        jsonb not null default '{}',                   -- what Bella has told whom, so nothing goes out twice
  plan_id     uuid references public.plans(id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
-- One idea at a time for a couple, however many runs overlap
create unique index if not exists date_nights_one_open on public.date_nights (rhythm_id, on_day) where status <> 'off';
create index if not exists date_nights_pair on public.date_nights (user_a, user_b, starts_at desc);
create index if not exists date_nights_user_b on public.date_nights (user_b);
create index if not exists date_nights_no_by on public.date_nights (no_by);
create index if not exists date_nights_plan on public.date_nights (plan_id);

-- What's around a place, from OpenStreetMap, kept for a month: public map data only, and nothing about who asked
create table if not exists public.date_areas (
  key         text primary key check (char_length(key) <= 160),
  data        jsonb not null,
  fetched_at  timestamptz not null default now()
);
create index if not exists date_areas_fetched_at on public.date_areas (fetched_at);

-- A table booked for one of these evenings: it belongs to the evening, which already has its place in the calendar and its reminder
alter table public.bookings add column if not exists night_id uuid references public.date_nights(id) on delete set null;
create index if not exists bookings_night on public.bookings (night_id) where night_id is not null;

-- ---------- 3. Duo ----------

create table if not exists public.subscriptions (
  id          text primary key check (char_length(id) <= 120),               -- Stripe's own id for it
  payer       uuid references auth.users(id) on delete set null,             -- covers the payer and whoever they're connected to
  customer    text not null check (char_length(customer) <= 120),
  status      text not null check (char_length(status) <= 40),
  every       text not null default 'month' check (every in ('month', 'year')),
  currency    text not null check (char_length(currency) = 3),
  amount      integer not null check (amount >= 0),
  paid_until  timestamptz,
  ending      boolean not null default false,                                -- canceled, and still theirs until paid_until
  reminded_at timestamptz,                                                   -- told that it renews (once a year)
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists subscriptions_payer on public.subscriptions (payer);

-- ---------- 4. only the server ----------

do $$
declare t text;
begin
  foreach t in array array['date_rhythms', 'date_prefs', 'date_nights', 'date_areas', 'subscriptions'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end $$;

-- Marks something as told to one of them ("a" or "b"), and says whether this call was the first to do it
create or replace function public.date_say_once(p_night uuid, p_who text, p_what text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare v_key text := p_who || ':' || p_what; v_rows integer;
begin
  update public.date_nights set said = said || jsonb_build_object(v_key, to_jsonb(now()))
   where id = p_night and not (said ? v_key);
  get diagnostics v_rows = row_count;
  return v_rows > 0;
end $$;
revoke all on function public.date_say_once(uuid, text, text) from public, anon, authenticated;
grant execute on function public.date_say_once(uuid, text, text) to service_role;

-- ---------- 5. when a partner joins, or leaves ----------

-- Somebody can ask Bella for a first date before their partner is here: the date is then the invitation. When the
-- partner joins, the rhythm and the evening become the two of theirs, with the first person's "I'm in" kept.
create or replace function public.date_rhythm_joins() returns trigger
language plpgsql security definer set search_path = '' as $$
declare r record; v_a uuid := least(new.user_id, new.partner_id); v_b uuid := greatest(new.user_id, new.partner_id);
begin
  if new.status <> 'connected' or (tg_op = 'UPDATE' and old.status = 'connected') or v_a is null or v_a = v_b then return new; end if;
  for r in select * from public.date_rhythms where user_b is null and user_a in (v_a, v_b) order by created_at loop
    if exists (select 1 from public.date_rhythms where user_a = v_a and user_b = v_b) then
      update public.date_nights set status = 'off', updated_at = now() where rhythm_id = r.id and status = 'open';
      delete from public.date_rhythms where id = r.id;
    else
      update public.date_nights n set
        user_a = v_a, user_b = v_b,
        in_a = case when r.user_a = v_a then n.in_a end, in_b = case when r.user_a = v_b then n.in_a end,
        said = case when r.user_a = v_a then n.said else (
          select coalesce(jsonb_object_agg(regexp_replace(k, '^a:', 'b:'), v), '{}'::jsonb) from jsonb_each(n.said) as e(k, v)) end,
        updated_at = now()
      where n.rhythm_id = r.id;
      update public.date_rhythms set user_a = v_a, user_b = v_b, not_before = null, updated_at = now() where id = r.id;
    end if;
  end loop;
  return new;
exception when others then
  -- Connecting two people must never fail over this
  raise warning 'date_rhythm_joins: %', sqlerrm;
  return new;
end $$;
revoke all on function public.date_rhythm_joins() from public, anon, authenticated;
drop trigger if exists date_rhythm_joins on public.partner_connections;
create trigger date_rhythm_joins after insert or update of status on public.partner_connections
  for each row execute function public.date_rhythm_joins();

-- When two people part, Bella plans nothing more for them, and what was coming is called off without a word
create or replace function public.date_rhythm_ends() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_a uuid := least(old.user_id, old.partner_id); v_b uuid := greatest(old.user_id, old.partner_id);
begin
  if old.status = 'connected' then
    update public.date_nights set status = 'off', updated_at = now() where user_a = v_a and user_b = v_b and status <> 'off' and starts_at > now();
    update public.plans set status = 'cancelled', updated_at = now()
     where id in (select plan_id from public.date_nights where user_a = v_a and user_b = v_b and starts_at > now() and plan_id is not null);
    delete from public.date_rhythms where user_a = v_a and user_b = v_b;
  end if;
  return old;
exception when others then
  raise warning 'date_rhythm_ends: %', sqlerrm;
  return old;
end $$;
revoke all on function public.date_rhythm_ends() from public, anon, authenticated;
drop trigger if exists date_rhythm_ends on public.partner_connections;
create trigger date_rhythm_ends after delete on public.partner_connections
  for each row execute function public.date_rhythm_ends();

-- ---------- 6. the date on the invitation ----------

-- What somebody sees when their partner's link carries a date: the day and what it is, never where. The place comes once
-- they've joined, because a link can be passed on and where two people will be on Thursday isn't for anyone else.
create or replace function public.invite_date(p_token text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'starts_at', n.starts_at,
    'apart', n.apart,
    'lang', n.idea ->> 'lang',
    'words', (select jsonb_object_agg(w.key, jsonb_build_object('title', case when n.idea ->> 'plain' = 'true' then null else w.value ->> 'title' end)) from jsonb_each(n.idea -> 'words') w)
  )
  from public.partner_invites i
  join public.date_nights n on n.user_a = i.inviter and n.user_b is null
  where i.token = p_token and i.used_by is null and i.expires_at > now()
    and n.status = 'open' and n.in_a is not null and n.starts_at > now()
  order by n.starts_at limit 1
$$;
revoke all on function public.invite_date(text) from public;
grant execute on function public.invite_date(text) to anon, authenticated;
