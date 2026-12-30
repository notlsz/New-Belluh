-- Whoever has written why they'd miss Belluh, or why they wouldn't (docs/numbers.md), can be answered by whoever runs it: from belluh.com/numbers, by hand, one at a time. They find it in
-- Belluh and can write back. The page never says who somebody is: a number of its own stands for them.
alter table public.misses add column if not exists ref uuid not null default gen_random_uuid();
create unique index if not exists misses_ref on public.misses (ref);
create table if not exists public.miss_talk (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.misses(user_id) on delete cascade,
  ours boolean not null,                                             -- written by whoever runs Belluh
  text text not null check (char_length(text) between 1 and 1000),
  at timestamptz not null default now(),
  read_at timestamptz,
  told_at timestamptz                                                -- their phone was told, once
);
create index if not exists miss_talk_user on public.miss_talk (user_id, id);
create index if not exists miss_talk_untold on public.miss_talk (user_id) where ours and read_at is null and told_at is null;

/* For belluh.com/numbers: what people wrote, what was said since, and whose turn it is. Whoever's waiting for an answer comes first. */
create or replace function public.talks(p_key text) returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not numbers_key(p_key) then return null; end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('ref', ref, 'how', how, 'why', why, 'lang', lang, 'on', at::date, 'turn', turn, 'talk', talk) order by turn desc, at desc), '[]'::jsonb) from (
    select m.*, (select coalesce(jsonb_agg(jsonb_build_object('ours', t.ours, 'text', t.text, 'on', t.at::date) order by t.id), '[]'::jsonb) from miss_talk t where t.user_id = m.user_id) talk,
      not coalesce((select t.ours from miss_talk t where t.user_id = m.user_id order by t.id desc limit 1), false) turn from misses m where m.why is not null order by m.at desc limit 200) x);
end $$;
create or replace function public.talk_back(p_key text, p_ref uuid, p_text text) returns boolean language plpgsql security definer set search_path = public as $$
declare v_user uuid; v_text text := nullif(left(trim(coalesce(p_text, '')), 1000), '');
begin
  if not numbers_key(p_key) or v_text is null then return false; end if; select user_id into v_user from misses where ref = p_ref and why is not null; if v_user is null or (select count(*) from miss_talk where user_id = v_user) >= 60 then return false; end if;
  insert into miss_talk (user_id, ours, text) values (v_user, true, v_text); return true;
end $$;
/* For whoever wrote: nothing before there's an answer */
create or replace function public.talk_mine() returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('why', m.why, 'new', exists (select 1 from miss_talk t where t.user_id = m.user_id and t.ours and t.read_at is null), 'talk', (select jsonb_agg(jsonb_build_object('id', t.id, 'ours', t.ours, 'text', t.text) order by t.id) from miss_talk t where t.user_id = m.user_id))
  from misses m where m.user_id = auth.uid() and exists (select 1 from miss_talk t where t.user_id = m.user_id) $$;
/* One answer to each of ours, so nobody can fill the page */
create or replace function public.talk_say(p_text text) returns boolean language plpgsql security definer set search_path = public as $$
declare v_text text := nullif(left(trim(coalesce(p_text, '')), 1000), '');
begin
  if auth.uid() is null then raise exception 'sign in' using errcode = '42501'; end if;
  if v_text is null or not coalesce((select ours from miss_talk where user_id = auth.uid() order by id desc limit 1), false) then return false; end if;
  insert into miss_talk (user_id, ours, text) values (auth.uid(), false, v_text); return true;
end $$;
create or replace function public.talk_read() returns void language sql security definer set search_path = public as $$ update miss_talk set read_at = now() where user_id = auth.uid() and ours and read_at is null $$;

alter table public.miss_talk enable row level security; revoke all on public.miss_talk from public, anon, authenticated; grant select, insert, update, delete on public.miss_talk to service_role;
revoke all on function public.talks(text), public.talk_back(text, uuid, text), public.talk_mine(), public.talk_say(text), public.talk_read() from public, anon, authenticated;
grant execute on function public.talks(text), public.talk_back(text, uuid, text) to anon, authenticated;
grant execute on function public.talk_mine(), public.talk_say(text), public.talk_read() to authenticated;
