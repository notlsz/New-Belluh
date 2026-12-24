-- A gift is paid for on the spot and arrives as a link: whoever holds the link opens it, once, for the two of them
-- (supabase/functions/_shared/gifts.ts). Still only the server reads and writes these.
alter table public.gift_orders
  add column if not exists code text check (code ~ '^[a-z2-9]{20}$'),              -- the link's secret
  add column if not exists look smallint not null default 0 check (look between 0 and 20),   -- which occasion, in the page's order
  add column if not exists lang text check (char_length(lang) <= 12),
  add column if not exists session_id text check (char_length(session_id) <= 255), -- Stripe's checkout
  add column if not exists currency text check (char_length(currency) = 3),
  add column if not exists amount integer check (amount >= 0),                     -- what was paid, in the smallest coin
  add column if not exists paid_at timestamptz,
  add column if not exists refunded_at timestamptz,
  add column if not exists opened_by uuid references auth.users(id) on delete set null,
  add column if not exists opened_at timestamptz;
create unique index if not exists gift_orders_code on public.gift_orders (code) where code is not null;
create index if not exists gift_orders_opened_by on public.gift_orders (opened_by) where opened_by is not null;

-- A link needs no address of theirs, and there's no email to send it with
alter table public.gift_orders alter column recipient_email drop not null;
alter table public.gift_orders drop constraint if exists gift_orders_delivery_check;
alter table public.gift_orders add constraint gift_orders_delivery_check check (delivery in ('link', 'email', 'card_to_them', 'card_to_giver'));
