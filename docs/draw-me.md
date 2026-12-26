# Draw me: ten seconds a day, and the museum of the two of you

Every day both of them draw the other one, from memory, with one finger, in ten seconds. Neither sees anything until both have drawn. Then the
cloth comes off, and there it hangs: a terrible portrait in a big shiny frame, with a plaque that takes it completely seriously. "Maya, five
minutes late, by Sam. “I'm two minutes away.” Finger on glass, ten seconds. 4 seconds of it went into the hair." If they like it they buy it, for
a kiss or the dishes. After a year they own a museum of the two of them.

It took the journal's place on 2026-12-25. Nobody was going to write an entry a day; everybody will draw somebody they love badly. What they write and photograph still hangs there, between the drawings.

What's ours in it, and what isn't: couples drawing each other was a trend with hundreds of millions of views, Draw Something and BeReal are apps
people loved, and there are games in which two people draw each other live. Ten seconds, from memory, sealed until both have drawn, once a day,
in one museum, paid for in kisses: that's the part we didn't find anywhere.

## Why it works

- **Nobody can be good at it.** Ten seconds and one finger make everyone equally bad, so nobody has to be ashamed, and what's left is what somebody
  thought of first: the hair, the glasses, the way they stand.
- **You have to give one to see one.** That's the whole reason to answer today, and it needs no streak to threaten anybody with.
- **It's about them.** Ten seconds of thinking hard about one face is more attention than most evenings get.
- **It's made to be shown.** A drawing says who drew it and in how long, so whoever sees it wants theirs.
- **It becomes something.** One is a joke, three hundred are a museum, and there's only one in the world.

## Three ways in, none of them with an account

| Address | What it is |
| --- | --- |
| `/draw` | Draw somebody now, or put up a wall to be drawn on. `#new` starts drawing, `#me` starts a wall |
| `/drawn#ID.KEY` | "Sam drew you." It's under a cloth; draw Sam and it comes off |
| `/wall#ID.KEY` | "Draw Maya. Ten seconds, from memory." For a story or a group chat; Maya guesses who drew what |

1. **One sends a drawing.** After the ten seconds: what do they always say, two first names, send. The sender's screen says each thing as it
   happens: they're standing in front of it, they're drawing you right now, act natural.
2. **The other one draws back,** and both see both. Each buys the other one's, or doesn't.
3. **"Start our museum"** is the same button for both of them. Whoever gets in first leaves the way in for the other one behind the same link,
   sealed, so the second one's tap lets them straight in, with the first one, and the two drawings by the door. Nobody types a code
   (`src/lib/draw/museum.ts`, docs/one-tap.md).
4. **Across one table:** "They're right here" hands the phone over instead. Nothing is sent anywhere then.

## Inside: one a day

- On Home it's every third day's round (docs/deck.md), and on the others it's under the last card. What the other one drew is always dealt first: "Today's portrait", "Maya has drawn you", "It's ready", or "Now it's Maya's turn" (`src/components/deck/DrawFace.tsx`).
- **What's drawn** is the same for both and different every day: 40 titles (`prompts` in `src/i18n/ui/draw.ts`), the first of them only their name. Whoever
  draws first decides which it is, in case the two live a day apart.
- **Three days in seven have a catch,** never the first: the ink can't be seen, the pen may touch the paper once, five seconds, a broom, or the paper
  turns (`commissionOf` in `src/lib/draw/day.ts`).
- **The plaque's last line is true.** It's picked from how it was drawn (what took longest, a long pause, where on the paper it is), never made up and
  never by a model (`noteOf` in `src/lib/draw/ink.ts`). It's about the drawing and the hand, never about somebody's looks.
- **The museum** is the tab that used to be Story, and its top part: one wall that's walked along sideways, newest first, a room for each month, a frame for
  every drawing, and the empty frame of a day only one of them came (`Museum.tsx`, `src/lib/draw/walk.ts`). The first frame by the door is today's kiss (docs/kiss.md); today's two drawings hang beside it on the day that's theirs, and on any day one of them has drawn. Everything the page had before is under it:
  the days, the map, the vault, the rest. Nothing was taken away.
