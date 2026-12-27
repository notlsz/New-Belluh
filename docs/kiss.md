# The kiss: the one thing

Once a day, at a time nobody knows, both phones say **"Now."** The two of them find each other, put one thumb each on the same phone, kiss, and let go when it's over.
It plays a song for as long as they do, and tomorrow it goes on from there (docs/kiss-song.md). Belluh times it, draws it, and says who let go first.

Asked for on 2026-12-26: "Now compare everything together, do they work harmoniously like Instagram does one thing super well, same as BeReal. We want to be the place for couples to go
to for everything."

## Why

Belluh had six things to do a day and no answer to "what is it?". A normal day could ask a couple for the word, the portrait, the five picks and the question; each kept a score of its own in a place
of its own, and date night knew about none of them. Early Instagram was one photo. BeReal was one moment a day. This is ours, and everything else leads to it:

| | what it is for now |
|---|---|
| Don't say it, five picks, draw me | how the two of them end up owing kisses |
| The kiss | pays them back, a second each |
| Date night | where it happens: that evening the moment comes an hour or two into the date |
| The museum | where the pictures hang |
| From afar | a thumb each on two phones, for whoever isn't in one room: it leaves a gap that only the next kiss closes (docs/afar.md) |
| Bella | keeps quiet about it on a day they fought, and remembers everything else |

It works at a distance of zero, it can't be done alone, it takes six seconds, and it's the one thing a couple stops doing first. No other app needs two people to be in the same room. Two who can't be hold on from two phones instead (docs/afar.md), and that is never called a kiss, never counted as one and pays for nothing.

What's known about it, and only this is ever said: in a study of 52 people the ones asked to kiss more for six weeks were less stressed and more satisfied with their relationship
(Floyd et al., 2009, https://scholarcommons.scu.edu/comm/9), and the Gottman Institute suggests six seconds a day (https://www.gottman.com/blog/the-six-second-kiss/).

**Prior art.** Pair, later Couple, had a "ThumbKiss" in 2012 and there's an app called Thumbkiss (2025): two phones far apart, and both buzz when the thumbs meet. Here it's one phone, the same room, a real kiss,
timed and drawn; what two phones do is docs/afar.md. Don't claim nobody has ever put two thumbs on a screen.

## The loop

1. **Reasons.** Somebody says the word; somebody calls "Jinx!" first; somebody buys their portrait for a kiss. Each is one owed.
2. **"Now."** The phone may say so because it's asked for right after a kiss (`Bell.tsx`), not in Settings, where nobody looks: one question, once in three days at most, and a line under the last card until it's on. Or whenever they like: the last card of every day is the kiss, and "Pay up" is on the word's board.
3. **Two thumbs.** One on each half. The first one up ends it. What they're playing meanwhile is their song: docs/kiss-song.md.
4. **What came of it.** The gaps it closed, if they've been apart; the seconds, who let go first, one more true thing (after a "Now.", how long it took them to find each other; else who had to wait, whose thumb wouldn't keep still), and the picture. Every second paid one back, on both sides, the oldest first.
5. **It hangs in the museum,** one a day (of several, the longest), first on the wall: until there's been one today, the frame by the door is the waiting heart. One can be posted as a film with its music, sent as a link that plays, or as a picture; the whole song
   too, and the whole wall as one picture with the seconds under each.

## Midnight on December 31

The one night it isn't random: both phones say "Now." at 23:55, whatever else there was that day (`kiss_due`). A kiss that begins before midnight and ends after it lasted "From 2026 to 2027" (`yearsOf`), on the
screen, on the picture and in the museum; the first one of the new year says that it is. `/kiss` says how from December 29, the front page while the greeting nobody can finish is up (`data-eve`).

## The picture

`src/lib/kiss/print.ts`. Two lobes in the shape of a thumb make a heart; each second is a ring around both; two inks in the colors the two of them wear are printed over each other across the line between them. How much each
thumb moved, second by second, is how much its rings do, and how many notes it plays. Nothing about it is made up, and it's the same on every phone: all of it comes from one line of text (`src/lib/kiss/kiss.ts`):

`k1-4xs-001-7-9a7b-1112121-0101001` is a version, how long, what it was, whose thumb was first and whose let go first, how long the first one waited, where they were, and how still each of them was.

The seed is fixed when the second thumb comes down, so the drawing that grows is the drawing that stays. A longer one is larger, denser, and never off the paper.

## Rules it keeps

