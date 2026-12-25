-- The color somebody wears (src/lib/colors.ts): one word, or a place on the wheel. The one they're with sees it: profiles are already
-- readable by the two of a couple, and by nobody else. People write their own columns of profiles by name since 20261225020000.
alter table public.profiles add column if not exists color text;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'profiles_color_word') then
    alter table public.profiles add constraint profiles_color_word check (color is null or color ~ '^(mix-[0-9]{1,3}|[a-z]{3,16})$');
  end if;
end $$;
grant insert (color), update (color) on public.profiles to authenticated;
