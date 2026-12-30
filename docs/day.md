# Day one to day 999,999

"What day are you two on?" is the one question about a couple that anybody can answer, in a second, and that nobody knows the answer to. It's Belluh's front door
(belluh.com/day, the first button and the first part of the front page), the number at the top of Home, and where everything a couple does has its date.

Dating apps are for day 0. This is for the days after it, and there's an end to them: day 999,999, which is a day of the week like any other, 2,737 years from now.

## The rules

- **Day 1 is the day itself**, the way couples count in Seoul and Tokyo (`dayNumber`, `src/lib/deck.ts`). Day 100 is 99 days later.
- **The answer comes first.** No account, no name, no email before the number. The page asks one thing, and what it was that day only once there's a date.
- **Nothing leaves the phone until somebody sends it.** A date in a link is behind its #, which no server is sent, and the other one's is sealed until they've said theirs.
- **Nobody is he or she**, nobody is told off for the other day, and what it costs is a kiss (docs/kiss.md: this is a reason to owe one, once). Where a kiss isn't talked about it's a hand, and nobody's
  asked about a first kiss (`actAt`).
- **A thing they've outlasted is true.** Every one has its first and last day in `tests/day.test.ts`, which counts them again. Where only the month is known it's the longest it can have been, so nobody
  is told they've outlasted something they haven't. No people, no marriages, no wars, nobody's death. What's only known somewhere is only told there, and only in a language that has a name for it.
- **It goes off.** No streak: a day passes by itself, whether anybody opens Belluh or not. Nothing here can be lost.

## What happens

1. **The number.** It runs up from day 1, and what they've outlasted falls into a heap as it's passed: a carton of milk, a year on Venus, the building of the Empire State Building. The next one is there
   faintly, with how many days it is. That's what brings somebody back tomorrow. A tap on a thing says what it was.
2. **Does Dan say the same day?** She sends a link. He says his before he sees hers. Then both turn over: "47 days apart. For 47 days, Maya was in a relationship. Dan hadn't heard." A second of kissing for
   each day, a minute at most (it opens /kiss), and then which day they count from.
3. **Day 999,999.** The date, an invitation the size of a story, and a link for everybody: are you coming, and what are you bringing? What they bring falls into a heap. Then they're asked what day they're
   on themselves, which is how it travels.
4. **Who's been together the longest?** One list for a group chat or a family. Whoever opens it sees who's on it and not for how long, until they've put themselves there or somebody they know: a friend, their
   parents. Then the numbers run up, the longest first, and go on by themselves every night. A grandfather who has died has a last day; it's asked for as a date, and nothing on the list says why.
5. **What else?** Everything that's for one phone, a line each: a letter, the lock screen, the calendar, day 999,999.
6. **The calendar.** Ten years of big days as a file for their own calendar, two weeks ahead and on the morning itself. It works without Belluh, and the link in it opens the day.

### The lock screen