1. **It takes both, all the way through.** Either lifts a thumb and it's over. Nobody can be kissed by an app, and nothing counts for one of them alone.
2. **No camera, no microphone, no account.** `/kiss` asks a server for nothing, and nothing is recorded: the music is instruments playing notes. It isn't a fingerprint: a browser can't read one, and it's a drawing of a thumb, not of theirs.
3. **Nothing's lost by not answering.** No streak, no list of who kisses most, nobody else is told. After five evenings without an answer it's once a week.
4. **"Not tonight" is one tap,** and the other one isn't told that it was said.
5. **Never where one of them may be afraid of the other** (`eitherMayBeUnsafe`): nothing goes out, and neither of them is told that it didn't. The day one of them tells Bella about a fight has no moment either (`notToday`).
6. **A lock screen says "Now." and whom to find, never what for:** no kiss, nothing about the two of them. In the 22 markets with discreet mode not even whom (`_shared/lockscreen.ts`).
7. **Awake, together, and only if they've asked to be told things:** 17:30 to 21:30, from 10:30 on weekends, 23:55 on New Year's Eve, when both clocks say the same time. Two who know that they're apart and whose clocks don't agree have their moment between 8:30 and 21:20 in both places, outside working hours if there is such a time, and it says "wherever you are": a thumb each, on two phones (docs/afar.md). An evening has one call.
8. **It never says anything about how somebody kisses.** Seconds, who let go, who waited, who moved. No grade, no word like "passionate".
9. **Not only a kiss.** A hug and holding hands are a tap away for anyone, anywhere.

## At home

The rule for everything new is in docs/growth/global-decisions.md, "Home". What it means here:

- **What's done first** is what's done there (`src/lib/kiss/where.ts`): holding hands in the Gulf, Egypt, Pakistan, Bangladesh, Indonesia, Malaysia and other places where a kiss isn't talked about, a hug in India, Nepal and Sri Lanka, a kiss
  everywhere else. In Arabic, Indonesian, Malay, Bengali and Hindi the text never brings a kiss up by itself; `tests/kiss.test.ts` looks for the word.
- **What a slip costs there** is a coffee or a dessert (`src/lib/word/where.ts`), and a kiss doesn't pay for a coffee: `kiss_owed` leaves those out.
- **Eleven languages in Belluh and seventeen more on the page,** each written for what people there would say: ちゅー is for teenagers, so it's キス; Koreans say 뽀뽀 to somebody they live with; 亲一个; Un bisou is for the cheek, un baiser isn't.
- **Left and right stay left and right** in Arabic and Hebrew: a thumb is where it is.

## Where things are

- `src/lib/kiss/`: `kiss.ts` (what's kept, what's true about it), `hold.ts` (two thumbs, read), `print.ts` (the drawing), `beat.ts` (the heartbeat you feel, or hear on an iPhone, which can't be felt from a page), `post.ts` (the picture and the
  film), the song (docs/kiss-song.md), `keep.ts` (on this phone, until there's a Belluh), `where.ts`. Pure where it can be.
- `src/components/kiss/`: `Stage` (the whole screen, everywhere the same), `Ours` (in Belluh), `useKiss` (Home's), `KissFace` (the card), `Look` (close up, from the museum), `useHung` (one a day for the wall), `Pay` (from a game by link), `Scan` (the other
  one hasn't joined and is sitting next to them), `Bell` (may this phone ring), `usePost`.
- `src/pages/Kiss.tsx` is belluh.com/kiss; `src/components/front/KissIt.tsx` is the part right under the front page's first screen.
- `supabase/migrations/20261229010000_kisses.sql`: `kisses`, `kiss_calls`, `kiss_paid`, and the functions. When it's going to be is in `kiss_calls`, which nobody but the server can read.
- `supabase/functions/_shared/kisscall.ts` calls both phones at once, from `belluh-nudges`, every five minutes. The words are in `kisswords.ts`.
- On Home (docs/deck.md): "Now." jumps the line; the last card is the kiss, and once there's been one it's today's picture.
- Two phones: `src/lib/far/`, `useFar.ts`, and `far` in `Stage` (docs/afar.md).

## Checks

`npm test` (`tests/kiss.test.ts`), `node --test tests/e2e/kiss.e2e.test.mjs` for the server, and with the local stand-in up `tests/e2e/kiss.app.e2e.mjs` (two real fingers on `/kiss`, a day in Belluh, "Now.", paying, the museum, the QR code
for somebody who hasn't joined). After changing the words: `node scripts/og-cards.mjs "" kiss`. After changing the drawing: look at a peck, six seconds, a minute and ten minutes, in yellow and in the darkest color.

## What isn't known yet

Nobody outside these tests has done it. Whether "Now." is a joy or a nuisance in week three is the number to watch (`kiss_calls.told_at` against a kiss that day): below one in four after two weeks, it's told too often or at the wrong
time. On an iPhone it only arrives once Belluh is on the home screen and notifications are on.
