# Payments: Duo, Duo until day 999,999, and a year of it as a gift

Duo is one subscription for the two of them, bought by either one. It can also be paid for once and kept ("Once", below). A gift is a year of it, paid once by anybody. Until
there's a Stripe key, payments are off: nobody is asked to pay, nothing is limited, and everything below waits.

## Switch it on

**On belluh.com/numbers, under "Taking money".** Paste the secret key of the Stripe account the money should go to (Stripe, Developers, API keys). The page sends it to `belluh-keys`, which asks Stripe whose it is,
tells Stripe where to send its events, makes the three things that are sold, and keeps the key sealed in `server_keys` (`_shared/handed.ts`). It's on within a minute, everywhere, and nothing ever shows the key again.

- **Try it first.** A key that starts with `sk_test_` asks nobody for money. "Walk through it" opens a checkout with the real price; pay with 4242 4242 4242 4242, come back, and the page says whether it's paid and
  whether Stripe reached us. Then paste the one that starts with `sk_live_`, and buy it once yourself: look at Me, cancel it, keep it, and give a year at belluh.com/give.
- **Real money goes to one account.** Once a live key has been used, the page takes no other account's, also not after it was switched off. A new key of the same account is fine. Whoever gets hold of the page's own key
  could switch payments off, and no more. To move to another Stripe account: `update server_keys set bound = null where name = 'stripe'`, or the way below.
- **Switch it off** on the same page, once nobody pays by the month or the year any more: whoever does would go on paying at Stripe for what everybody has for nothing.
- What seals the key is made from the server's own key at Supabase. If that one is ever changed, payments are off until the key is pasted again.

**Or on GitHub,** as before, and one that's set there comes first: the secret `STRIPE_SECRET_KEY` (Settings, Secrets and variables, Actions), then Actions, "Deploy Supabase backend", Run workflow. To switch that off, delete the
secret on GitHub **and** `STRIPE_SECRET_KEY` in Supabase (Edge Functions, Secrets). People who already pay stay subscribed at Stripe until someone cancels them there, so cancel them first.

