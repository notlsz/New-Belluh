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
- **Losing is a kiss.** Whoever wants one can just say it. And it's paid like one: "Pay up" on the board, one phone, two thumbs, a second for each (docs/kiss.md). In Belluh the kiss of the day pays for them too.
- **Everyone has the same one.** It's something to talk about with people who aren't in the room, like the day's puzzle.

## The day

1. **The curtain.** The screen is black: there's a word you can't say today. Pulled up with a finger, it's there, as large as the screen allows, with one dry line under
   it, and a **bait**: what to ask to get it out of the other one. The two of them get different baits.
2. **Catching.** "Sam said it!" is one tap. A kiss drops on Sam's side of the screen, and there's room for what he said, word for word. His phone goes black: "Caught." He
   says "Fair", or "That doesn't count", and then it doesn't. Owning up is a button too.
3. **Midnight.** The word is free, whoever owes what is on the screen, and it can be posted, blacked out. Then the next curtain.

Whose midnight, and which language's word, is decided by whoever set the table; for a couple in Belluh each of the two has the word of their own day and language.

A kiss lies on the side of whoever owes it until one of them taps it and says it's been paid. Tapping it says what it was for.

## Where it's played

| Address | What it is |
| --- | --- |
| `/word` | Today's word, for anybody. No account, nothing sent. `#new` goes straight to picking who to play with |
| `/dare#ID.KEY` | "Maya bets you can't last until midnight." One person, or a whole table: everybody with the link plays |
| Home | The black bar at the top is the word all day; the first card is the curtain |
| The big screen | A table's word, its scores and a code to scan, for a party: `/dare` on a screen wide enough |
| The museum | A black piece a day, "Spoken word", between the drawings; it opens **Things you two said** |

One phone is enough as well: "We're on one phone" keeps the score there, and nothing leaves it.

## New Year's Eve

**"Happy New ████!"** On December 31 the word nobody can say is in the one thing everybody wants to say. So from December 26 the front page and `/word` show the greeting with its bar on, in the
greeting of wherever the reader is ("Prosit Neu████!", "Selamat ████ Baru!", 新█快乐！, "كل ███ وأنتم بخير"), with a button that posts it: a picture the size of a story, "I can't say it until
midnight" under it. On the night itself, whoever hasn't slipped posts that picture and not a score.

Under it runs a belt of the 51 places Belluh is at home in, in the order midnight gets there (`src/lib/word/greetings.ts`): Auckland is free first, and each bar lifts when it's midnight there,
to the second, with the next one's clock beside it. Pictures are the place's own too: no champagne and no kiss on the greeting in Arabic, Indonesian, Malay, Bengali and Turkish.

On December 31 the word is "year" in every language ("año", "Jahr", 年, 새해). Nobody can say it until midnight, when the whole room shouts it: the last ten seconds are counted down
in numbers as large as the screen, on every phone that's playing and on the big one. A table can be set days
before; whoever opens the link is told when it starts. On February 14 it's "love" (チョコ in Japan, 초콜릿 in Korea): show it instead. The front page brings
up whichever is next by itself (`data-eve`, `src/boot/head.ts`).

## At home

The rule for everything new is in docs/growth/global-decisions.md, "Home". What it means here:

- **48 lists of words** (`src/lib/word/lists/`). The eleven languages Belluh is written in have sixty words each and their days. English, Spanish, French and German have one more for each place that speaks
  them its own way (`en-GB`, `en-IN`, `es-AR`, `fr-CA`, `de-CH`…): about fifteen of their own first, then what's left of the language's that people there would say too (`src/lib/word/on.ts`). `listFor` in
  `where.ts` says whose list somebody gets: by their clock's country and what they read.
- **17 languages only the game speaks** (`OWNS` in `src/i18n/locale.ts`, words in `src/i18n/own/`): Dutch, Turkish, Polish, Indonesian, Malay, Vietnamese, Thai, Arabic, Hebrew, Swedish, Norwegian, Danish,
  Romanian, Hindi, Bengali, and Chinese as it's written in Taiwan and in Hong Kong. `/nl/word` and `/nl/dare` are there; the rest of Belluh opens in English for them, and the page says so by having its own small
  footer and no menu to it. A couple in Belluh who read one of them play in it on Home as well (`InOwn`).
- **What a slip costs** is what people there would bring each other: `where.ts`. The picture travels in the link with the words of whoever set it; whoever opens it in another language reads their own words for
  the same picture (`costAt`).
- **Scripts.** Arabic and Hebrew run from the right, board, picture and all. Letters that hold on to each other aren't taken apart to land one by one, Thai breaks where its words do (`src/lib/phrases.ts`), and
  each script has its own face in the big voice, fetched only by who reads it.
- **What's needed is needed everywhere:** `needed(word, list)` knows the seventeen as well. A word that means "no" in one language and nothing in another (Polish "nie", German "nie") counts by its list.

A link that can't go through a share sheet (a computer, the browser inside Instagram) is copied, and the apps people there text on are beside it for ten seconds: `src/lib/passOn.ts`, `sendWays.ts`.

