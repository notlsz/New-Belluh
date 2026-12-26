-- The museum (docs/draw-me.md): one drawing a day from each of the two of a couple, of the other one. Neither sees the other's until both have
-- drawn, or the day is long over. The table shows somebody only what they put in it; the functions below say the rest.
create table if not exists public.drawings (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,                                                  -- the day on their own calendar
  -- 'day': the day's own. A link's number: what they drew behind it before there was a museum; with "-me": what they got back.
  slot text not null default 'day' check (slot ~ '^(day|[a-z2-9]{12}(-me)?)$'),
  ink text not null check (char_length(ink) between 6 and 9000 and ink ~ '^[A-Za-z0-9_-]+$'),
  prompt smallint not null default 0 check (prompt between 0 and 400),
  quote text not null default '' check (char_length(quote) <= 200),
  tries smallint not null default 1 check (tries between 1 and 99),
  hour smallint not null default 12 check (hour between 0 and 23),
  artist text check (char_length(artist) <= 60),                      -- only for "-me": the name on the plaque
  price smallint check (price between 0 and 99),                      -- what the one in the picture gave for it
  sold_at timestamptz,
  told_at timestamptz,                                                -- when the other one's phone was told about it
  down boolean not null default false,                                -- taken off the wall by either of them: nothing of it is left but that there was one
  created_at timestamptz not null default now(),
  primary key (user_id, day, slot)
);
create index if not exists drawings_day on public.drawings (user_id, day desc);
alter table public.drawings enable row level security;
revoke all on public.drawings from anon, authenticated;
drop policy if exists drawings_own on public.drawings;
create policy drawings_own on public.drawings for select to authenticated using (user_id = auth.uid());
grant select on public.drawings to authenticated;
grant select, insert, update, delete on public.drawings to service_role;

/* One of them as the app reads it */
create or replace function public.drawing_json(d public.drawings) returns jsonb language sql immutable set search_path = public as $$
  select jsonb_build_object('day', d.day, 'slot', d.slot, 'ink', d.ink, 'prompt', d.prompt, 'quote', d.quote, 'tries', d.tries, 'hour', d.hour, 'artist', d.artist, 'price', d.price, 'at', d.created_at);
$$;
/* A day nobody is on any more, anywhere in the world */
create or replace function public.day_over(p_day date) returns boolean language sql stable set search_path = public as $$ select p_day < (now() at time zone 'utc')::date - 1 $$;

/* Where today's stands for whoever asks: their own, whether the other one has drawn, theirs once both have, which picture it is (the first to draw
   decides), whether there's ever been one, and how many days in a row */
create or replace function public.draw_day(p_day date, p_partner uuid) returns jsonb language plpgsql stable security definer set search_path = public, auth as $$
declare v_me uuid := auth.uid(); v_mine drawings; v_theirs drawings; v_got boolean := false; v_run integer := 0; v_at date := p_day;
begin
  if v_me is null then raise exception 'not signed in'; end if;
  select * into v_mine from drawings where user_id = v_me and day = p_day and slot = 'day' and not down;
  if p_partner is not null and public.are_partners(v_me, p_partner) then
    select * into v_theirs from drawings where user_id = p_partner and day = p_day and slot = 'day' and not down; v_got := v_theirs.user_id is not null;
    if v_mine.user_id is null or not v_got then v_at := p_day - 1; end if;
    while v_run < 400 and exists (select 1 from drawings a join drawings b on b.day = a.day and b.slot = 'day' and b.user_id = p_partner where a.user_id = v_me and a.slot = 'day' and a.day = v_at) loop v_run := v_run + 1; v_at := v_at - 1; end loop;
  end if;
  return jsonb_build_object('mine', case when v_mine.user_id is not null then drawing_json(v_mine) end, 'played', v_got, 'theirs', case when v_got and v_mine.user_id is not null then drawing_json(v_theirs) end,
    'prompt', coalesce(v_mine.prompt, v_theirs.prompt), 'any', exists (select 1 from drawings where user_id = v_me and slot = 'day' and day < p_day), 'run', v_run);
end $$;

/* The day's own, once, for today wherever they are */
create or replace function public.draw_keep(p_day date, p_prompt integer, p_ink text, p_quote text, p_tries integer, p_hour integer, p_partner uuid) returns jsonb language plpgsql security definer set search_path = public, auth as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if p_day < (now() at time zone 'utc')::date - 1 or p_day > (now() at time zone 'utc')::date + 1 then raise exception 'not today'; end if;
  insert into drawings (user_id, day, ink, prompt, quote, tries, hour) values (auth.uid(), p_day, p_ink, p_prompt, left(coalesce(p_quote, ''), 200), least(greatest(coalesce(p_tries, 1), 1), 99), p_hour)
    on conflict (user_id, day, slot) do update set ink = excluded.ink, prompt = excluded.prompt, quote = excluded.quote, tries = excluded.tries, hour = excluded.hour, price = null, sold_at = null, told_at = null, down = false, created_at = now() where drawings.down;
  return public.draw_day(p_day, p_partner);
end $$;

