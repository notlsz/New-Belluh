-- The days on which two connected people left each other something they can both see, and which of them did. It lets Bella
-- notice when a couple has gone quieter than their own usual (supabase/functions/_shared/quiet.ts). Dates and people
-- only: no words, titles or photos come out of here, and private entries aren't counted. Only the server can call it.

create or replace function public.couple_days(p_a uuid, p_b uuid, p_tz text default 'UTC', p_days integer default 75)
returns table (day date, by_user uuid)
language sql stable security definer set search_path = '' as $$
  with span as (select now() - make_interval(days => least(greatest(p_days, 1), 120)) as since)
  select distinct (s.at at time zone p_tz)::date, s.who
  from span, lateral (
    select e.created_at as at, e.user_id as who from public.journal_entries e
      where e.user_id in (p_a, p_b) and e.is_shared and e.created_at >= span.since
        and coalesce(to_jsonb(e.tags)::text, '') not like '%"system\_%'          -- what Belluh wrote, not them
    union all
    select n.created_at, n.from_user from public.partner_notes n
      where n.created_at >= span.since and ((n.from_user = p_a and n.to_user = p_b) or (n.from_user = p_b and n.to_user = p_a))
    union all
    select m.created_at, m.author from public.us_messages m
      where m.user_a = least(p_a, p_b) and m.user_b = greatest(p_a, p_b) and m.role = 'user' and m.created_at >= span.since
    union all
    select c.created_at, c.user_id from public.weekly_checkins c join public.weekly_actions w on w.id = c.action_id
      where w.user_a = least(p_a, p_b) and w.user_b = greatest(p_a, p_b) and c.created_at >= span.since
    union all
    -- Asking the other out is one person's sign; the evening itself is both of theirs
    select p.created_at, p.created_by from public.plans p
      where p.created_at >= span.since and ((p.created_by = p_a and p.partner_id = p_b) or (p.created_by = p_b and p.partner_id = p_a))
    union all
    select (o.value ->> 'starts_at')::timestamptz, u.who
      from public.plans p
      cross join lateral jsonb_array_elements(p.options) o
      cross join lateral (values (p_a), (p_b)) u(who)
      where p.status = 'confirmed' and o.value ->> 'id' = p.chosen_option
        and ((p.created_by = p_a and p.partner_id = p_b) or (p.created_by = p_b and p.partner_id = p_a))
        and (o.value ->> 'starts_at')::timestamptz between span.since and now()
  ) s
  where s.who in (p_a, p_b)
$$;

revoke all on function public.couple_days(uuid, uuid, text, integer) from public, anon, authenticated;
grant execute on function public.couple_days(uuid, uuid, text, integer) to service_role;