None of the seventeen, nor the lists for places, has been read by somebody from there yet. That's marked in each market's log (docs/growth/markets), and is worth an hour of anybody's.

## The words

`src/lib/word/lists/`, one file per language, nobody's a translation of another: 大丈夫, 随便, 괜찮아, "ça va", "passt schon", "ahorita", "pois". Each is
the word, a line about it, and two baits. A day has the same word for everyone who reads that language (`wordOf` in `src/lib/word/day.ts`); some days have their own.

The rules for a word (`tests/word.test.ts` holds every one of them to it):

- **Never one somebody needs to be safe:** no, stop, help, don't, yes, it hurts, police, in any language (`NEVER` in `src/lib/word/day.ts`). It can't be banned by hand either, nor inside a phrase ("please stop"; "no worries" may be), and a phone never shows such a ban, whatever the other one sent.
- The line and the baits never say the word themselves. We're playing too.
- Nothing about looks, bodies, sex, faith, politics, money troubles or illness. Nothing that names a man or a woman.
- A bait is something kind to ask or silly to do. Most of them are questions couples stop asking.

## The rules it keeps

1. **Nobody has to pay.** Whoever is caught decides whether it counted, with one tap, and a line struck out is gone from everybody's screen.
2. **Sealed** (AES-GCM; the key is after the # in the link). The server knows that seat 2 said it at 19:42. It doesn't know who that is, or what they said.
3. **It asks nobody for anything.** A first name, and only when there's somebody to play with.
4. **Only what two people play with is for two.** A kiss is never the price at a table of many.
5. **The phone is told, not the lock screen.** "Maya caught you." Never the word, never the line, never at night, never to whoever asked for quiet.
6. **A seat isn't lost with a browser.** A link opens inside one app today and in the browser tomorrow: at a table for two, "I'm Sam" gives Sam's seat back. Never the seat of whoever set it.
7. **The winner may ban one of the other's own words for a day,** in Belluh only, and the other one can veto it.

## Where things are

- `src/lib/word/`: `day.ts` (which word, whose midnight), `lists/` (fetched one language at a time, `list.ts`), `table.ts` (who's in, who said it, who owes what), `say.ts` (blacking out, what's posted as text), `heap.ts` (how kisses
  fall), `print.ts` (the picture), `api.ts` and `keep.ts` (the server, this browser), `ours.ts` (from a link into Belluh). Pure where it can be.
- `src/components/word/`: `Curtain`, `Said` (the word, and `Top`, everything around it), `HeapView`, `Game` (one game from curtain to midnight, whoever keeps its score) with `Board` (two halves, or a
  stripe for everybody), `Slips` (asking what was said, being caught, one kiss), `Over` (midnight), `Lay` (setting a table), `Big` (the big screen) and `usePost`. Three ways to keep the
  score, one shape (`Store`): `useLink` (a table behind a link), `useHere` (one phone), `useOurs` (in Belluh). `Alone` is the word for one person, on the page and in Belluh (`Solo`); `Day` is
  the two of a couple, with the ban; `Lines` is everything they said. Home's card and bar: `src/components/deck/WordFace.tsx`. The front page: `src/components/front/SayIt.tsx`, `Eve.tsx` and `Hello.tsx` (the greeting and the belt).
- `src/pages/Word.tsx`, `src/pages/Dare.tsx`. `src/services/word.ts` for a couple.
- `src/i18n/ui/word.ts` and `wordFront.ts`, and `src/i18n/own/` for the seventeen. What a slip costs is written for each place: a milk tea, the croissants, fetching the rolls.
- Preview cards: `scripts/og-cards.mjs` draws `word-` and `dare-` for all 28 (with the picture of what a slip costs there).
- **The server is the database itself** (`20261228010000_word.sql`, called at `/rest/v1/rpc/word_*`), not a function: calls to a function are counted and the free plan ends at 500,000 a
  month, calls to the database aren't. An unchanged table answers in 30 bytes, and a page nobody's looking at asks nothing. `20261228020000_slips.sql` is the same for a couple in Belluh.
- `supabase/functions/_shared/wordtell.ts` tells a phone, in the words of `wordpush.ts`: caught (once in ten minutes at most), the other one has looked, and at eight in the morning that
  there's a new one, to two who've been playing; `words.ts` sweeps: a table for two after three weeks without a word, a table for many after ten days, one that
  nobody ever sat down at after five. At 110,000 tables at a time no new one is set (about 3 KB each, and the free plan's database ends at 500 MB): raise it in `word_lay` with the plan.
- Counted in whole numbers in `half_days`, nobody in them: `word_laid`, `word_via` (by somebody who came from one), `word_sat`, `word_said`. `word_via` divided by `word_laid` says whether it
  spreads by link; how it spreads by phones held out can't be counted.

## Checks

`npm test` (`tests/word.test.ts`, `tests/place.test.ts`), `node --test tests/e2e/word.e2e.test.mjs` for the server, and with the local stand-in up `tests/e2e/word.app.e2e.mjs` (two phones, a table, midnight, Belluh). After changing
a list, look at its longest word at 375 by 667.
