-- Jinx (docs/jinx.md): five picks a day for the two of a couple, each sealed until both have played. The table shows
-- somebody only their own rows; the two functions below say the rest, and the other one's picks aren't in it until their own are.
create table if not exists public.jinx (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,                                                 -- the day on their own calendar: the same five for both
  picks smallint[] not null check (cardinality(picks) = 5 and picks <@ array[0, 1]::smallint[]),
  created_at timestamptz not null default now(),
  primary key (user_id, day)
);
alter table public.jinx enable row level security;
revoke all on public.jinx from anon, authenticated;
-- Everyone's own copy of their data has their own picks in it (src/components/YourData.tsx)
drop policy if exists jinx_own on public.jinx;
create policy jinx_own on public.jinx for select to authenticated using (user_id = auth.uid());
grant select on public.jinx to authenticated;
grant select, insert, update, delete on public.jinx to service_role;

/* Where today's stands for whoever asks: their own picks, whether the other one has played, theirs once both have, and how many days in a row */
create or replace function public.jinx_day(p_day date, p_partner uuid) returns jsonb language plpgsql stable security definer set search_path = public, auth as $$
declare v_me uuid := auth.uid(); v_mine smallint[]; v_theirs smallint[]; v_run integer := 0; v_at date := p_day;
begin
  if v_me is null then raise exception 'not signed in'; end if;
  select picks into v_mine from jinx where user_id = v_me and day = p_day;
  if p_partner is not null and public.are_partners(v_me, p_partner) then
    select picks into v_theirs from jinx where user_id = p_partner and day = p_day;
    if v_mine is null or v_theirs is null then v_at := p_day - 1; end if;
    while v_run < 400 and exists (select 1 from jinx a join jinx b on b.day = a.day and b.user_id = p_partner where a.user_id = v_me and a.day = v_at) loop v_run := v_run + 1; v_at := v_at - 1; end loop;
  end if;
  return jsonb_build_object('mine', v_mine, 'played', v_theirs is not null, 'theirs', case when v_mine is not null then v_theirs end, 'run', v_run);
end $$;

/* Five picks, once a day, for today wherever they are */
create or replace function public.jinx_play(p_day date, p_picks smallint[], p_partner uuid) returns jsonb language plpgsql security definer set search_path = public, auth as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if p_day < (now() at time zone 'utc')::date - 1 or p_day > (now() at time zone 'utc')::date + 1 then raise exception 'not today'; end if;
  insert into jinx (user_id, day, picks) values (auth.uid(), p_day, p_picks) on conflict do nothing;
  return public.jinx_day(p_day, p_partner);
end $$;
revoke all on function public.jinx_day(date, uuid), public.jinx_play(date, smallint[], uuid) from public, anon;
grant execute on function public.jinx_day(date, uuid), public.jinx_play(date, smallint[], uuid) to authenticated;