- **Each has a room in the color they wear** (docs/colors.md), rose and blue until they've picked, and never two that look the same.
- **What's written from the plus** is shown hanging for two seconds before the page goes; private, it hangs under a cloth only its owner lifts.

## The rules it keeps

1. **Nobody peeks, anywhere.** Behind a link the first drawing isn't handed over until the second is there; in the museum the database doesn't give one
   of them the other's until both have drawn that day, or the day is over all around the world. On a wall only its owner sees everything; whoever drew
   on it sees what she hung; with the link alone there's nothing to see, so nobody can look through what a class drew of somebody.
2. **Sealed** (AES-GCM; the key is after the # in the link). The server carries what it can't read and knows how far along it is.
3. **It asks nobody for anything.** No account, no address, no age, no camera, no contacts. Whoever makes a link sends it themselves.
4. **Whoever is in it can take it down,** and so can whoever drew it. In the museum nothing of it is left then, from either phone. A wall comes down with two taps.
5. **What can be written** is a first name and one short line, and an address, a phone number or a handle in it is dropped (`quoteFrom`). Everything behind
   a link is read as if a stranger had written it.
6. **No streak that hurts.** Days in a row are counted from three on and never threatened. A missed day is an empty frame with a dry line on it.
7. **The phone is told once,** between eight in the morning and ten at night where they are, never to whoever asked for quiet, and never what was drawn
   or said (`supabase/functions/_shared/drawtell.ts`).

## Where things are

- `src/lib/draw/`: `ink.ts` (the drawing as text, its rules, what can be said about it), `paint.ts` (the pen), `work.ts` (a drawing with its plaque, and
  the seals), `day.ts`, `walk.ts`, `who.ts`, `print.ts` (what's posted), `museum.ts` (from a link into the app). Pure where it can be: `tests/draw.test.ts`.
- `src/components/draw/`: `Easel` (the ten seconds), `Plaque`, `Unveil` (the cloth), `Make` (one, from the first line to theirs), `Wall`, `Daily`, `Museum`.
- `src/i18n/ui/draw.ts` has every word in every language, `drawFront.ts` the front page's. Titles, prices and what a plaque says are written for each
  place, not translated: what two people pay each other with isn't the same in Tokyo and in Rome.
- `supabase/functions/belluh-draw` with `_shared/draws.ts`, table `draws` and `draws_works` (`20261227010000_draws.sql`): what goes over a link. Swept
  every hour by `belluh-nudges`: two weeks unanswered, 45 days after an answer, a wall after 30 days.
- Table `drawings` and its functions (`20261227020000_museum.sql`): the museum. `draw_day`, `draw_keep`, `draw_rooms`, `draw_buy`, `draw_drop`, `draw_link`.
- Counted in whole numbers in `half_days`, nobody in them: `draws`, `draws_via` (by somebody who came from one), `draws_opened`, `draws_both`, `draws_sold`,
  `draws_walls`, `draws_hung`. `draws_via` divided by `draws` says whether it spreads: over one, every drawing brings more than one after it.
- Frames are drawn by `scripts/art/frame.py`; the share cards are `node scripts/og-cards.mjs "" draw`, `drawn` and `wall`. A drawing's own card says only
  that there is one.

## Checks

`npm test`, `node --test tests/e2e/draw.e2e.test.mjs` for the server, and with the local stand-in up `tests/e2e/draw.app.e2e.mjs` (a link from one phone to
another, the museum, a day in it) and `tests/e2e/wall.app.e2e.mjs` (a wall, one phone for two, the invitation, the plus). After changing the plaque or
a title, look at it in German and Japanese at 375 by 667: the longest and the one that breaks differently.

Between the drawings hangs what the two of them were caught saying, a black piece a day (docs/dont-say-it.md); the museum counts those as well.
