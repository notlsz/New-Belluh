-- Don't say it, for the two of a couple (docs/dont-say-it.md): who has seen their word today, every time one of them said it, word for word, and the word
-- the winner banned. It's what the journal is made of. Each of them has the word of their own day and language, so a day here is the day of whoever said it.
create table if not exists public.word_days (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,                                                 -- on their own calendar
  lang text not null check (lang ~ '^[a-z]{2}(-[A-Z]{2})?$'),
  tz text not null check (char_length(tz) between 1 and 64),
  looked_at timestamptz not null default now(),
  told_at timestamptz,                                               -- when the other one's phone was told that they've looked
  primary key (user_id, day)
);
create table if not exists public.slips (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null references auth.users(id) on delete cascade,   -- whose phone wrote it down
  mine boolean not null,                                             -- whoever wrote it down said it; otherwise the other one did
  owned boolean not null default false,                              -- whoever said it said so themselves
  day date not null,
  lang text not null check (lang ~ '^[a-z]{2}(-[A-Z]{2})?$'),
  word text not null check (char_length(word) between 1 and 40),
  quote text not null default '' check (char_length(quote) <= 200),
  plea smallint check (plea between 0 and 2),                        -- fair, doesn't count, paid
  at timestamptz not null default now(),
  told_at timestamptz,
  link text check (char_length(link) <= 24),                         -- it came along from a link: which one, and its number there
  unique (owner, link)
);
create index if not exists slips_owner on public.slips (owner, at desc);
create table if not exists public.word_bans (
  user_id uuid not null references auth.users(id) on delete cascade, -- who can't say it
  day date not null,
  by uuid not null references auth.users(id) on delete cascade,
  word text not null check (char_length(word) between 1 and 30),
  vetoed boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (user_id, day)
);
alter table public.word_days enable row level security;
alter table public.slips enable row level security;
alter table public.word_bans enable row level security;
revoke all on public.word_days, public.slips, public.word_bans from anon, authenticated;
-- Everyone's own copy of their data has their own rows in it (src/components/YourData.tsx); everything else goes through the functions
drop policy if exists word_days_own on public.word_days; create policy word_days_own on public.word_days for select to authenticated using (user_id = auth.uid());
drop policy if exists slips_own on public.slips; create policy slips_own on public.slips for select to authenticated using (owner = auth.uid());
drop policy if exists word_bans_own on public.word_bans; create policy word_bans_own on public.word_bans for select to authenticated using (user_id = auth.uid() or by = auth.uid());
grant select on public.word_days, public.slips, public.word_bans to authenticated;
grant select, insert, update, delete on public.word_days, public.slips, public.word_bans to service_role;

/* One of them the way the app reads it: `me`, whoever asks said it */
create or replace function public.slip_json(s public.slips, p_me uuid) returns jsonb language sql immutable set search_path = public as $$
  select jsonb_build_object('id', s.id, 'me', (s.owner = p_me) = s.mine, 'owned', s.owned, 'day', s.day, 'lang', s.lang, 'word', s.word, 'quote', s.quote, 'plea', s.plea, 'at', word_ms(s.at));
$$;
/* Everything between the two of them. What came from one link is in it once, though both brought it along. */
create or replace function public.slips_of(p_me uuid, p_them uuid) returns setof public.slips language sql stable security definer set search_path = public as $$
  select distinct on (coalesce(s.link, s.id::text)) s.* from slips s where s.owner in (p_me, p_them) order by coalesce(s.link, s.id::text), (s.owner = p_me) desc;
$$;
create or replace function public.word_them(p_partner uuid) returns uuid language sql stable security definer set search_path = public, auth as $$ select case when p_partner is not null and public.are_partners(auth.uid(), p_partner) then p_partner end $$;

