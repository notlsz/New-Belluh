# Belluh

Consumer AI couples app: a shared love journal for two plus Bella, an AI agent that remembers occasions and plans dates, flowers and gifts over iMessage, SMS, WhatsApp, Telegram and LINE. React + Vite + TypeScript front end; Supabase edge functions in `supabase/functions` (shared logic in `_shared/`).

## Growth and localization: read the playbook first

Any work on a market, a country, pricing, a language, a channel or growth starts with `docs/growth/README.md`:
- `docs/growth/strategy.md` and `global-decisions.md` hold the rules; `docs/growth/markets/<iso>-<name>.md` holds each country's plan and log; `build-list.md` the product priorities.
- After shipping market work, run `node scripts/growth-status.mjs` (it regenerates what is shipped per market from the code), then add a line to the market's Log and to `docs/growth/CHANGELOG.md`.
- Crisis lines in `supabase/functions/_shared/safety.ts` must be verified at the source before they are added. Never weaken the safety baseline or discreet mode for growth.

## At home everywhere: read "Home" in docs/growth/global-decisions.md before anything new

Everything new is made for each of the places in `HOMES` (`src/i18n/place.ts`: the 40 largest economies and every continent's largest), not translated into them: their words, what they'd bring to make up, names, first
dates, apps, days, greeting, price and script, and what's never shown there. A place comes from the clock, a language from the browser. After it: `tests/place.test.ts`, and a look in at least six
places' clocks and languages, one of them read from the right.

## The front door: read docs/front-door.md first

The public pages are HTML written at build time, one address per language; the app loads only for signed-in people and
for links that need it. A new public page goes in `src/site/routes.ts` and `src/site/pages.ts`; a new word table a public
page uses goes in `GROUPS` in `scripts/words.mjs`; an address of the app needs a rewrite in `vercel.json`. The first
drawing in the browser must match the HTML. After changing a public page run the checks listed there, in every language. What pages share is kept in a few files (`scripts/chunks.mjs`): a new module that several public pages need goes in one of them.

## Day one to day 999,999: read docs/day.md

"What day are you two on?" (belluh.com/day) is the front door: the number first, no account, nothing leaves the phone until it's sent. A thing two people have outlasted has its first and last day in
`tests/day.test.ts`; nothing goes in without both. In Belluh the number on Home opens the days ahead (`src/components/day/Ahead.tsx`), each with everything that can be on it. What the business is and what it leaves to others: docs/growth/ten-founders.md.
A list for a group chat, the number on a lock screen, a letter nobody can open before its day and a place's first hundred begin there too (the same doc). A letter by link can't be read by us, one in Belluh could be: its words say so.
The book is the way it travels: everybody writes the two of them one line, and it opens on the day they get to where whoever wrote it is now. When a line opens is the database's doing, never the page's; nothing may show a line to anybody else, or a day early,
and the Terms promise that every seal breaks 60 days before Belluh ever closes. belluh.com/wedding is about it.
After changing any of it: `npm test`, `tests/e2e/day.e2e.test.mjs`, `book.e2e.test.mjs`, `everybody.e2e.test.mjs` and the walks `day`, `book` and `everybody`.

## The numbers: read docs/numbers.md

belluh.com/numbers counts, for each of the ten founders in docs/growth/ten-founders.md, what people really do, and scores it by a formula. It opens with a key only the founder has: the database has its hash, and the key is never written into
this repository, a log or a message on it. A new thing that's meant to spread, bring people back or be paid for says which of the ten numbers it moves; if it's none of them, don't add it.
On the same page the founder pastes the Stripe key (docs/payments.md) and writes back to people by hand: a key pasted there is never sent back, printed or logged. After changing any of it: `tests/e2e/keys.e2e.test.mjs` and the walk `keys`.

## One thing: the kiss. Read docs/kiss.md first

Once a day both phones say "Now.", the two put a thumb each on one phone and kiss, and Belluh times and draws it. Everything else is a reason to owe one, the place it happens or the wall it hangs on: before adding
anything daily, say which of the three it is, and if it's none of them, don't add it. It takes both all the way through, no camera, no streak, "Not tonight" isn't told, a lock screen says "Now." and never what for, and nothing goes
out where one may be afraid of the other. Where a kiss isn't talked about it's a hand or a hug (`src/lib/kiss/where.ts`). After changing any of it: `npm test`, `tests/e2e/kiss.e2e.test.mjs`, and the walk `tests/e2e/kiss.app.e2e.mjs`.

## What a kiss sounds like: read docs/kiss-song.md

For as long as the two of them kiss it plays their song, and the next kiss goes on where it stopped. Every note is worked out from the one line that's kept, so it's the same on every phone: change `src/lib/kiss/song.ts` and everybody's
song changes with it, also the ones they've finished. Only instruments that are ours to use (CC0 or made here), nothing by anybody else, nothing recorded from anybody's phone. Never a sound before a tap, never a flash faster than
.75 seconds. After changing any of it: `npm test` (`tests/song.test.ts`), the walks `kiss` and `try`, and listen to it on the speaker of a phone.

## From afar: read docs/afar.md

A thumb each on two phones, for two who aren't in one room. Their song plays while both hold on, and the picture has a gap as wide as the days since their last kiss, which only the next one closes. It's never called a kiss, never counted as one and pays
for nothing. Whatever comes from the other phone is a stranger's until it's checked (`src/lib/far/room.ts`), and nothing the two phones say to each other is kept. After changing any of it: `npm test`, `tests/e2e/far.e2e.test.mjs` and the walk `far`.

## Home is one deck a day: read docs/deck.md first

Home, the front page, signing up and the invitation are all worked by the swipe people met with, and share one look: one
solid color a screen, the big voice (`.font-display`), 3D emoji, no borders, lines or gradients. What's in the day's deck
is decided in `src/lib/deck.ts`: six cards a day in all, one round a day in turn (portrait, five picks, question), and the kiss last. After changing any of it: `npm test` and `tests/e2e/deck.app.e2e.mjs`.

## In with one tap: read docs/one-tap.md

"Start free" and a yes to an invitation let people in without a form, as guests one browser holds, until they add Google or an email. After
changing how anyone gets in, what the first cards ask, the invitation or logging out: `tests/e2e/onetap.app.e2e.mjs`,
`tests/e2e/onboarding.e2e.mjs` and `npm run test:e2e`.

## Plot Twist, the colors and Jinx

- Asking a crush out (`/crush`, and the quiz they get): docs/plot-twist.md. It says who it's from and who sees the answers before the first question, and
  no is as easy as yes. Don't trade either for a better number.
- The colors people wear: docs/colors.md. A new screen's ground comes from `ground()` in `src/lib/deck.ts`, never a fixed color.
- Five picks a day for two: docs/jinx.md.

After changing any of them: `npm test`, its scenarios in `tests/e2e/*.e2e.test.mjs` and its walk (`ask`, `colors`, `jinx` in `tests/e2e/*.app.e2e.mjs`).

## Draw me and the museum: read docs/draw-me.md

Ten seconds a day each of them draws the other, and the Museum tab (it was Story) is where it hangs. Nobody sees the other's before both have drawn: not
on a link, not on a wall, not in the app. The plaque's last line is worked out from how it was drawn, never made up, and never about somebody's looks.
After changing any of it: `npm test`, `tests/e2e/draw.e2e.test.mjs`, and the walks `draw` and `wall` in `tests/e2e/*.app.e2e.mjs`.

## Don't say it: read docs/dont-say-it.md

One word a day neither of the two can say, played by link, on one phone, at a whole table and in Belluh, where it's Home's first card and what the journal is made of. What it costs is paid with a kiss (docs/kiss.md). No word is ever one somebody
needs to be safe (`NEVER` in `src/lib/word/day.ts`), nothing we write says the day's word itself, whoever said it decides whether it counts, and a phone's lock screen never
hears the word or the line. After changing any of it: `npm test`, `tests/e2e/word.e2e.test.mjs`, and the walk `word` in `tests/e2e/word.app.e2e.mjs`.

## What Bella does by herself: read that part of docs/belluh-agent.md

She goes back through everything, looks outside, does big jobs in steps that can be seen, keeps doing things, settles what the two can't agree on, works the app and takes it back (`_shared/moretools.ts`, `abilities.ts`). Nothing reaches a partner or costs money
without a tap. She may not say it unless she did it (`honest.ts`). What one of them turned down is never shown to the other. A place she can open goes in `PLACES` in both `_shared/moretools.ts` and `src/lib/open.ts`. After changing any of it: `npm test`,
`tests/e2e/works.e2e.test.mjs`, the walk `works`, and the exam with the real model (the workflow AI check, `what=bella`).

## The map is ours: read docs/map.md

Where two people might go and what every place is called, the whole world, in files of our own (`supabase/functions/_shared/ownmap.ts`, made monthly by `scripts/map`). Nothing on the server asks a public map service: they refuse Supabase's addresses, and
where somebody lives is nobody's business. A new source outside is only done when it has answered the live server (`belluh-agent?sees`, asked after every release): a laptop always gets an answer. After changing any of it: `npm test` (`tests/ownmap.test.ts`), and `node --experimental-strip-types scripts/map/check.mjs` on a built map.

## The standing date and Duo

One evening, planned by Bella for the two of them, is the first card on Home and what people pay for. How it behaves is in docs/belluh-agent.md ("The standing date"); prices, Stripe and where Duo isn't sold yet in docs/payments.md. Prices are written once, in `supabase/functions/_shared/prices.ts`. What Bella sends is written by hand in `_shared/datewords.ts`, every key in every language. After changing any of it: `npm run test:e2e` and `tests/e2e/dates.app.e2e.mjs`.

## Hosting

The site builds for Cloudflare Pages with `npm run build:cloudflare`; where it is live today and how to release is in docs/hosting.md. `vercel.json` is still where routes and headers are written; `scripts/cloudflare-pages.mjs` carries them to Pages and stops the build on anything Pages can't take.

## Conventions

- Tests: `npm test`; types: `npx tsc --noEmit -p .`; Bella's server for real (Postgres, functions): `tests/e2e/README.md`; also run a `vite build`, because `lucide-react` is aliased to `src/lib/emojiIcons.tsx` and a missing icon breaks the build but not tsc.
- UI strings live in `src/i18n` and `src/i18n/ui/*.ts`; every key in every language, no em dashes or the characters • · in user-facing text.
- Commit as `Claude <noreply@anthropic.com>`.
