# The front door

What anyone sees before they're a couple on Belluh: the public pages, the invitation, signing up. Since 2026-12-23 they
arrive as finished HTML, one address per language, and the app (`src/App.tsx`) is downloaded only by people who need it.

| Same phone, 4G, same test | Before | After |
|---|---|---|
| First words on the home page | 7.1 s | 0.6 s |
| The photo, sharp (a soft blur of it is there with the first words) | 9.0 s | 2.0 s |
| Phone frozen while scripts run | 2.7 s | 0.3 to 0.4 s |
| Downloaded | 1,972 KB in 59 requests | 534 KB in 51 requests |

Measured on this machine at 1.6 Mbps, 150 ms and a processor slowed four times, median of three; "after" again on 2026-12-24,
with the front page as it is below. Chrome's "largest contentful paint" leaves out a photo that fills the screen, as the old
first photo did, so the photo is timed on its own.

## How a page gets there

1. `vite build` makes two entries out of `index.tsx`: the **site** (`src/boot/site.tsx`, no app, no account connection) and
   the **app** (`src/boot/app.tsx`).
2. `scripts/prerender.mjs` draws every public page in every language and writes it out: `/`, `/ja/`, `/ko/about`, and so on
   (11 languages, 35 pages), each with its title, description, share card, language links, the few styles it needs
   inline, and hints for only its own files. It also writes `app.html` (a splash, then the app), `404.html`,
   `sitemap.xml`, `robots.txt` and `llms.txt`.
3. A few lines in the head (`src/boot/head.ts`) run before anything is drawn. Signed in on `/`: the splash and the app.
   A reader of another language: their own address. An older `/?invite=` link: the invitation.
4. React takes the HTML over in place. The first drawing in the browser must match what was written, so anything that
   depends on the browser (screen, time, WebGL, storage) waits for an effect or asks `src/lib/firstDraw.ts`.

The first buttons of a page are links as well (`src/components/front/Go.tsx`): the page is there a second or two before its scripts are on a slow phone, and
a tap in between has to count.

Which address needs what is one list: `src/site/routes.ts` (pages) and `src/site/pages.ts` (code and words per page).

## The front page

One thought from top to bottom: a dating app is about day 1, this is for the days after (`src/pages/LandingPage.tsx`). The founder
put it together on 2026-12-24 with the page before it and this one side by side: that one's photo, this one's line, and nine parts
of the old page back in the new look. **Ask him before anything on it is taken away.**

1. **A night out, and one line** (`src/components/front/HeroPhoto.tsx`): "{app} finds love. Belluh keeps it.", then the sentence that
   says what Belluh is, because a stranger has five seconds: "The app for couples, from day 1 to day 999,999." The two of them are beside the words on a laptop and above them on
   a phone; no word lies on a face. "What day are you two on?" is first and goes to `/day` (docs/day.md), which anybody can answer alone, in a second, with nobody signed in; "Start free" second. Once the page is up the window behind them
   moves: a few drops run down the glass and now and then a car's light passes over the rain (`rain.ts`, drawn with the photo's own
   pixels, only on the glass; off for reduced motion and data saving, and it stops itself on a slow phone).
   Right under it, **the question itself** (`DayIt.tsx`): pick the day it started, and the number is a page away. Then **the one thing all of it leads to** (`KissIt.tsx`, docs/kiss.md): "Write a song by kissing." The two on the page kiss for 6.4 seconds, 2.3 and 11.7, over and over, and it draws each one; "Hear this one" plays it (docs/kiss-song.md), and until somebody taps that the page is silent and fetches no music. Where the reader's place would rather
   not talk about a kiss it's holding hands. Then **the word nobody can say** (`SayIt.tsx`, docs/dont-say-it.md): somebody says it three times, blacked out, and owes more kisses each time. In the last two
   weeks of December "Happy New ████!" comes up after it, in the greeting of wherever the reader is, with the 51 places midnight gets to one after the other (`Eve.tsx`, `Hello.tsx`, docs/dont-say-it.md), and before the day of lovers that one; both are in the page and the calendar shows one before anything is
   drawn (`data-eve`, `src/boot/head.ts`). Then **you draw each other** (`DrawEach.tsx`, docs/draw-me.md): two real drawings in their frames, stroke by stroke as they were
   made, the plaques, and what each was sold for. The names on them are the page's own two.
