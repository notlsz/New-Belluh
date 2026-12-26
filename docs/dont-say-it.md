# Don't say it: one word a day, and everything you two said

Every day there's one word nobody can say. Today it's "fine". Say it in front of the one you play with, out loud or in a text, and you owe them a
kiss. It's over at midnight. Then there's another one.

It's the game of the house since 2026-12-26, and it's what the journal is made of now: nobody writes an entry, they catch each other, and every
slip is kept word for word. A year later that isn't a list of what they did. It's how the two of them talk.

What's ours in it, and what isn't: a word nobody may say is an old party game, "Don't say baby" at American showers, NGワード in Japan, 금지어 in
Korea, "ni oui ni non" in France. One word a day, the same for everyone who speaks the language, played all day in real life by two people who owe
each other for it, and kept: that's the part we didn't find anywhere (searched 2026-12-25).

## Why it works

- **You're playing the second you've read it.** There's nothing to install, sign or understand. The page says so: you've seen it, you're in.
- **It can't be told, only shown.** Whoever is asked "what word?" has to hold out their phone, and whoever looks is playing too. Everything that's posted
  has the word blacked out, because saying it would cost something. Nobody has to be asked to spread it.
- **It happens in the room.** The phone comes out for two seconds, when somebody slips. The rest is two people listening to each other all day.
- **The words are the ones love hides behind.** "Fine", "nothing", "whatever", "busy", "on my way". On a day without "fine" they have to say how they are.
- **Losing is a kiss.** Whoever wants one can just say it.
- **Everyone has the same one.** It's something to talk about with people who aren't in the room, like the day's puzzle.

## The day

1. **The curtain.** The screen is black: there's a word you can't say today. Pulled up with a finger, it's there, as large as the screen allows, with one dry line under
   it, and a **bait**: what to ask to get it out of the other one. The two of them get different baits.
2. **Catching.** "Sam said it!" is one tap. A kiss drops on Sam's side of the screen, and there's room for what he said, word for word. His phone goes black: "Caught." He
   says "Fair", or "That doesn't count", and then it doesn't. Owning up is a button too.
3. **Midnight.** The word is free, whoever owes what is on the screen, and it can be posted, blacked out. Then the next curtain.

Whose midnight, and which language's word, is decided by whoever set the table; for a couple in Belluh each of the two has the word of their own day and language.

## Where it's played

| Address | What it is |
| --- | --- |
| `/word` | Today's word, for anybody. No account, nothing sent. `#new` goes straight to picking who to play with |
| `/dare#ID.KEY` | "Maya bets you can't last until midnight." One person, or a whole table: everybody with the link plays |
| Home | The black bar at the top is the word all day; the first card is the curtain |
| The big screen | A table's word, its scores and a code to scan, for a party: `/dare` on a screen wide enough |

One phone is enough as well: "We're on one phone" keeps the score there, and nothing leaves it.

## New Year's Eve

On December 31 the word is "year" in every language ("año", "Jahr", 年, 새해). Nobody can say it until midnight, when the whole room shouts it. A table can be set days
before; whoever opens the link is told when it starts. On February 14 it's "love" (チョコ in Japan, 초콜릿 in Korea): show it instead. The front page brings
up whichever is next by itself (`data-eve`, `src/boot/head.ts`).

## The words

`src/lib/word/lists/`, one file per language, nobody's a translation of another: 大丈夫, 随便, 괜찮아, "ça va", "passt schon", "ahorita", "pois". Each is
the word, a line about it, and two baits. A day has the same word for everyone who reads that language (`wordOf` in `src/lib/word/day.ts`); some days have their own.

The rules for a word (`tests/word.test.ts` holds every one of them to it):

- **Never one somebody needs to be safe:** no, stop, help, don't, yes, it hurts, police, in any language (`NEVER` in `src/lib/word/day.ts`). It can't be banned by hand either.
- The line and the baits never say the word themselves. We're playing too.
- Nothing about looks, bodies, sex, faith, politics, money troubles or illness. Nothing that names a man or a woman.
- A bait is something kind to ask or silly to do. Most of them are questions couples stop asking.

## The rules it keeps

1. **Nobody has to pay.** Whoever is caught decides whether it counted, with one tap, and a line struck out is gone from everybody's screen.
2. **Sealed** (AES-GCM; the key is after the # in the link). The server knows that seat 2 said it at 19:42. It doesn't know who that is, or what they said.
3. **It asks nobody for anything.** A first name, and only when there's somebody to play with.
4. **Only what two people play with is for two.** A kiss is never the price at a table of many.
5. **The phone is told, not the lock screen.** "Maya caught you." Never the word, never the line, never at night, never to whoever asked for quiet.
6. **The winner may ban one of the other's own words for a day,** in Belluh only, and the other one can veto it.

## Where things are

- `src/lib/word/`: `day.ts` (which word, whose midnight), `lists/`, `table.ts` (who's in, who said it, who owes what), `say.ts` (blacking out, what's posted as text), `heap.ts` (how kisses
  fall), `print.ts` (the picture), `api.ts` and `keep.ts` (the server, this browser), `ours.ts` (from a link into Belluh). Pure where it can be.
- `src/components/word/`: `Curtain`, `Said` (the word), `Heap`, `Board` (two), `Stripes` (many), `Caught`, `Over` (midnight), `Lay` (setting a table), `Big` (the big screen), `Day` and
  `Bar` (in Belluh), `Lines` (everything you two said).
- `src/i18n/ui/word.ts` and `wordFront.ts`. What a slip costs is written for each place: a milk tea, the croissants, fetching the rolls.
- **The server is the database itself** (`20261228010000_word.sql`, called at `/rest/v1/rpc/word_*`), not a function: calls to a function are counted and the free plan ends at 500,000 a
  month, calls to the database aren't. An unchanged table answers in about 60 bytes. `20261228020000_slips.sql` is the same for a couple in Belluh.
- `supabase/functions/_shared/wordtell.ts` tells a phone; `words.ts` sweeps: a table for two after three weeks without a word, a table for many after ten days.
- Counted in whole numbers in `half_days`, nobody in them: `word_laid`, `word_via` (by somebody who came from one), `word_sat`, `word_said`. `word_via` divided by `word_laid` says whether it
  spreads by link; how it spreads by phones held out can't be counted.

## Checks

`npm test`, `node --test tests/e2e/word.e2e.test.mjs` for the server, and with the local stand-in up `tests/e2e/word.app.e2e.mjs` (two phones, a table, midnight, Belluh). After changing
a list, look at its longest word at 375 by 667.
