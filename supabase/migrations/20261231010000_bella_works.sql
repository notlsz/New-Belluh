-- Bella does more, and none of it out of sight (docs/belluh-agent.md, "What she can do by herself"):
--   what she does later or again and again (errands), what the two of you couldn't agree on (settles), when each is taken, read from a
--   calendar they linked (calendar_links), what undoes each thing she did, and a day laid out part by part.

-- ---------- 1. errands ----------
create table if not exists public.errands (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  title       text not null check (char_length(title) between 2 and 90),
  say         text check (char_length(say) <= 280),                          -- a plain reminder: these words, whatever happens
  todo        text check (char_length(todo) <= 500),                         -- else what she does when its time comes
  only_if     text check (char_length(only_if) <= 200),
  next_at     timestamptz not null,
  first_day   date not null,                                                 -- the day it began, so the 31st is the 31st again after February
  every       text check (every in ('day', 'weekday', 'week', 'two_weeks', 'month', 'year')),
  clock       text not null check (clock ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  tz          text not null check (char_length(tz) <= 64),
  until_on    date,
  status      text not null default 'waiting' check (status in ('waiting', 'working', 'done', 'stopped')),
  runs        integer not null default 0,
  tries       smallint not null default 0,
  last_at     timestamptz,
  last_said   text check (char_length(last_said) <= 600),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  check (say is not null or todo is not null)
);
create index if not exists errands_due on public.errands (next_at) where status = 'waiting';
create index if not exists errands_user on public.errands (user_id, status, next_at);
alter table public.errands enable row level security;
revoke all on public.errands from anon, authenticated;
drop policy if exists errands_own on public.errands;
create policy errands_own on public.errands for select to authenticated using (user_id = auth.uid());
grant select on public.errands to authenticated;
grant select, insert, update, delete on public.errands to service_role;

-- ---------- 2. settling it ----------
-- Neither of the two can read this table: what the other one swiped is in it. The functions below say what each may know.
create table if not exists public.settles (
  id          uuid primary key default gen_random_uuid(),
  by_user     uuid not null references auth.users(id) on delete cascade,
  user_a      uuid not null references auth.users(id) on delete cascade,
  user_b      uuid references auth.users(id) on delete cascade,              -- null: one phone, passed from one to the other
  question    text not null check (char_length(question) between 3 and 90),
  options     jsonb not null check (jsonb_typeof(options) = 'array' and jsonb_array_length(options) between 3 and 10),
  one         boolean not null default true,                                 -- the first both want ends it
  swiped_a    jsonb not null default '[]' check (jsonb_typeof(swiped_a) = 'array'),
  swiped_b    jsonb not null default '[]' check (jsonb_typeof(swiped_b) = 'array'),
  status      text not null default 'open' check (status in ('open', 'settled', 'none', 'closed')),
  both_want   smallint[] not null default '{}',
  sent_at     timestamptz,                                                   -- when whoever asked began to swipe: not before that does the other one have the cards
  told_at     timestamptz,
  seen_a      timestamptz,
  seen_b      timestamptz,
  created_at  timestamptz not null default now(),
  settled_at  timestamptz,
  check (user_b is null or user_a < user_b)
);
create index if not exists settles_a on public.settles (user_a, created_at desc);
create index if not exists settles_b on public.settles (user_b, created_at desc);
create index if not exists settles_by on public.settles (by_user, created_at desc);
alter table public.settles enable row level security;
revoke all on public.settles from anon, authenticated;
grant select, insert, update, delete on public.settles to service_role;

/* What one of them may see: their own swipes, whether the other has been through all of them, and what both want once it's settled. */
create or replace function public.settle_said(s public.settles, p_me uuid) returns jsonb language plpgsql stable set search_path = public, pg_temp as $$
declare v_a boolean := s.user_a = p_me; n integer := jsonb_array_length(s.options);
  v_mine jsonb := case when s.user_a = p_me then s.swiped_a else s.swiped_b end; v_theirs jsonb := case when s.user_a = p_me then s.swiped_b else s.swiped_a end;
begin
  return jsonb_build_object('id', s.id, 'question', s.question, 'options', s.options, 'one', s.one, 'status', s.status, 'mine_asked', s.by_user = p_me, 'sent', s.sent_at is not null,
    'second', s.by_user <> p_me, 'phone', s.user_b is null, 'mine', case when s.user_b is null then s.swiped_a else v_mine end,
    -- One phone: the second one's swipes are played on it too, so the app has to know how far they are
    'after', case when s.user_b is null then s.swiped_b end,
    'theirs_done', (select count(*) from jsonb_array_elements(v_theirs) x where x <> 'null'::jsonb) >= n,
    'both', case when s.status = 'settled' then to_jsonb(s.both_want) else '[]'::jsonb end, 'at', s.created_at, 'settled_at', s.settled_at,
    'seen', case when v_a then s.seen_a is not null else s.seen_b is not null end);
end $$;
revoke all on function public.settle_said(public.settles, uuid) from public, anon, authenticated;

/* What's open between them, and what was settled in the last three days */
create or replace function public.settle_list() returns jsonb language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce(jsonb_agg(public.settle_said(s, auth.uid()) order by s.created_at desc), '[]'::jsonb) from (
    select * from settles where (user_a = auth.uid() or user_b = auth.uid()) and (by_user = auth.uid() or sent_at is not null) and status <> 'closed'
      and (case when status = 'open' then created_at > now() - interval '7 days' else settled_at > now() - interval '3 days' end)
      and (user_b is null or public.are_partners(user_a, user_b)) order by created_at desc limit 6) s
$$;

create or replace function public.settle_one(p_id uuid) returns jsonb language sql stable security definer set search_path = public, pg_temp as $$
  select public.settle_said(s, auth.uid()) from settles s where id = p_id and (user_a = auth.uid() or user_b = auth.uid()) and (by_user = auth.uid() or sent_at is not null) and (user_b is null or public.are_partners(user_a, user_b))
$$;

/* One swipe. A card the other one already wants, wanted now too, settles it there and then; else it's settled when both have been through all of them. */
create or replace function public.settle_swipe(p_id uuid, p_card integer, p_yes boolean, p_second boolean default false) returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare s settles; n integer; v_a boolean; v_x jsonb; v_y jsonb; v_both smallint[];
begin
  select * into s from settles where id = p_id and (user_a = auth.uid() or user_b = auth.uid()) and (by_user = auth.uid() or sent_at is not null) for update;
  if s.id is null or (s.user_b is not null and not public.are_partners(s.user_a, s.user_b)) then raise exception 'not yours'; end if;
  n := jsonb_array_length(s.options);
  if s.status <> 'open' or p_card < 0 or p_card >= n then return public.settle_said(s, auth.uid()); end if;
  v_a := case when s.user_b is null then not p_second else s.user_a = auth.uid() end;
  v_x := case when v_a then s.swiped_a else s.swiped_b end; v_y := case when v_a then s.swiped_b else s.swiped_a end;
  v_x := (select jsonb_agg(case when i = p_card then coalesce(to_jsonb(p_yes), 'null'::jsonb) else coalesce(v_x -> i, 'null'::jsonb) end order by i) from generate_series(0, n - 1) i);
  if v_a then s.swiped_a := v_x; else s.swiped_b := v_x; end if;
  select coalesce(array_agg(i::smallint order by i), '{}') into v_both from generate_series(0, n - 1) i where v_x -> i = 'true'::jsonb and v_y -> i = 'true'::jsonb;
  if s.one and cardinality(v_both) > 0 then s.status := 'settled'; s.both_want := array[case when p_card = any(v_both) then p_card::smallint else v_both[1] end];
  elsif (select count(*) from jsonb_array_elements(v_x) e where e <> 'null'::jsonb) >= n and (select count(*) from jsonb_array_elements(v_y) e where e <> 'null'::jsonb) >= n then
    s.status := case when cardinality(v_both) > 0 then 'settled' else 'none' end; s.both_want := v_both;
  end if;
  update settles set swiped_a = s.swiped_a, swiped_b = s.swiped_b, status = s.status, both_want = s.both_want, settled_at = case when s.status <> 'open' then now() end where id = s.id returning * into s;
  return public.settle_said(s, auth.uid());
end $$;

create or replace function public.settle_seen(p_id uuid) returns void language sql security definer set search_path = public, pg_temp as $$
  update settles set seen_a = case when user_a = auth.uid() then now() else seen_a end, seen_b = case when user_b = auth.uid() then now() else seen_b end
  where id = p_id and status <> 'open' and (user_a = auth.uid() or user_b = auth.uid())
$$;
create or replace function public.settle_close(p_id uuid) returns void language sql security definer set search_path = public, pg_temp as $$
  update settles set status = 'closed' where id = p_id and status = 'open' and (user_a = auth.uid() or user_b = auth.uid())
$$;
revoke all on function public.settle_list(), public.settle_one(uuid), public.settle_swipe(uuid, integer, boolean, boolean), public.settle_seen(uuid), public.settle_close(uuid) from public, anon;
grant execute on function public.settle_list(), public.settle_one(uuid), public.settle_swipe(uuid, integer, boolean, boolean), public.settle_seen(uuid), public.settle_close(uuid) to authenticated;

-- ---------- 3. their own calendar, read ----------
-- The address is a key to somebody's calendar: only the server ever reads it, and it keeps nothing but when they're taken.
create table if not exists public.calendar_links (
  user_id     uuid primary key references auth.users(id) on delete cascade,
  url         text not null check (char_length(url) between 12 and 1200),
  host        text not null check (char_length(host) <= 120),
  busy        jsonb not null default '[]' check (jsonb_typeof(busy) = 'array'),
  checked_at  timestamptz,
  fails       smallint not null default 0,
  created_at  timestamptz not null default now()
);
alter table public.calendar_links enable row level security;
revoke all on public.calendar_links from anon, authenticated;
grant select, insert, update, delete on public.calendar_links to service_role;

-- ---------- 4. undoing, and a day part by part ----------
alter table public.agent_activity add column if not exists undo jsonb check (undo is null or pg_column_size(undo) < 16000);
alter table public.agent_activity add column if not exists undone_at timestamptz;
create index if not exists agent_activity_undo on public.agent_activity (created_at) where undo is not null;      -- emptied after a day (sweepWorks)
alter table public.plans add column if not exists parts jsonb not null default '[]'::jsonb check (jsonb_typeof(parts) = 'array' and jsonb_array_length(parts) <= 12 and pg_column_size(parts) < 12000);
