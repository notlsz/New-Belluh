-- Draw me (docs/draw-me.md): a drawing one person sends another, who draws them back to see it; and a wall where everybody draws one person. Only
-- the server reads and writes any of this (supabase/functions/belluh-draw). Names, drawings and plaques are sealed in the browser; the key is in
-- the link, after its #, so none of it can be opened here. What's left is where it is: opened, being drawn, answered, paid for, hung.
create table if not exists public.draws (
  id text primary key check (id ~ '^[a-z2-9]{12}$'),
  owner text not null check (owner ~ '^[0-9a-f]{64}$'),              -- the hash of a number only the phone that sent it has
  kind text not null check (kind in ('two', 'many')),
  card text not null check (char_length(card) between 40 and 600),   -- who it's from
  first text check (char_length(first) between 40 and 14000),        -- what whoever began drew: told only once there's an answer
  answer text check (char_length(answer) between 40 and 14000),
  paid_first text check (char_length(paid_first) between 40 and 200),   -- what was given for the first one, and for the answer
  paid_answer text check (char_length(paid_answer) between 40 and 200),
  invite text check (char_length(invite) between 40 and 200),       -- once one of the two has a Belluh: the way in, for the other one
  step smallint not null default 0 check (step between 0 and 1),     -- 1: they're drawing
  opened_at timestamptz,
  here_at timestamptz,                                               -- the last word from the page of whoever got it
  answered_at timestamptz,
  lang text check (char_length(lang) <= 12),
  created_at timestamptz not null default now()
);
create index if not exists draws_created on public.draws (created_at);
-- What people drew on a wall. `hung`: the owner has looked under the cloth and kept it (true), or not (false).
create table if not exists public.draws_works (
  id text not null references public.draws(id) on delete cascade,
  n smallint not null check (n between 1 and 500),
  sealed text not null check (char_length(sealed) between 40 and 14000),
  mine text not null check (mine ~ '^[0-9a-f]{64}$'),                -- shows that this browser drew one, so it may look
  hung boolean,
  created_at timestamptz not null default now(),
  primary key (id, n)
);
alter table public.draws enable row level security;
alter table public.draws_works enable row level security;
revoke all on public.draws, public.draws_works from anon, authenticated;
grant select, insert, update, delete on public.draws, public.draws_works to service_role;

/* Two weeks to draw back, then six weeks to look at them; a wall hangs for a month */
create or replace function public.draw_alive(d public.draws) returns boolean language sql stable set search_path = public as $$
  select case when d.kind = 'many' then d.created_at > now() - interval '30 days' when d.answered_at is not null then d.answered_at > now() - interval '45 days' else d.created_at > now() - interval '14 days' end;
$$;

/* What the page of whoever got it is given. The drawing itself comes only once there's one back. */
create or replace function public.draw_open(p_id text) returns jsonb language plpgsql security definer set search_path = public as $$
declare d draws;
begin
  select * into d from draws where id = p_id and kind = 'two' for update;
  if not found or not draw_alive(d) then return null; end if;
  update draws set opened_at = coalesce(opened_at, now()), here_at = now() where id = p_id;
  return jsonb_build_object('card', d.card, 'done', d.answer is not null, 'fresh', d.opened_at is null, 'paid', jsonb_build_array(d.paid_first, d.paid_answer), 'invite', d.invite) || case when d.answer is null then '{}'::jsonb else jsonb_build_object('first', d.first, 'answer', d.answer) end;
end $$;

create or replace function public.draw_start(p_id text) returns boolean language sql security definer set search_path = public as $$
  with u as (update draws d set step = 1, here_at = now(), opened_at = coalesce(opened_at, now()) where id = p_id and kind = 'two' and answer is null and draw_alive(d) returning 1) select exists (select 1 from u);
$$;

/* The one drawn back, once. Then, and only then, the first one is told. */
create or replace function public.draw_answer(p_id text, p_work text) returns jsonb language plpgsql security definer set search_path = public as $$
declare d draws;
begin
  update draws x set answer = p_work, answered_at = now(), here_at = now(), opened_at = coalesce(opened_at, now()) where id = p_id and kind = 'two' and answer is null and draw_alive(x) returning * into d;
  if found then return jsonb_build_object('first', d.first, 'answer', d.answer, 'fresh', true); end if;
  select * into d from draws where id = p_id and kind = 'two'; if not found or d.answer is null or not draw_alive(d) then return null; end if;
  return jsonb_build_object('first', d.first, 'answer', d.answer, 'fresh', false);
end $$;

