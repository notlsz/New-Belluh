-- What somebody calls the one they love. The app has saved it here from the first cards, and Bella has read it here, and the live
-- database never had the column: every name was dropped, Bella said "your partner", and "I'm in" from a link stopped at it.
alter table public.profiles add column if not exists partner_name text;
-- Who came first, when somebody has had more than one partner here
alter table public.partner_connections add column if not exists created_at timestamptz default now();

-- "I'm in". Whoever says it has a name afterwards that the other one and Bella can use: their own, else the one Google or the form
-- gave, else what their partner calls them.
create or replace function public.accept_partner_invite(p_token text) returns uuid
language plpgsql security definer set search_path = public, auth as $$
declare
  v_me uuid := auth.uid();
  v_inv public.partner_invites%rowtype;
begin
  if v_me is null then raise exception 'not signed in'; end if;
  select * into v_inv from public.partner_invites where token = p_token for update;
  if not found or v_inv.expires_at < now() then raise exception 'invite not found or expired'; end if;
  if v_inv.inviter = v_me then raise exception 'cannot accept your own invite'; end if;
  if v_inv.used_by is not null and v_inv.used_by <> v_me then raise exception 'invite already used'; end if;

  insert into public.profiles (id, full_name)
  select v_me, coalesce(nullif(trim(u.raw_user_meta_data ->> 'full_name'), ''), nullif(trim(u.raw_user_meta_data ->> 'name'), ''),
                        (select nullif(trim(p.partner_name), '') from public.profiles p where p.id = v_inv.inviter))
  from auth.users u where u.id = v_me
  on conflict (id) do update set full_name = coalesce(nullif(trim(public.profiles.full_name), ''), excluded.full_name);

  -- Both people chose this: the inviter made the link, the invitee opened it while signed in
  update public.partner_connections set status = 'connected'
   where (user_id = v_inv.inviter and partner_id = v_me) or (user_id = v_me and partner_id = v_inv.inviter);
  if not found then
    insert into public.partner_connections (user_id, partner_id, status) values (v_inv.inviter, v_me, 'connected');
  end if;
  update public.partner_invites set used_by = v_me, used_at = now() where token = p_token;
  return v_inv.inviter;
end $$;
revoke all on function public.accept_partner_invite(text) from public, anon;
grant execute on function public.accept_partner_invite(text) to authenticated;

-- The same sweep as before, for a database where an event's user_id may be text
create or replace function public.sweep_guests(p_max integer default 200) returns integer
language plpgsql security definer set search_path = public, auth as $$
declare v_ids uuid[];
begin
  select array_agg(x.id) into v_ids from (
    select u.id from auth.users u
    where u.is_anonymous and u.created_at < now() - interval '30 days'
      and not exists (select 1 from auth.sessions s where s.user_id = u.id and s.updated_at > now() - interval '30 days')
      and not exists (select 1 from public.journal_entries e where e.user_id = u.id)
      and not exists (select 1 from public.partner_connections c where u.id in (c.user_id, c.partner_id))
      and not exists (select 1 from public.occasions o where o.user_id = u.id)
      and not exists (select 1 from public.agent_messages m where m.user_id = u.id and m.role = 'user')
    order by u.created_at limit p_max) x;
  if v_ids is null then return 0; end if;
  if to_regclass('public.analytics_events') is not null then execute 'delete from public.analytics_events where user_id::text = any($1::text[])' using v_ids; end if;
  delete from public.profiles where id = any(v_ids);
  delete from auth.users where id = any(v_ids);
  return array_length(v_ids, 1);
end $$;
revoke all on function public.sweep_guests(integer) from public, anon, authenticated;
grant execute on function public.sweep_guests(integer) to service_role;

-- The live table also has columns from an earlier Belluh: who runs the place, who paid, whose customer somebody is. Nothing reads them
-- today, and nobody can write them for themselves any more. A new column that people write needs a grant of its own.
do $$ declare v_cols text; begin
  select string_agg(quote_ident(c.column_name), ', ' order by c.ordinal_position) into v_cols from information_schema.columns c
   where c.table_schema = 'public' and c.table_name = 'profiles'
     and c.column_name <> all (array['is_admin', 'is_premium', 'trial_ends_at', 'subscription_status', 'stripe_customer_id', 'stripe_subscription_id', 'tenant_id', 'partner_id']);
  revoke insert, update on public.profiles from anon, authenticated;
  execute format('grant insert (%1$s), update (%1$s) on public.profiles to authenticated', v_cols);
end $$;
notify pgrst, 'reload schema';