2. **Half you. Half them.** (`TwoHalves.tsx`): his half and hers as one face, and the button takes half of yours (docs/other-half.md).
   The seam can be dragged. Both portraits are licensed and synthetic, nobody's face (`public/half/README.md`).
   Under it, what Belluh is for in four lines (`ForAll.tsx`): dates, remembering, fun, everything in between. Each goes to the part that shows it.
   Then **day 0** (`DayZero.tsx`): the reader plays the quiz a crush gets, and the page asks them out (docs/plot-twist.md).
3. **Put your names on it** (`Names.tsx`): two names, and every part of the page under it says them instead of the sample couple
   (`WithNames` in `src/i18n/index.tsx` lays them over `d.common.me` and `d.common.partner`). They stay in the browser. "Send it to
   Tom" passes the page on with the names after its #, which no server is ever sent (`src/lib/two.ts`), and Tom is told who it's
   from before anything else. "Open our Belluh" beside it opens the real thing with those names in it, no form (docs/one-tap.md). A line that names somebody uses `{name}`, fits any name and never says
   he or she; one that has to (hero.line) has a second version in `src/i18n/ui/two.ts`.
   From here on a small bar counts the days while the page scrolls, 1 to 10,957, and leaves when the scrolling stops (`DayBar.tsx`).
   Then **pick your color** (`Colors.tsx`, docs/colors.md): the part of the page it's on turns whatever is picked, and both colors go along to
   signing up.
4. **A deck you can play** (`DaysAfter.tsx`): day 1 (the photo from the top), day 9, an evening to say yes to, the ticket it
   prints, and the days after that to day 10,957. The last card asks what day it is for the two of them; that date goes along to
   signing up (`src/lib/dayOne.ts`), where it's the first thing they see.
5. **Who's the better half?** (`BetterHalf.tsx`): the visitor taps one, the crown goes on, and the other one owes a date.
6. **What she does.** It's tonight and you forgot (`Tonight.tsx`): four things against a running clock, in the four cities a reader
   there would know. A wall of tickets, a date a week. The days between two dates filling in (`RollGaps`). Then what all of it is
   for, on a screen of its own: "Built to get you off your phone and back to each other." The film, and who uses it.
7. **What she notices.** The ordinary Tuesdays that slip away, the insight she leaves on one (`Noticed.tsx`), and ten weeks of the two
   of them going quiet, with the note she sends one of them (`Quiet.tsx`, her real words from `_shared/quiet.ts`).
8. **The story you already have** (`Roll.tsx`): a blank page and the photos that come in around it; what they remember, each kind on
   its own color; the phone in airplane mode they never leave; where each piece comes from and the one story it becomes. Then
   the app you met on.
9. For every first and every 78th (`Firsts.tsx`): a question asked there waits inside the app. Texting Bella, the studies, one price for
   two as a season ticket, a year as a gift, the questions, and day 10,957 again.

What holds for every part: one solid color a screen and never the neighbor's, no lines, nothing pale to read, pictures drawn no larger than
they are. What moves does it once, when it's looked at (`src/lib/useSeen.ts`), and the page arrives with it already in place. Cards
that change keep the size of the longest, in every language, so nothing under them jumps.

It names the app that leads where the reader lives only where `leadingApp` in `src/components/MetOnApp.tsx` allows it, with
a line saying whose trademark it is; everywhere else it says "dating apps". The share cards never name one.

