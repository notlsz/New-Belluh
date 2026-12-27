# From afar

A thumb each, on two phones. For as long as they both hold on it plays their song, and the first one to let go ends it on both. What it leaves is one picture in two halves with a white
gap between them, as wide as the days since the two of them last kissed on one phone. The next real one closes it.

Asked for on 2026-12-26: "And also our core product 100,000x better."

## Why

Belluh does one thing, a kiss on one phone (docs/kiss.md), and it needs both of them in one room. On a work trip, in two dorms, in two countries, the one thing Belluh does couldn't be
done, and those are the couples who need something like it the most.

Of the three things a daily thing may be (a reason to owe a kiss, the place where it happens, the wall it hangs on) this is **a reason to owe one**: it leaves something open that only the two
of them in one room can close. It's never the kiss itself. So:

- It pays for nothing (`kiss_owed` stays as it is), it isn't in the count, and it's never their longest.
- A real one hangs before a far one of the same day (`realFirst`, `src/lib/kiss/wall.ts`).
- A real one closes a gap per second, the oldest first. The museum shows the two halves going together while they look, once on each phone.
- Their song goes on in it, and that's the point: what they played apart is part of it for good.

## The gap

`apartOf(days)` in `src/lib/kiss/print.ts`: 6% of the paper on day 0, 14% after a week, 24% after a month, and never more than 26%, so there's always a heart to see. The days are true ones, counted on the calendar of
whoever asks, from the last kiss on one phone (`kiss_days`); two who never had one get the narrowest gap and no number. On belluh.com/kiss nobody knows how long it's been, so the gap is the narrowest and the line under it says why it's there.

It's white because everything else in Belluh has a color. It is the only white between two colors in the product.

## Rules it keeps

1. **It's never called a kiss.** It's holding on: "Don't let go." The act that's kept is `hands`, everywhere, so nothing has to be adapted where a kiss isn't talked about. Only what closes it is said by name, by what is done first there
   (`shuts`: the next kiss, hug, or time they hold hands).
2. **Nobody is asked where they are,** and nothing says how far it is. How many days is something they know anyway.
3. **The other one's phone says so once in ten minutes at most** (`callFar`, `_shared/kisscall.ts`), never between 23:00 and 7:00 there. Whoever waits is told that it's night there and what time it is, so they don't wait for nothing, but only if both know that they're apart (`known_apart`: two places to go out, or they've held on from afar before). A phone's clock may be the one thing that gives away a trip, a surprise or a way out, so Belluh never says anything by it first.
4. **Never where one of them may be afraid of the other** (`eitherMayBeUnsafe`): that phone stays quiet, and whoever waits isn't told why, or what time it is there.
5. **What the two phones say to each other is kept nowhere:** down, up, how much a thumb moved in each second, and at the end the one line. The line and the number of days are kept, as of any other.
6. **The room is a long random name.** On the web page it's behind the `#`, which no server is sent. In Belluh only the two of them can ask for it (`far_open`), and it changes after twelve hours. A third one who has the link is told that there are two already.
7. **What comes in is from a stranger until proven otherwise:** every word is checked and held to a range (`src/lib/far/room.ts`), and a time that's off is held to two and a half seconds.
8. **The first thumb up ends it on both,** a lost line too, after four seconds without a word. Nobody can be left holding a phone that's no longer there without being told.

## How it works

- `src/lib/far/room.ts`: who's there, whose thumb is down, and since when. The two clocks are compared over a few pings, so both phones start the song at the same moment. Pure, tested with two of them talking to each other (`tests/afar.test.ts`).
- `src/lib/far/wire.ts`: Supabase Realtime, a broadcast channel, spoken in about thirty lines, because belluh.com/kiss doesn't load a client (docs/front-door.md). It was tried once on the live project on 2026-12-27: joined in about 360 ms, a word there in about 40.
- `src/lib/far/link.ts`: `/kiss#far=<20 letters>&n=<name>&c=<color>`. `src/lib/far/stand.ts`: the one who's made up, for `/try` (docs/try.md).
- `src/components/kiss/useFar.ts` keeps the room open while it's on the screen; `Stage` takes `far` and does everything else as always: the other thumb is one more pointer to it. Whoever asked has the left half and the last word on what it was (`done`), so both phones keep the same line under
  the same name, and it's there once however one of them loses its connection.
- Database (`supabase/migrations/20261231020000_afar.sql`): `kisses.far` (the days) and `closed_at`, `fars` (the room of the two), `far_open`, `far_shut`, `kiss_keep(…, p_far)`, and in `kiss_day` what Home needs: is a thumb waiting, how many days, how many gaps.
- Home: "Ana's thumb is there" jumps the line for ten minutes (`kiss:far:`), and the last card of the day says how many gaps there are to close. The museum writes "From afar" under it.
- **Who begins with two phones:** two whose places to go out are more than 60 kilometres apart (`two_places`, from what both can see anyway), and two who held on from afar the last time, until they kiss on one phone again. Then the last card of the day is this one, "Hold on", and "Same room after all" is one tap from it. **Never by their clocks.**
- **"Now." for two who are apart:** once a day too, and it says "wherever you are" (`kiss_due`, `farCall`). With two places and one clock it's an evening like anybody's; when the clocks don't agree it's when both are awake (8:30 to 21:20 in both places), outside working hours if there is such a time. Only for two who know it (`known_apart`). Before December 27 they had no moment at all.

## At home

The words are in `src/i18n/ui/far.ts` (eleven languages) and under `far` in all seventeen of `src/i18n/own/`. Nobody is he or she. Left stays left in Arabic and Hebrew, as in docs/kiss.md.

## Not the first

Pair, later Couple, had a ThumbKiss in 2012, and there's an app called Thumbkiss: two phones far apart that buzz when the thumbs meet. Ours plays the song the two of them have been playing with every kiss, leaves a picture with the days in it, and
is unfinished until they see each other. Don't say that nobody has put two thumbs on two phones before.

## What it costs

A hold of ten seconds is about forty messages through Realtime. On Supabase's free plan the number of phones connected at once is what runs out first; look at the project's Realtime page before anybody with a following posts it.

## Checks

`npm test` (`tests/afar.test.ts`, `tests/kiss.test.ts`), `tests/e2e/far.e2e.test.mjs` for the server (part of `npm run test:e2e`, which needs `tests/e2e/realtime.mjs`, a stand-in the gateway starts by itself), and the walk
`tests/e2e/far.app.e2e.mjs`: two phones by link with nobody signed in, two in Belluh, the gap, the real one that closes it, and the museum.

## What isn't known yet

Whether two people who are apart do it more than once (`far_opened` against `far_met`, and `kisses.far` a second day), and whether the gap is a reason to see each other or just sad. If the second, say less about the days, and never more.