/* The two that came through a link, hung by the door of a new museum: what they drew, and what they got back */
create or replace function public.draw_link(p_day date, p_link text, p_mine jsonb, p_theirs jsonb) returns boolean language plpgsql security definer set search_path = public, auth as $$
declare v_me uuid := auth.uid();
begin
  if v_me is null then raise exception 'not signed in'; end if;
  if p_link !~ '^[a-z2-9]{12}$' or p_day < (now() at time zone 'utc')::date - 60 or p_day > (now() at time zone 'utc')::date + 1 then raise exception 'not one of ours'; end if;
  if (select count(*) from drawings where user_id = v_me and slot <> 'day') >= 60 then return false; end if;
  insert into drawings (user_id, day, slot, ink, quote, tries, hour, price) values (v_me, p_day, p_link, p_mine->>'ink', left(coalesce(p_mine->>'quote', ''), 200), coalesce((p_mine->>'tries')::smallint, 1), coalesce((p_mine->>'hour')::smallint, 12), (p_mine->>'price')::smallint) on conflict do nothing;
  insert into drawings (user_id, day, slot, ink, quote, tries, hour, price, artist) values (v_me, p_day, p_link || '-me', p_theirs->>'ink', left(coalesce(p_theirs->>'quote', ''), 200), coalesce((p_theirs->>'tries')::smallint, 1), coalesce((p_theirs->>'hour')::smallint, 12), (p_theirs->>'price')::smallint, left(p_theirs->>'artist', 60)) on conflict do nothing;
  return true;
end $$;

/* Bought by the one who's in it, once */
create or replace function public.draw_buy(p_artist uuid, p_day date, p_slot text, p_price integer) returns boolean language plpgsql security definer set search_path = public, auth as $$
declare v_me uuid := auth.uid(); n integer;
begin
  if v_me is null then raise exception 'not signed in'; end if;
  if not ((p_artist = v_me and p_slot like '%-me') or (p_artist <> v_me and p_slot not like '%-me' and public.are_partners(v_me, p_artist) and (p_slot <> 'day' or day_over(p_day) or exists (select 1 from drawings where user_id = v_me and day = p_day and slot = 'day')))) then return false; end if;
  update drawings set price = p_price, sold_at = now() where user_id = p_artist and day = p_day and slot = p_slot and price is null and not down; get diagnostics n = row_count; return n > 0;
end $$;

/* Off the wall: whoever drew it can take it down, and so can whoever is in it */
create or replace function public.draw_drop(p_artist uuid, p_day date, p_slot text) returns boolean language plpgsql security definer set search_path = public, auth as $$
declare v_me uuid := auth.uid(); n integer;
begin
  if v_me is null then raise exception 'not signed in'; end if;
  if p_artist <> v_me and not public.are_partners(v_me, p_artist) then return false; end if;
  -- One from a link is in both museums: it goes from both
  update drawings set down = true, ink = 'gone00', quote = '', price = null, sold_at = null, artist = null where not down and day = p_day and ((user_id = p_artist and slot = p_slot)
    or (p_slot <> 'day' and (user_id = v_me or public.are_partners(v_me, user_id)) and slot = case when p_slot like '%-me' then left(p_slot, 12) else p_slot || '-me' end and user_id <> p_artist));
  get diagnostics n = row_count; return n > 0;
end $$;

/* The museum, a room at a time: everything both of them have put in it that may be seen, newest first. `mine`: whoever asks put it there. */
create or replace function public.draw_rooms(p_partner uuid, p_before date, p_days integer) returns jsonb language plpgsql stable security definer set search_path = public, auth as $$
declare v_me uuid := auth.uid(); v_them uuid := case when p_partner is not null and public.are_partners(auth.uid(), p_partner) then p_partner end;
begin
  if v_me is null then raise exception 'not signed in'; end if;
  return (with may as (
      select d.*, d.user_id = v_me as mine, exists (select 1 from drawings x where x.user_id in (v_me, v_them) and x.user_id <> d.user_id and x.day = d.day and x.slot = 'day') as pair from drawings d where d.user_id in (v_me, v_them) and not d.down and (p_before is null or d.day < p_before)
        and (d.user_id = v_me or d.slot <> 'day' or day_over(d.day) or exists (select 1 from drawings x where x.user_id = v_me and x.day = d.day and x.slot = 'day'))
    ), days as (select distinct day from may order by day desc limit least(greatest(coalesce(p_days, 30), 1), 60))
    select coalesce(jsonb_agg(drawing_json((m.user_id, m.day, m.slot, m.ink, m.prompt, m.quote, m.tries, m.hour, m.artist, m.price, m.sold_at, m.told_at, m.down, m.created_at)::drawings) || jsonb_build_object('mine', m.mine, 'pair', m.pair) order by day desc, m.created_at desc), '[]'::jsonb) from may m join days using (day));
end $$;

revoke all on function public.drawing_json(public.drawings), public.day_over(date), public.draw_day(date, uuid), public.draw_keep(date, integer, text, text, integer, integer, uuid), public.draw_link(date, text, jsonb, jsonb), public.draw_buy(uuid, date, text, integer), public.draw_drop(uuid, date, text), public.draw_rooms(uuid, date, integer) from public, anon;
grant execute on function public.draw_day(date, uuid), public.draw_keep(date, integer, text, text, integer, integer, uuid), public.draw_link(date, text, jsonb, jsonb), public.draw_buy(uuid, date, text, integer), public.draw_drop(uuid, date, text), public.draw_rooms(uuid, date, integer) to authenticated;