/* What the page of whoever sent it is told */
create or replace function public.draw_look(p_id text, p_owner text, p_full boolean) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare d draws;
begin
  select * into d from draws where id = p_id and owner = p_owner and kind = 'two';
  if not found or not draw_alive(d) then return null; end if;
  return jsonb_build_object('opened', d.opened_at, 'here', coalesce(d.here_at > now() - interval '45 seconds', false), 'step', d.step, 'done', d.answer is not null, 'paid', jsonb_build_array(d.paid_first, d.paid_answer), 'invite', d.invite)
    || case when d.answer is null then '{}'::jsonb else jsonb_build_object('answer', d.answer) end || case when p_full then jsonb_build_object('first', d.first, 'card', d.card) else '{}'::jsonb end;
end $$;

/* Each pays for the one they're in, once: whoever began for the answer, whoever answered for the first */
create or replace function public.draw_pay(p_id text, p_owner text, p_sealed text) returns jsonb language plpgsql security definer set search_path = public as $$
declare d draws;
begin
  select * into d from draws where id = p_id and kind = 'two' and answer is not null and (p_owner is null or owner = p_owner) for update;
  if not found or not draw_alive(d) then return null; end if;
  if p_owner is null then update draws set paid_first = coalesce(paid_first, p_sealed) where id = p_id; return jsonb_build_object('fresh', d.paid_first is null); end if;
  update draws set paid_answer = coalesce(paid_answer, p_sealed) where id = p_id; return jsonb_build_object('fresh', d.paid_answer is null);
end $$;

/* Whichever of the two has a Belluh leaves the way in for the other one, sealed like the rest; whoever sent it from inside does so right away. The
   last one left counts: an old one may be used up. */
create or replace function public.draw_invite(p_id text, p_sealed text) returns boolean language sql security definer set search_path = public as $$
  with u as (update draws d set invite = p_sealed where id = p_id and kind = 'two' and draw_alive(d) returning 1) select exists (select 1 from u);
$$;

/* One more on a wall */
create or replace function public.draw_add(p_id text, p_work text, p_mine text, p_max integer) returns jsonb language plpgsql security definer set search_path = public as $$
declare d draws; v_n integer; v_all integer;
begin
  select * into d from draws where id = p_id and kind = 'many' for update;
  if not found or not draw_alive(d) then return null; end if;
  select coalesce(max(n), 0), count(*) into v_n, v_all from draws_works where id = p_id;
  if v_all >= p_max or v_n >= 500 then return jsonb_build_object('full', true); end if;
  insert into draws_works (id, n, sealed, mine) values (p_id, v_n + 1, p_work, p_mine);
  update draws set here_at = now(), opened_at = coalesce(opened_at, now()) where id = p_id;
  return jsonb_build_object('n', v_n + 1);
end $$;

/* The wall: whose it is, to anybody with the link; all of it to its owner, but for what was thrown out; what hangs, and their own, to whoever drew on it */
create or replace function public.draw_wall(p_id text, p_owner text, p_mine text, p_max integer) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare d draws; v_own boolean; v_in boolean; v_all integer; v_works jsonb := '[]'::jsonb;
begin
  select * into d from draws where id = p_id and kind = 'many'; if not found or not draw_alive(d) then return null; end if;
  v_own := p_owner is not null and d.owner = p_owner; if p_owner is not null and not v_own then return null; end if;
  v_in := p_mine is not null and exists (select 1 from draws_works w where w.id = p_id and w.mine = p_mine);
  select count(*) into v_all from draws_works w where w.id = p_id and w.hung is distinct from false;
  if v_own or v_in then
    select coalesce(jsonb_agg(jsonb_build_object('n', w.n, 'sealed', w.sealed, 'hung', w.hung) order by w.n), '[]'::jsonb) into v_works from draws_works w where w.id = p_id and case when v_own then w.hung is distinct from false else w.hung or w.mine = p_mine end;
  end if;
  return jsonb_build_object('card', d.card, 'all', v_all, 'full', (select count(*) from draws_works w where w.id = p_id) >= p_max, 'works', v_works);
end $$;

create or replace function public.draw_hang(p_id text, p_owner text, p_n integer, p_yes boolean) returns boolean language sql security definer set search_path = public as $$
  with u as (update draws_works w set hung = p_yes from draws d where w.id = p_id and w.n = p_n and d.id = w.id and d.owner = p_owner and d.kind = 'many' returning 1) select exists (select 1 from u);
$$;

revoke all on function public.draw_alive(public.draws), public.draw_open(text), public.draw_start(text), public.draw_answer(text, text), public.draw_look(text, text, boolean), public.draw_pay(text, text, text), public.draw_invite(text, text), public.draw_add(text, text, text, integer), public.draw_wall(text, text, text, integer), public.draw_hang(text, text, integer, boolean) from public, anon, authenticated;
grant execute on function public.draw_alive(public.draws), public.draw_open(text), public.draw_start(text), public.draw_answer(text, text), public.draw_look(text, text, boolean), public.draw_pay(text, text, text), public.draw_invite(text, text), public.draw_add(text, text, text, integer), public.draw_wall(text, text, text, integer), public.draw_hang(text, text, integer, boolean) to service_role;
