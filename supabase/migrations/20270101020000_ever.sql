-- Duo until day 999,999 (docs/payments.md, "Once"): paid once, by either of them, and it doesn't end. It's kept among the subscriptions as ever_<what Stripe calls the payment>,
-- with no last day.
alter table public.subscriptions drop constraint if exists subscriptions_every_check;
alter table public.subscriptions add constraint subscriptions_every_check check (every in ('month', 'year', 'ever'));