The number on a phone's own lock screen, one more every morning, without an app: an automation of the phone asks `belluh-wall` for a picture at six and hangs it up. On an iPhone with iOS 27 one sentence pasted into Shortcuts makes
it (only offered in the languages Apple's "Describe a Shortcut" speaks, `SAID` in `Lock.tsx`); on an older one it's four steps; anybody can save today's. **It has only been tried against our own picture and
Apple's description of it, not on a real iPhone**: that's the first thing to do with one in the hand.

The address holds the day, the clock, the language, the color and the size of the screen, and nobody's name. Nothing is looked up and nothing is kept. The picture is put together from parts drawn beforehand
(`node scripts/art/wall.mjs` makes `_shared/wallart.ts`; run it again when the lettering changes), so it takes about 40 ms and works in 26 ways of writing a number. On a big day it's turned round, light on dark.

### A letter for a later day

Written now, sealed on the phone, and held back by the server until its day, where whoever opens it is. Whoever it's for gets the envelope at once and can do nothing but look at it: that's the point of it. Nobody can open it
sooner, and with a link not even we could, because the key is behind the #. It's for one of their own big days, eleven years ahead at most: further than that nobody can promise that we'll be there.

Between two who are both in Belluh it's found on both phones, and there the key is kept with it (`couple_letters`), so what's said about it there is different: "Not you, not Maya", and not "not us". It's the first card on Home on
its day, whoever wrote it can take it back, it's gone when they part, and at nine in the morning their phone says once that there's one (`_shared/lettertell.ts`), and nothing if one of them may be afraid of the other.
Before anything is sealed the phone itself looks for words that shouldn't wait for a later day (`src/lib/urgent.ts`) and says whom to call. A second tap seals it anyway.

### A place

One campus, one town, one office: its first hundred couples have Duo until day 999,999 for nothing. A place is opened on belluh.com/numbers, which makes its poster, in any of the 28 languages. Whoever scans it says their day like
anybody else, and then sees how many of the hundred are left and, if they ask, whether anybody there has been together longer. Only the day is sent for that, never a name. Once both of them are in, they have their
number (`place_sit`): one to a couple, and kept as a subscription of the kind "until day 999,999" at nothing, so it counts the day payments are switched on.

In Belluh (`src/components/day/Ahead.tsx`, a tap on the number) it's the same number and heap, then **the days ahead**: their hundreds, thousands and years, their birthdays and anniversaries, and the days
couples keep where they live (`daysAhead` in `_shared/ideas.ts`), each with dinner, a trip, flowers, a present, something to do, or all of it. A tap puts it to Bella in their words with the date in front;
she looks, shows it, and nothing is booked, ordered or paid before a yes. What's on already is at the top of its day. Their table on day 999,999 is with their other dates (`dinnerOf`), so both phones
have the same one, and it isn't cleared away.

## What's where

| | |
| --- | --- |
| Counting, big days | `src/lib/day/count.ts` |
| What's been outlasted | `src/lib/day/things.ts`, names in `src/i18n/ui/dayThings.ts` (`here` is one string: `id:name`, a `\|` between) and `src/i18n/own/*.ts` |
| Links | `src/lib/day/link.ts`: `#q` a question, `#r` how it came out, `#i` an invitation, `#o` their own day, `#e` a list, `#l` a letter |
| The list, the letter | `src/lib/day/all.ts`, `letter.ts`; `List.tsx`, `Letter.tsx`; in Belluh `src/services/together.ts`, `useOurDays.ts` |
| The lock screen | `Lock.tsx`, `supabase/functions/belluh-wall`, `_shared/wall.ts`, `_shared/wallart.ts` |
| A place | `Here.tsx`, `Poster.tsx`, `/day?at=<code>`, with `&poster` for the paper |
| What a phone keeps | `src/lib/day/keep.ts` |
| The server | the database itself: `supabase/migrations/20270101010000_day.sql` and `20270102010000_everybody.sql`, called at `/rest/v1/rpc/day_*`, `place_*` |
| The page | `src/pages/Day.tsx`, `src/components/day/`, styles `.day*` in `src/styles.css` |
| On the front page | `src/components/front/DayIt.tsx`, `HeroPhoto.tsx`, words in `dayFront.ts` (word for word the page's) |
| Pictures to post | `src/lib/day/print.ts`; link previews `scripts/og-cards.mjs`, `day-<words>.jpg` |

The server keeps two things. An answer: both days, sealed, for two months, from the moment the other one has answered (whoever asks sends nothing, so a question nobody answers was never there). A table: who's
coming, their names sealed, what they bring, for a year after the last guest unless the two of them have a Belluh. It can't read a name or a date. A list, sealed the same way, for three years after the last change; a letter until three years after its day; who's said their day at a
place, as a date and nothing else, for 400 days. `day_sweep` clears up, from `sweepWords`.

## At home

In 28 languages. The number is written the way numbers are there (999.999, 9,99,999), the date the way dates are (October 10, 4763; พ.ศ. 5306), weekdays and "47 days" come from `Intl`, so no language has to
bend a noun. Adding a thing people know in one country: its days in `HERE`, its first and last day in the test, its name in every language spoken there that Belluh has. Two people who are both from there
should smile at it: Cologne would not have thanked us for the cathedral.

## What it's for, in numbers

Counted without anybody's name (`half_days`): `day_answered` (questions that were answered), `day_table` (invitations somebody said yes to), `day_guest`, and `day_via` (tables begun by somebody who came as a guest).
`list`, `list_two`, `list_via` (begun by somebody who came in through one) and `list_four` (four couples on it) say the same of the lists; `letter`, `letter_open`, `seat`.
`(day_via + list_via) / (day_table + list)` is how much of it grows by itself, and it's the first line of belluh.com/numbers (docs/numbers.md). In analytics, for whoever allows it: `day_said`, `day_asked`, `day_answered`, `day_back`, `day_posted`, `day_invited`,
`day_coming`, `day_from_guest`, `day_calendar`, `day_ask`.

## After changing any of it

`npm test` (tests/day.test.ts, everybody.test.ts, wall.test.ts), `tests/e2e/day.e2e.test.mjs` and `everybody.e2e.test.mjs`, the walks `day` and `everybody` in `tests/e2e/*.app.e2e.mjs`, and a look at it in six places' languages, one of them read from the right.
