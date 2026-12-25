-- Plot Twist (docs/plot-twist.md): a quiz one person sends another, whose answers are a date. Only the server reads and writes any of this
-- (supabase/functions/belluh-ask). Names, evenings and what was tapped are sealed in the browser; the key is in the link, after its #, so
-- none of it can be opened here. What's left is where it is: opened, three taps, told, yes or no.
create table if not exists public.asks (
  id text primary key check (id ~ '^[a-z2-9]{12}$'),
  owner text not null check (owner ~ '^[0-9a-f]{64}$'),              -- the hash of a number only the phone that sent it has
  sealed text check (char_length(sealed) between 40 and 1600),
  picks text check (char_length(picks) between 40 and 600),
  step smallint not null default 0 check (step between 0 and 5),     -- 1 started, 2 to 4 each tap, 5 they know
  maybes integer not null default 0 check (maybes between 0 and 999),
  opened_at timestamptz,
  here_at timestamptz,                                               -- the last word from the page of whoever got it
  watched_at timestamptz,                                            -- and from the page of whoever sent it
  answer text check (answer in ('yes', 'no')),
  answered_at timestamptz,
  again_a boolean, again_b boolean,                                  -- after the date, and only ever told when both are yes
  lang text check (char_length(lang) <= 12),
  created_at timestamptz not null default now()
);
create index if not exists asks_created on public.asks (created_at);
alter table public.asks enable row level security;
revoke all on public.asks from anon, authenticated;
grant select, insert, update, delete on public.asks to service_role; -- said out loud: a project may stop giving it by itself

/* Two weeks to answer; a yes is kept until well after the evening, a no for two days, so whoever asked can see it */
create or replace function public.ask_alive(a public.asks) returns boolean language sql stable set search_path = public as $$
  select case a.answer when 'yes' then a.answered_at > now() - interval '45 days' when 'no' then a.answered_at > now() - interval '2 days' else a.created_at > now() - interval '14 days' end;
$$;

/* What the page of whoever got it is given: nothing about who is asking. */
create or replace function public.ask_open(p_id text) returns jsonb language plpgsql security definer set search_path = public as $$
declare a asks;
begin
  select * into a from asks where id = p_id for update;
  if not found or not ask_alive(a) then return null; end if;
  if a.answer is distinct from 'no' then update asks set opened_at = coalesce(opened_at, now()), here_at = now() where id = p_id; end if;
  return jsonb_build_object('sealed', case when a.answer = 'no' then null else a.sealed end, 'picks', a.picks, 'step', a.step, 'answer', a.answer, 'first', a.opened_at is null,
    'live', coalesce(a.watched_at > now() - interval '15 seconds', false), 'again', case when a.again_a and a.again_b then 'both' when a.again_b is not null then 'said' end);
end $$;

/* One tap further. Never back, and never after an answer. */
create or replace function public.ask_step(p_id text, p_step integer, p_maybes integer, p_picks text) returns jsonb language plpgsql security definer set search_path = public as $$
declare a asks;
begin
  select * into a from asks where id = p_id for update;
  if not found or a.answer is not null or not ask_alive(a) then return null; end if;
  update asks set step = greatest(step, least(greatest(p_step, 0), 5)), maybes = greatest(maybes, least(greatest(p_maybes, 0), 999)), picks = coalesce(p_picks, picks), here_at = now(), opened_at = coalesce(opened_at, now()) where id = p_id;
  return jsonb_build_object('live', coalesce(a.watched_at > now() - interval '15 seconds', false), 'told', a.step < 5 and p_step >= 5);
end $$;

/* Yes or no, once. A no takes what was sealed with it. */
create or replace function public.ask_say(p_id text, p_yes boolean, p_picks text) returns jsonb language plpgsql security definer set search_path = public as $$
declare a asks;
begin
  update asks set answer = case when p_yes then 'yes' else 'no' end, answered_at = now(), here_at = now(), step = 5, sealed = case when p_yes then sealed end, picks = case when p_yes then coalesce(p_picks, picks) end
   where id = p_id and answer is null and ask_alive(asks) returning * into a;
  if found then return jsonb_build_object('answer', a.answer, 'fresh', true); end if;
  select * into a from asks where id = p_id;
  return case when a.answer is null then null else jsonb_build_object('answer', a.answer, 'fresh', false) end;
end $$;

/* What the page of whoever sent it is told */
create or replace function public.ask_look(p_id text, p_owner text, p_full boolean) returns jsonb language plpgsql security definer set search_path = public as $$
declare a asks;
begin
  select * into a from asks where id = p_id and owner = p_owner;
  if not found or not ask_alive(a) then return null; end if;
  if a.watched_at is null or a.watched_at < now() - interval '6 seconds' then update asks set watched_at = now() where id = p_id; end if;
  return jsonb_build_object('opened', a.opened_at, 'here', coalesce(a.here_at > now() - interval '40 seconds', false), 'step', a.step, 'maybes', a.maybes, 'picks', a.picks, 'answer', a.answer,
    'sealed', case when p_full then a.sealed end, 'again', case when a.again_a and a.again_b then 'both' when a.again_a is not null then 'said' end);
end $$;

/* "Again?", each on their own. Only two yeses are ever told, to both. */
create or replace function public.ask_again(p_id text, p_owner text, p_yes boolean) returns jsonb language plpgsql security definer set search_path = public as $$
declare a asks; v_both boolean;
begin
  select * into a from asks where id = p_id and answer = 'yes' and (p_owner is null or owner = p_owner) for update;
  if not found or not ask_alive(a) then return null; end if;
  v_both := coalesce(a.again_a and a.again_b, false);
  if not v_both then update asks set again_a = case when p_owner is null then again_a else p_yes end, again_b = case when p_owner is null then p_yes else again_b end where id = p_id returning * into a; end if;
  return jsonb_build_object('again', case when a.again_a and a.again_b then 'both' else 'said' end, 'fresh', not v_both and coalesce(a.again_a and a.again_b, false));
end $$;

revoke all on function public.ask_alive(public.asks), public.ask_open(text), public.ask_step(text, integer, integer, text), public.ask_say(text, boolean, text), public.ask_look(text, text, boolean), public.ask_again(text, text, boolean) from public, anon, authenticated;
grant execute on function public.ask_alive(public.asks), public.ask_open(text), public.ask_step(text, integer, integer, text), public.ask_say(text, boolean, text), public.ask_look(text, text, boolean), public.ask_again(text, text, boolean) to service_role;