In Stripe itself, once: the public business details (the name people see on their statement; "Belluh" is fine, it says
nothing about what it's for), and, in Settings, Emails, receipts for successful payments and refunds.

| Where | Name | What it does |
| --- | --- | --- |
| Repository secret | `STRIPE_SECRET_KEY` | switches payments on |
| Repository variable | `STRIPE_TAX=1` | works out tax at the checkout; set up Stripe Tax first |
| Repository variable | `STRIPE_EU=1` | sells Duo and gifts in the European Economic Area too; read the next section first |

## Where it isn't sold yet: the European Economic Area

Duo is free there for now: no price is asked for, and the dates don't stop after two. When one of a couple is there, it's
free for both. Someone there who starts giving a gift is told at the first answer that there's nothing to buy yet. Who's
there is read from their phone's clock, for every country in the EEA (`soldAt`). What has to exist first:

- **A way to withdraw, on the site.** Since June 19, 2026 a contract made online in the EU needs a withdrawal button for as
  long as the 14 days run ([K&L Gates, July 2026](https://www.klgates.com/thought-leadership/New-EU-Withdrawal-Button-Requirement-Practical-Implications-and-Recommendations-for-US-and-Global-Online-Sellers-7-8-2026)).
- **In Germany, a cancel button that works without signing in**, leading to one page that takes the cancellation
  ([§ 312k BGB](https://www.gesetze-im-internet.de/bgb/__312k.html); [OLG Nürnberg, 3 U 2214/23](https://www.gesetze-bayern.de/Content/Rtf/Y-300-Z-GRURRS-B-2024-N-22885?all=False)).
  Without it, anyone may cancel at any time and competitors can send warnings.
- **An email that confirms either one.** Belluh has no way to send email yet, which is why this isn't built.

Set `STRIPE_EU=1` once those three are there. A lawyer should read the Terms before the first live sale anywhere.

## What it costs

Two dates are free, no card. Then Duo, by the ladder in docs/growth/global-decisions.md, in the reader's own money:
`supabase/functions/_shared/prices.ts`. The website, the app and the checkout read that one file, so the price shown is
the price charged. A year is six months' price. A country without a line pays the US price in dollars. Changing a price
changes it for new subscriptions; whoever has Duo keeps the price they started with.

The year is also said by the date ("That's $3.47 a date"): the year's price over the dates in it at their rhythm, rounded up,
so it's never less than what they pay (`eachOf`).

It's asked for in three places, always with what it costs, that it renews and how to stop: when the two free dates are had,
as the season ticket once they've both loved one, and on Me.

## How it works

- `belluh-pay`: where the two of them stand, a checkout, stop, keep, cards and receipts. Cards are typed on Stripe's page
  only; Belluh keeps the subscription's id, status, price and dates (table `subscriptions`, readable by the server alone).
- `stripe-webhook`: an event only says which subscription to look at. What's kept is read back from Stripe, so a late,
  repeated or made-up event changes nothing.
- Either one's subscription covers both, for as long as they're connected.
- Cancelling takes two taps on Me and no email. It stays on until what's paid for ends.
- A card that fails gets a week before anything stops.
- Whoever pays is told before it renews: two to four weeks ahead for a year, once a year for a month
  ([California asks for it](https://oag.ca.gov/node/608083)).
- Deleting an account cancels what it pays for first. If Stripe can't be reached, nothing is deleted, and it says so.
- In the iPhone and Android apps there's no price and no checkout, because the stores don't allow it; whoever has Duo has
  it there too.

## Once: until day 999,999

Some people would rather own a thing than rent it, and nobody who says "until day 999,999" (docs/day.md) should be asked again next month. So Duo can be paid for once:
US $365, which is a dollar a day for one year and then nothing. Everywhere else it's what about twelve months cost, and where a coin or a small note a day comes to that, exactly that:
100 yen, 1,000 won, 10 pesos, 2 reais, 20 rupees (`EVER` in `prices.ts`; `aDay` when it's a coin). Every price but the US one is an estimate, like the ladder it comes from.

- **Why it isn't giving it away.** A year costs six months' price, and most years aren't renewed: RevenueCat's 2025 figures have a median of 28% of yearly plans still paying after a year.
  Somebody who pays for twelve months at once pays about twice what an average year brings in, on day one, when it's needed. What it can cost later is Bella's model and the calls she makes,
  so look at what the heaviest tenth of them use before selling it to more than the first thousand couples.
- **Where it's offered.** On the price list, on Me (also to whoever has it by the month or the year), and on day 999,999 itself (src/components/day/Ahead.tsx). Never in the store apps, never where Duo isn't sold.
- **How it's kept.** Among the subscriptions, as `ever_<Stripe's payment>`, with no last day (`isEver`, `settleEver`). It's paid when Stripe says so, asked for by the return from the checkout and by the webhook.
  What either of them still pays by the month or the year is set to end by itself, so nobody pays twice.
- **Giving it back.** Refund the whole payment in Stripe and the webhook ends it. Deleting an account ends it as well, with nothing to cancel.
- **What it promises.** "It lasts as long as there's a Belluh", never "forever" (Terms, 9.3).

## A day that's missed

"If Bella ever misses one of your days, you get it all back." Nobody who sells a calendar says that, and it's the one thing Duo is for. It's written in every language, on the price list, on Me and in the Terms (9.5), and all of it
is behind one line, `PROMISE` in `prices.ts`, because it's the founder's money. Before it's switched on: a week of `occasion-reminders` without a missed run, and somebody who reads support@belluh.com.

## A place's first hundred

Duo until day 999,999 at nothing (docs/day.md, "A place"), kept as `ever_seat_<place>_<number>` with an amount of 0 (`isSeat`), so everything that asks whether they have Duo already knows. `paying` on
belluh.com/numbers doesn't count them. It's also said on Me while payments are off. What a hundred of them cost is what planning for a hundred couples costs: open one place at a time.

## Gifts

A year of Duo from anyone, with no account, to any two people: $179.99, once, the same everywhere (`GIFT_USD` in `prices.ts`).

1. **Giving** (`src/components/GiftSection.tsx`, on the front page and at belluh.com/give, where couples already on Belluh
   find it from Me): whose year, what for, how it arrives, who from. The button goes to Stripe's page. Turning back finds
   everything as it was left (kept in that tab only).
2. **Paid** (`src/pages/Gift.tsx`, `/gift?g=CODE&s=CHECKOUT`): the envelope, sealed, and a link to send. Stripe's receipt has
   the same link in it, so a closed tab loses nothing. Coming back later, the page says when they've opened it.
3. **Opened** (`/gift?g=CODE`): it arrives closed, with their names on the front. It opens by hand, says what it is, and
   "Start our year" is signing up, or going home if they have an account. The code goes with the account, so a confirmation
   email opened on another device still opens the gift. The app asks `belluh-gift` to open it once they're in.
4. **Theirs for a year from that day**, for whoever opened it and the partner they're connected with. It's kept among the
   subscriptions as `gift_<id>`: Me says who it's from and until when, with nothing to cancel. Nothing renews it. If one of
   them already pays for Duo, the gift waits and its link still works afterwards.

What decides: `supabase/functions/_shared/gifts.ts` and the function `belluh-gift`. A gift is paid when Stripe says so (asked
by the webhook, and whenever its link is opened before that), and opened by the first who gets there. The table is `gift_orders`, readable
by the server alone; the code in the link is the only key to it.

**What a person has to do:**

- **Mail the cards.** Someone who chose a card in the mail paid for it to be sent. In Stripe, the payment's metadata has
  `mail_to`, `address`, `by` (the day it should be there, if they picked one) and `card` (what to write on it); the gift's link
  is in the payment's description. Belluh doesn't keep the address itself.
- **Refund** a gift nobody opened when its giver asks (the Terms promise it, 9.4): refund the whole payment in Stripe. The
  webhook closes the gift; one that was open ends.

Orders from before 2026-12-24 (status `requested`, no `code`) were only ever written down: nobody paid, and nobody was told.
If there are any, somebody should write to those people.

## Tests

`npm test` (tests/pay.test.ts, tests/gifts.test.ts), the `Payments` scenarios and `Until day 999,999` in `tests/e2e/dates.e2e.test.mjs` and
`tests/e2e/gifts.e2e.test.mjs`, with a stand-in for Stripe (`tests/e2e/fake-world.mjs`); in a browser,
`tests/e2e/dates.app.e2e.mjs` and `tests/e2e/gifts.app.e2e.mjs`. It hasn't met the real Stripe yet: that's step 4 above.
