-- Keys whoever runs Belluh hands over on belluh.com/numbers (docs/payments.md, "Switch it on"). Each is sealed by the function belluh-keys with something only the server's functions have,
-- so what's in this table, or in a copy of it, opens nothing. Nobody but the server may look at it.
create table if not exists public.server_keys (
  name text primary key check (name in ('stripe', 'stripe_test')),
  shut text check (char_length(shut) between 40 and 4000),   -- none once it's switched off
  said jsonb not null default '{}'::jsonb,                   -- what may be shown of it: whose account it is, since when
  bound text,                                                -- the account real money goes to. Once it's one, this page can't send it to another.
  heard_at timestamptz,                                      -- the last time Stripe told us something, signed
  at timestamptz not null default now()
);
alter table public.server_keys enable row level security;
revoke all on public.server_keys from public, anon, authenticated;
grant select, insert, update, delete on public.server_keys to service_role;