Everything else Belluh does (the app's own screens, what it works with, entries and what she makes of them, the vault, Clarity, why) is
on `/inside` (`src/pages/Inside.tsx`), which opens on the app itself. A link to a section works from either page: `go('/inside#stories')`.

The gift (`src/components/GiftSection.tsx`) is a season ticket in an envelope: one question at a time, and what's being
celebrated colors the section. Every part of the page starts at the footer's left edge (`.page-x` in `src/styles.css`).

The three phones at the top of `/inside` are the app itself in the page's own language, taken by `scripts/app-screens.mjs`. Run it when
the app's look changes.

Starting needs no form: `src/pages/Onboarding.tsx` deals four cards (how you met, day 1, your names, one line), only the names have to
be answered, and the last one opens Home. How that works, and how someone keeps it with Google or an email, is in docs/one-tap.md. The
form (`src/pages/Auth.tsx`) is for logging in, for opening a gift, and for when the server can't. How Home works is in docs/deck.md.

## In a few files

Left alone, the builder makes a file of every module two pages share: `/day` asked for 43 scripts, some of them 200 bytes. `scripts/chunks.mjs` says what's kept together: the shell every page has, the bar, the footer, the
words and what looks them up, and what a day, a kiss, a drawing and the word are made of. Now it's 15, and on a slow phone (4 times slower, 1.6 Mbit/s, 150 ms away) the first question can be answered after 2.3 seconds
instead of 2.9. Two rules: no two of them may need each other, and a group is only worth it when whoever needs one of its modules needs nearly all of them. `tests/front-door.test.ts` holds the first;
for the second, look at how much each page loads before and after.

## Tapped before it can answer

The page is HTML first, so on a slow line it can be read a second or two before its script is in. A link works anyway. A button tapped in that time pulses (`data-heard`) and is tapped again as soon as somebody's
listening: `src/boot/head.ts` keeps it, `Up` in `src/boot/site.tsx` gives it back. Names typed that early count too (`Names.tsx`).

A release takes the files of the one before it away, and for a moment the new ones aren't at every one of Cloudflare's places. A page whose script (or a file it needs) doesn't arrive loads itself again: at once, after 2.5 seconds, after 5, and
then no more (`belluhAgain` in `src/boot/head.ts`; two flows in `tests/e2e/site/flows.mjs` take the files away). Seen once on the preview, seconds after a release (December 30, 2026): the question stood there and nothing answered.

## A language is read, a place is lived in

`useI18n()` gives both: `lang` and `country` (whose spelling and whose page it is), and `place`, the country the reader's clock is in (`src/i18n/place.ts`). Names, apps, what they text on, the city that's first in
"It's tonight. You forgot.", a first date and the price go by `place`. The page is drawn for its own language's country first, and the reader's own place comes in once it's on screen, so the first drawing always
matches the HTML; whatever `place` changes has to keep its size, or be out of sight. Everything in English outside the US and the Philippines is spelled the British way.

`/word`, `/dare`, `/kiss`, `/day` and `/wedding` have 17 languages more than the rest of the site (`OWN_LOCALES`): their pages are written by `scripts/prerender.mjs` like the others, and everything else in them links to English.

## Words

Each part of the site keeps its words in one table with every language side by side (`src/i18n/ui/*.ts`). The build splits
them into packs, one per language and part of the site (`scripts/words.mjs`), so a visitor downloads one language, not
eleven. **A new table that a public page uses goes in `GROUPS` there**, and `tests/front-door.test.ts` says so if you forget.
The signed-in app's words (`d.app`) never go on a public page: a page that reads them waits for that whole file, and React
now and then draws it again. The build stops on it (`scripts/prerender.mjs`), because one label did exactly that.

Spanish has two sets of words. Spain's ("vuestra historia") are for Spain and the countries around it; everyone else who
reads Spanish, in the United States and the rest of the Americas, gets Mexico's (`wordsId` in `src/i18n/locale.ts`, and the
same rule for what Bella sends in `supabase/functions/_shared/datewords.ts`). Search engines are told the same.

