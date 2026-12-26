# In with one tap

Nobody fills in a form to find out what Belluh is. Since 2026-12-25 "Start free" deals the first cards, the last of them opens Home,
and whoever gets the link is at home with the other one after a single tap. An email or a Google account can be added any time; until
then the account is one this browser holds and nothing else opens. In the code that's a **guest** (Supabase calls it an anonymous sign-in).

| | The server 150 ms away | On this machine |
|---|---|---|
| From "Open our Belluh" to the first card | 0.15 s | 0.1 s |
| From the last card to Home | 0.4 to 0.5 s | 0.35 s |
| From "Join Anna" to being at home with Anna | 1 s | 0.5 s |

The first evening it was live, the last card took 3.4 seconds: fourteen questions to the server, one after another, most of them about
things a new account can't have. What keeps it fast:

- The account is made while the last card is still flying off (`onLast`), and nothing is asked about an account this page made a moment ago
  (`justMade` in `src/lib/oneTap.ts`).
- Home opens on what they said, and saving it follows (`src/lib/begun.ts`). This device holds each part until the server has it, so closing
  the page early or losing the connection loses nothing: it's saved the next time they come, once. Its first card is there at once too:
  nothing can be planned yet (`fresh` in `src/components/InviteFirst.tsx`).
- What does have to be asked is asked at the same time: two rounds of questions to open Belluh for anyone, not six (`loadUserData`).
- Nothing asks the server who's signed in before doing something (`signedIn` in `src/lib/supabaseClient.ts`): the write itself checks that.
- An invitation fetches the app as soon as it's drawn (`src/boot/site.tsx`).

## How it goes

1. **She starts.** Two names on the front page, "Open our Belluh" (`src/components/front/Names.tsx`), or any "Start free". The first cards
   (`src/pages/Onboarding.tsx`) need no account: how you met, day 1, your names (not asked when the front page has them), one line.
   What starting means (terms, privacy) is said on the first one, with "Log in" for whoever has an account.
2. **The last card lets her in** (`finishStart` in `src/App.tsx`, `comeIn` in `src/lib/oneTap.ts`). Only now is there something to keep, so
   only now is an account made: nobody who looks at the first card and leaves is ever in the database.
3. **He says yes.** The invitation is the question, so his tap on it is the answer: `sayYesTo` holds it for this page only, he comes in, and
   `accept_partner_invite` connects them without asking again. He's called what she calls him (`partner_name`) until he says otherwise;
   somebody who came with Google goes by the name Google has, which nothing else would have saved.
   A link still works once. Someone who opens a used one is told, and starts one of their own.
   **Behind a drawing** (docs/draw-me.md) there's no invitation to send: "Start our museum" is the same button for both. Whoever gets in first
   leaves a one-time token behind the same link, sealed, and the second one's tap uses it (`wayIn` and `leaveWayIn` in `src/lib/draw/museum.ts`). If
   both tap in the same second, one of them gets the ordinary card to connect.
   Whoever is waiting inside doesn't have to reload: `src/App.tsx` asks whether the other one has joined, every 5 seconds at first and every minute
   later, only while the page is being looked at.
4. **They keep it** (`src/components/KeepIt.tsx`): Google, or a link to their email, on the same account, so nothing moves and nothing is lost.
   It's offered once right after the link has been sent, as a card in the deck every other day (`safe`), on their own page, on the
   invitation screen, and before logging out, because for a guest that's the end of it. An email asks for a password afterwards, for
   other phones.
   **Behind a dare** (docs/dont-say-it.md) it's the same: "Start our Belluh" is one button for both, whoever gets in first leaves the token behind the link, and what the two of
   them said until then comes along, once (`src/lib/word/ours.ts`, `slips_bring`). Somebody who's waiting in Belluh can dare the other one from there: then the way in is
   behind the link from the start.

When the server can't let anyone in this way, the form (`src/pages/Auth.tsx`) comes up with the names and day 1 still in hand. A gift goes
through the form too: it's worth money and shouldn't hang on one browser.

Nobody is handed a stranger's face. Somebody without a picture of their own is the first letter of their name on their side's color, as on
the front page (`src/lib/avatar.ts`). Until 2026-12-25 it was a drawn face made from their email or account number, asked of an outside
service by everybody who looked at it; those are treated as not chosen, and never asked for again.

## What's different for a guest

`supabase/migrations/20261225010000_one_tap.sql`. The rules on what they may read and write are everybody's.

- Bella answers 30 times an hour instead of 40, and all guests together never use more than a quarter of what there is in an hour. That's
  also what keeps a script from running up Google's bill: 500 talks and 750 of the app's own questions an hour, for all of them together.
- They can't look up whether an email has a Belluh (`find_user_by_email`).
- No restaurant is phoned for them, and nobody pays for Duo, until there's an email or Google behind the account.
- Someone who came in, left nothing and hasn't been back for 30 days is deleted (`sweep_guests`, from `belluh-nudges`). One line, one saved
  date, one word to Bella or a partner is enough to be kept.

`supabase/migrations/20261225020000_names_kept.sql` also keeps everybody, guest or not, from writing the columns in `profiles` that say who
runs the place and who has paid. A new column there that people write themselves needs its own grant, or saving it fails.

## The switches

Three sign-in settings, set by the release (`scripts/sign-in-addresses.jq` in `.github/workflows/supabase-deploy.yml`): anonymous sign-ins on,
manual linking on (what lets a guest add Google), and 150 new guests an hour from one address instead of 30, because a campus is one
address. By hand: Supabase, Authentication, Sign In / Providers, and Rate Limits.

Supabase's own mail server sends only a few emails an hour. Before many people keep it by email, connect one of our own (Authentication,
Emails, SMTP); Google has no such limit. The sheet says "Too many emails right now" when it's reached.

Safari forgets what a site keeps after seven days without a visit, and a guest with it. That's why it's offered early.

## Checking it

`tests/e2e/onetap.app.e2e.mjs` walks it in a browser as both people (38 checks), `tests/e2e/onetap.e2e.test.mjs` on the server (9 scenarios). After a release,
`tests/e2e/live/two-people.mjs <address>` does it once on the live site and deletes both accounts. The first time it did, joining failed: the live
database had no `partner_name`, which every test here took for granted (tests/e2e/README.md, "Database").