/* Where today stands for whoever asks */
create or replace function public.word_today(p_day date, p_partner uuid) returns jsonb language plpgsql stable security definer set search_path = public, auth as $$
declare v_me uuid := auth.uid(); v_them uuid := word_them(p_partner); m word_days; o word_days; v_run integer := 0; v_at date; v_mine integer := 0; v_theirs integer := 0; b word_bans;
begin
  if v_me is null then raise exception 'not signed in'; end if;
  select * into m from word_days where user_id = v_me and day = p_day;
  if v_them is not null then
    -- Theirs counts for as long as it's still that day where they are
    select * into o from word_days d where d.user_id = v_them and d.day between p_day - 1 and p_day + 1 and (now() at time zone d.tz)::date = d.day order by d.day desc limit 1;
    select count(*) filter (where (s.owner = v_me) = s.mine), count(*) filter (where (s.owner = v_me) <> s.mine) into v_mine, v_theirs from slips_of(v_me, v_them) s where s.day = p_day - 1 and s.plea is distinct from 1;
    select * into b from word_bans where user_id = v_them and by = v_me and day = p_day;
    v_at := case when m.user_id is null then p_day - 1 else p_day end;
    while v_run < 400 and exists (select 1 from word_days a join word_days c on c.day = a.day and c.user_id = v_them where a.user_id = v_me and a.day = v_at) loop v_run := v_run + 1; v_at := v_at - 1; end loop;
  end if;
  return jsonb_build_object('now', word_ms(clock_timestamp()), 'mine', case when m.user_id is not null then jsonb_build_object('looked', word_ms(m.looked_at), 'lang', m.lang) end,
    'theirs', case when o.user_id is not null then jsonb_build_object('looked', word_ms(o.looked_at), 'lang', o.lang, 'day', o.day, 'tz', o.tz) end,
    'ban', (select x.word from word_bans x where x.user_id = v_me and x.day = p_day and not x.vetoed),
    'banned', case when b.user_id is not null then jsonb_build_object('word', b.word, 'vetoed', b.vetoed) end, 'won', v_them is not null and v_mine < v_theirs,
    'slips', (select coalesce(jsonb_agg(slip_json(s, v_me) order by s.at), '[]'::jsonb) from slips_of(v_me, v_them) s where s.day >= p_day - 1), 'run', v_run);
end $$;

/* The curtain went up: from now until their midnight, it counts */
create or replace function public.word_seen(p_day date, p_lang text, p_tz text, p_partner uuid) returns jsonb language plpgsql security definer set search_path = public, auth as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if (now() at time zone p_tz)::date <> p_day then raise exception 'not today'; end if;
  insert into word_days (user_id, day, lang, tz) values (auth.uid(), p_day, p_lang, p_tz) on conflict do nothing;
  return public.word_today(p_day, p_partner);
end $$;

/* One of them said it. `p_mine`: whoever writes it down did. */
create or replace function public.slip_add(p_day date, p_mine boolean, p_word text, p_partner uuid) returns jsonb language plpgsql security definer set search_path = public, auth as $$
declare v_me uuid := auth.uid(); v_them uuid := word_them(p_partner); d word_days; s slips;
begin
  if v_me is null then raise exception 'not signed in'; end if; if v_them is null then return null; end if;
  if p_mine then select * into d from word_days where user_id = v_me and day = p_day;
  else select * into d from word_days x where x.user_id = v_them and x.day between p_day - 1 and p_day + 1 and (now() at time zone x.tz)::date = x.day order by x.day desc limit 1; end if;
  if not found then return jsonb_build_object('early', true); end if;
  if (select count(*) from slips where owner = v_me and at > now() - interval '1 day') >= 200 then return jsonb_build_object('many', true); end if;
  insert into slips (owner, mine, owned, day, lang, word) values (v_me, p_mine, p_mine, d.day, d.lang, left(trim(p_word), 40)) returning * into s;
  return slip_json(s, v_me);
end $$;

/* The same one in both of their books, if it came with a link */
create or replace function public.slip_same(p_id uuid, p_me uuid) returns setof uuid language sql stable security definer set search_path = public, auth as $$
  select x.id from slips s join slips x on x.id = s.id or (s.link is not null and x.link = s.link and (x.owner = p_me or public.are_partners(p_me, x.owner))) where s.id = p_id and (s.owner = p_me or public.are_partners(p_me, s.owner));
$$;
create or replace function public.slip_line(p_id uuid, p_line text) returns boolean language plpgsql security definer set search_path = public, auth as $$
declare v_me uuid := auth.uid();
begin
  if v_me is null then raise exception 'not signed in'; end if;
  update slips set quote = left(coalesce(p_line, ''), 200) where id in (select slip_same(p_id, v_me)) and plea is distinct from 1; return found;
end $$;
/* Whoever said it decides whether it counts, whoever wrote it down can take it back, and either can say it's paid. What doesn't count leaves nothing behind. */
create or replace function public.slip_plea(p_id uuid, p_plea integer) returns boolean language plpgsql security definer set search_path = public, auth as $$
declare v_me uuid := auth.uid(); s slips;
begin
  if v_me is null then raise exception 'not signed in'; end if; if p_plea not between 0 and 2 then return false; end if;
  select * into s from slips where id = p_id and (owner = v_me or public.are_partners(v_me, owner)); if not found then return false; end if;
  if p_plea = 0 and ((s.owner = v_me) <> s.mine) then return false; end if;
  if p_plea = 1 and ((s.owner = v_me) <> s.mine) and s.owner <> v_me then return false; end if;
  update slips set plea = p_plea, quote = case when p_plea = 1 then '' else quote end where id in (select slip_same(p_id, v_me)); return found;