## The invitation

`belluh.com/ja/invite?invite=TOKEN&from=Yuki` (`src/pages/Invite.tsx`, `src/lib/invite.ts`). The sender's language is in the
address, because that's what the chat's preview shows; the page opens in the reader's own. It says who sent it, and the
token survives signing up, including when the confirmation email opens in another browser. A `from` that isn't a name is
never shown. It's one card, taken with a swipe to the right or the button under it.

With `&date=1` it asks them out instead: "Sam asked you out.", the day and what it is (`invite_date` in the database, which
answers anyone who holds the token), and never where. When that can't be looked up, the page is the plain invitation. Their
"I'm in" is kept in the browser and given for them once the two are connected (`src/lib/invite.ts`, `saidYes`).

## The gift

`belluh.com/gift?g=CODE` (`src/pages/Gift.tsx`): what two people see when someone has given them a year. The envelope from the
front page, closed, with their names on it, in the colors of what's being celebrated. It opens in the reader's own
language, and only by hand; what it is comes after. Whoever gave it comes back from Stripe to the same page with `&s=`, in the
language they bought it in, and finds the link to send. `belluh.com/gift` with nothing in it goes to `/give`, the gift section
on a page of its own. How it's paid for and opened is in docs/payments.md.

The app's code is fetched ahead on this page too, so **nothing in it may pick the gift up by itself**: whoever gave it would
open it for themselves. Only "Start our year" and "I have an account" keep the code.

## The first photo

Two faces: both of them in one photo on `/` and `/invite` (`src/components/FirstPhoto.tsx`; a blurred copy of 500 bytes comes inside the
page), and half of each on `/half`. No word goes over them, and on the first screens anyone sees, the button is in reach without
scrolling. `tests/e2e/site/faces.mjs` measures it.

The photo is asked for in the size the screen needs: 928, 1,392 or 1,856 px wide. What was taken is 928; the two larger ones
were made from it on 2026-12-24 (a small enlarging network, Real-ESRGAN's, mixed with the plain enlargement so skin and cloth stay
what they were). The page and `scripts/prerender.mjs` must ask with the same words, or a phone fetches it twice
(`tests/front-door.test.ts`). Every other photo is drawn at most 440 px wide for a picture of 928.

## The notice in Europe

`src/components/ConsentBanner.tsx` asks once someone starts reading. It never covers the first screen, a sign-up form, or anything
somebody was sent (an invitation, a gift, a half, a quiz, a drawing, a wall): their one button is where it would lie, and until 2026-12-25 it did on a quiz, and "no" is the same size as "yes". Nothing that needs a yes is kept before the answer.

## Checks

`npm test` covers the lists (addresses against `vercel.json`, words per page, no app code or other company's server on a
public page). The rest needs the build served by Cloudflare's own runtime and Playwright:

```bash
npm run build:cloudflare && npx wrangler pages dev dist --port 8788
export PLAYWRIGHT=/path/to/playwright/index.mjs
node tests/e2e/site/pages.mjs http://127.0.0.1:8788 390       # and 1280: every page in every language, taken over in place
node tests/e2e/site/flows.mjs http://127.0.0.1:8788           # languages, invites, sign-up, signed-in home, 404s
node tests/e2e/site/faces.mjs http://127.0.0.1:8788 /         # and /half, /invite: no word over a face, button in reach
```

Copy `dist` somewhere else before serving it if you'll rebuild meanwhile.

Share cards (`public/og/`) are drawn by `scripts/og-cards.mjs`; run it after changing the front page's first screen, an
invitation's or a gift's. An invitation's card is a ticket for two, a gift's is its envelope, a half's is one face with the other
side still empty and a vote's asks its question, because in a chat that picture is what was sent. The first two and the
vote say `noindex` and are not in robots.txt, which some chat apps ask before they
draw a preview.
