# Payments: Duo, and a year of it as a gift

Duo is one subscription for the two of them, bought by either one. A gift is a year of it, paid once by anybody. Until
there's a Stripe key, payments are off: nobody is asked to pay, nothing is limited, and everything below waits.

## Switch it on

1. Stripe, Developers, API keys: copy the **test** secret key (`sk_test_...`).
2. GitHub, `notlsz/new-belluh`, Settings, Secrets and variables, Actions: add it as the secret `STRIPE_SECRET_KEY`.
3. Actions, "Deploy Supabase backend", Run workflow. It makes the rest at Stripe itself: the webhook that says who has
   paid, and, the first time each is needed, the products "Belluh Duo" and "A year of Belluh, as a gift" and the page for
   cards and receipts.
4. Buy it once with Stripe's test card, look at Me, cancel it, keep it. Then give a year at belluh.com/give with the test
   card, and open the link it gives you.
5. Swap the secret for the live key and run the workflow again. The same steps are done for the live account.

To switch it off, delete the secret on GitHub **and** `STRIPE_SECRET_KEY` in Supabase (Edge Functions, Secrets). People who
already pay stay subscribed at Stripe until someone cancels them there, so cancel them first.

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
- **Refund** a gift nobody opened when its giver asks (the Terms promise it, 9.3): refund the whole payment in Stripe. The
  webhook closes the gift; one that was open ends.

Orders from before 2026-12-24 (status `requested`, no `code`) were only ever written down: nobody paid, and nobody was told.
If there are any, somebody should write to those people.

## Tests

`npm test` (tests/pay.test.ts, tests/gifts.test.ts), the two `Payments` scenarios in `tests/e2e/dates.e2e.test.mjs` and
`tests/e2e/gifts.e2e.test.mjs`, with a stand-in for Stripe (`tests/e2e/fake-world.mjs`); in a browser,
`tests/e2e/dates.app.e2e.mjs` and `tests/e2e/gifts.app.e2e.mjs`. It hasn't met the real Stripe yet: that's step 4 above.