end $$;

/* Everything the two of them said, newest first */
create or replace function public.slips_all(p_partner uuid, p_before bigint, p_n integer) returns jsonb language plpgsql stable security definer set search_path = public, auth as $$
declare v_me uuid := auth.uid(); v_them uuid := word_them(p_partner);
begin
  if v_me is null then raise exception 'not signed in'; end if;
  return (select coalesce(jsonb_agg(slip_json(row(x.*)::slips, v_me) order by x.at desc), '[]'::jsonb) from (select * from slips_of(v_me, v_them) s where s.plea is distinct from 1 and (p_before is null or s.at < to_timestamp(p_before / 1000.0)) order by s.at desc limit least(greatest(coalesce(p_n, 200), 1), 500)) x);
end $$;

/* What they said before there was a Belluh to keep it in: both bring it along, and it's there once */
create or replace function public.slips_bring(p_link text, p_rows jsonb) returns integer language plpgsql security definer set search_path = public, auth as $$
declare v_me uuid := auth.uid(); x jsonb; n integer := 0;
begin
  if v_me is null then raise exception 'not signed in'; end if; if p_link !~ '^[a-z2-9]{12}$' or jsonb_typeof(p_rows) <> 'array' then raise exception 'not one of ours'; end if;
  if (select count(*) from slips where owner = v_me and link is not null) >= 1200 then return 0; end if;
  for x in select * from jsonb_array_elements(p_rows) limit 400 loop
    begin
      insert into slips (owner, mine, owned, day, lang, word, quote, plea, at, link) values (v_me, (x->>'mine')::boolean, coalesce((x->>'owned')::boolean, false), (x->>'day')::date, x->>'lang', left(x->>'word', 40), left(coalesce(x->>'quote', ''), 200), (x->>'plea')::smallint,
        greatest(least(to_timestamp((x->>'at')::bigint / 1000.0), now()), now() - interval '90 days'), p_link || ':' || left(x->>'k', 8)) on conflict do nothing; n := n + 1;
    exception when others then null; end;
  end loop; return n;
end $$;

/* Whoever said it less often yesterday may ban one of the other one's own words for today, once. The other one can veto it. */
create or replace function public.word_ban(p_day date, p_word text, p_partner uuid) returns jsonb language plpgsql security definer set search_path = public, auth as $$
declare v_me uuid := auth.uid(); v_them uuid := word_them(p_partner); v_now jsonb;
begin
  if v_me is null then raise exception 'not signed in'; end if; v_now := public.word_today(p_day, p_partner);
  if v_them is null or not (v_now->>'won')::boolean or p_day < (now() at time zone 'utc')::date - 1 or p_day > (now() at time zone 'utc')::date + 1 or char_length(trim(p_word)) not between 1 and 30 then return v_now; end if;
  insert into word_bans (user_id, day, by, word) values (v_them, p_day, v_me, trim(p_word)) on conflict do nothing; return public.word_today(p_day, p_partner);
end $$;
create or replace function public.word_veto(p_day date) returns boolean language plpgsql security definer set search_path = public, auth as $$
begin if auth.uid() is null then raise exception 'not signed in'; end if; update word_bans set vetoed = true where user_id = auth.uid() and day = p_day; return found; end $$;

revoke all on function public.slip_json(public.slips, uuid), public.slips_of(uuid, uuid), public.word_them(uuid), public.slip_same(uuid, uuid) from public, anon, authenticated;
revoke all on function public.word_today(date, uuid), public.word_seen(date, text, text, uuid), public.slip_add(date, boolean, text, uuid), public.slip_line(uuid, text), public.slip_plea(uuid, integer), public.slips_all(uuid, bigint, integer), public.slips_bring(text, jsonb), public.word_ban(date, text, uuid), public.word_veto(date) from public, anon;
grant execute on function public.word_today(date, uuid), public.word_seen(date, text, text, uuid), public.slip_add(date, boolean, text, uuid), public.slip_line(uuid, text), public.slip_plea(uuid, integer), public.slips_all(uuid, bigint, integer), public.slips_bring(text, jsonb), public.word_ban(date, text, uuid), public.word_veto(date) to authenticated;
