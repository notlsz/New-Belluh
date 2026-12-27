# Home is one deck a day

A dating app is about day 1. Belluh is for the days after, and it's worked by the gesture the two of them already know:
one card at a time, to the right for yes. The difference is that this deck ends, and its last card isn't a card: it's the kiss
(docs/kiss.md), which stays on Home for the rest of the day and shows today's picture once there's been one. For two who live in two places it's
the same card with a gap in it: a thumb each, on two phones (docs/afar.md).

## The day's deck

`src/pages/Today.tsx` draws it; what's in it and in which order is decided in `src/lib/deck.ts` (pure, `tests/deck.test.ts`).

- **Six cards a day, and then it's over** (`DECK_MAX`, counted with the ones already swiped), three of them the other one's lines. What somebody is waiting on is always among them, and comes even after the sixth (`COMES`): "Now.", the word, an
  evening to say yes to, their drawing under its cloth, both answers, a reminder of Bella's.
- **One round a day.** The portrait, the five picks and the question take turns (`roundOf`), the same one for both. The other two are under the last card for whoever wants them. Until 2026-12-26 a day could ask for all three. What asks something of them comes first (how last night was,
  the evening to say yes to, a plan to pick a time for), what only looks back comes last.
- **The cards:** "Now.", when both phones have said so and they haven't yet, before everything (docs/kiss.md); the other one's thumb, waiting on another phone, for ten minutes (docs/afar.md); what Bella has dealt for the two of them to settle, until it's swiped (docs/belluh-agent.md, "Settling it"); the word nobody can say today, always first until it's been seen, black, with what yesterday came to on it (docs/dont-say-it.md); what Bella said to something they just wrote; a round day (100, 200, 300, 500, every 1,000); today's portrait, and that
  the other one has drawn you or both are ready (docs/draw-me.md; the deck waits for both before it's dealt, so it never slides under a card); how the date
  was; news of a half they sent, or of the friends' vote on it; tonight; the next evening; Duo, when the free ones are had; the season ticket, once they've both loved an evening; a plan; a line of yours they loved; their lines; both
  answers to today's question, or the question; keeping it for good, for someone who came in with one tap (docs/one-tap.md); the two of them as one face, once a month at most (docs/other-half.md);
  day 1, until it's known; five quick picks a day, and how they came out (docs/jinx.md); a color (theirs, yours to pick, or the month's: docs/colors.md); asking
  the one they have out again, when no evening is planned (docs/plot-twist.md); Bella's word; the week's one thing; bringing the
  story you already have; a day come round again.
- **A swipe right is the yes on the button under it**, left is the quiet one. Arrow keys and the buttons do the same.
- **The top card never changes under a thumb.** One that arrives while they're on another goes beneath it. (Only "Now." and a thumb that's waiting jump
  the line, and the next evening just after paying for Duo.)
- **Remembered on the device:** a line read is gone for good; what was left for later comes back the next day.
- **The memory is the same for both of them all day,** so they can talk about it. Nothing private is ever on a card, and an
  answer to today's question stays shut until both have answered.
- **Day 1** is the day they met or matched, said once by either and counted for both, with day 1 as the day itself, the way
  couples count it in Seoul and Tokyo. It's the headline of Home, and Our story counts the same days.

## The ticket

Two yeses print one: *Admit two*. The moment itself (`src/components/deck/ItsOn.tsx`) is shown once to each of them. One
yes is half a ticket. Past ones stay in **Your tickets**, and any of them can be sent as a picture
(`src/lib/ticketImage.ts`). Before a partner has joined, the same card is how you ask them out
(`src/components/InviteFirst.tsx`), and they answer it with the same swipe (`src/pages/Invite.tsx`). When friends have voted
one of them the better half, the card says who owes this one.

**The season ticket** is a year of Duo, said as what it is: 52 evenings neither of them has to plan, and what each comes to.
It hangs on the wall of tickets from the first date on, and is dealt as a card once they've both loved one, every two weeks at
most. Never where payments are off, where Duo isn't sold yet, in the iPhone and Android apps, or to someone who has it.

## How it looks

- **One solid color per screen,** the color of the card on top (`TONES` in `src/lib/deck.ts`), or the one they wear, on all of them (docs/colors.md). No gradients behind text, no
  borders around cards, no lines between things.
- **The big voice** is Belluh Display (`.font-display`; every h1 to h3 set in the serif uses it): Merriweather drawn for
  large sizes, a little narrow. The font is under the SIL Open Font License, whose reserved name is why it isn't called
  Merriweather (`public/fonts/OFL-belluh-display.txt`). Japanese, Chinese and Korean use each system's own serif, bold.
- **A headline is as large as its longest line or word allows,** in every language: `src/lib/ems.ts` knows the font's real
  widths, `.hero-title`, `.front-title` and `Fit.tsx` use them. Don't set a fixed size on a line that gets translated.
- A short entry is set in the big voice, a long one to be read. Yours is on sky, theirs on rose, private on grey, and the
  page you write on turns grey when only you will see it.
- Pictures are the 3D emoji at 512 px (`public/emoji/big`, drawn from their vectors by `scripts/art/emoji.mjs`), for `Big` in `src/lib/emoji3d.tsx`.

## The word at the top

Once today's word has been seen, or put off, it's a black pill at the top of Home until midnight (`WordBar` in `src/components/deck/WordFace.tsx`): in the first row on a phone, under the headline
on a wide screen. A tap opens the game. Being caught opens it by itself.

## The museum

The tab that was Story until 2026-12-25 is **Museum**. Its top is one wall with every drawing the two have made of each other, and between them what
they wrote and photographed; everything the page had before (the days, the map, the vault, how you met) lies under it on a white sheet.
`src/pages/Timeline.tsx`, `src/components/draw/Museum.tsx`, docs/draw-me.md.

## The other rooms

Every screen is one color too, and the color says where you are:

- **Bella, just you:** her blue. **After a fight** ("We had a fight", a card on a first visit and a button after) the room
  turns lilac and asks what happened. **The three of you:** rose, with a color a voice: theirs on white, Bella's on blue,
  yours in ink. What she brings (an order, places, a booking, a note to send) lies on white cards; a plan is always
  butter, the week's one thing always mint.
- **Your page** stands on the color you wear, pink until then. The count at the top is the same Day 412 as
  Home's; the first tile says what's coming next. Duo is the season ticket: with a stub to press, or already torn.
- **What opens over a page** is `src/components/deck/Sheet.tsx`, in one color, with one Escape closing only what's on top
  (`data-over` on whatever opens above it). Settings, Bella's sheet and your page are made of `SettingCard`: a picture, a
  name in the big voice, a line or two, and at most one main thing to press.
- **Two typefaces in the app.** `.font-serif` is the big voice inside `[data-app]`, and Inter at reading sizes
  (`src/styles.css`). Nothing people read is under 13 px or lighter than slate-600, the
  tab bar's names and what an empty box asks aside.

## Checks

`npm test`, then with the local stand-in up (tests/e2e/README.md) `deck.app.e2e.mjs`, `kiss.app.e2e.mjs`, `dates.app.e2e.mjs` and
`onboarding.e2e.mjs`; for the other rooms `rooms.app.e2e.mjs`. After changing a card, look at it at 375 by 667 too: its picture gives way before its words do.
