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
4. **The calendar.** Ten years of big days as a file for their own calendar, two weeks ahead and on the morning itself. It works without Belluh, and the link in it opens the day.

In Belluh (`src/components/day/Ahead.tsx`, a tap on the number) it's the same number and heap, then **the days ahead**: their hundreds, thousands and years, their birthdays and anniversaries, and the days
couples keep where they live (`daysAhead` in `_shared/ideas.ts`), each with dinner, a trip, flowers, a present, something to do, or all of it. A tap puts it to Bella in their words with the date in front;
she looks, shows it, and nothing is booked, ordered or paid before a yes. What's on already is at the top of its day. Their table on day 999,999 is with their other dates (`dinnerOf`), so both phones
have the same one, and it isn't cleared away.

## What's where

| | |
| --- | --- |
| Counting, big days | `src/lib/day/count.ts` |
| What's been outlasted | `src/lib/day/things.ts`, names in `src/i18n/ui/dayThings.ts` (`here` is one string: `id:name`, a `\|` between) and `src/i18n/own/*.ts` |
| Links | `src/lib/day/link.ts`: `#q` a question, `#r` how it came out, `#i` an invitation, `#o` their own day |
| What a phone keeps | `src/lib/day/keep.ts` |
| The server | the database itself: `supabase/migrations/20270101010000_day.sql`, called at `/rest/v1/rpc/day_*` |
| The page | `src/pages/Day.tsx`, `src/components/day/`, styles `.day*` in `src/styles.css` |
| On the front page | `src/components/front/DayIt.tsx`, `HeroPhoto.tsx`, words in `dayFront.ts` (word for word the page's) |
| Pictures to post | `src/lib/day/print.ts`; link previews `scripts/og-cards.mjs`, `day-<words>.jpg` |

The server keeps two things. An answer: both days, sealed, for two months, from the moment the other one has answered (whoever asks sends nothing, so a question nobody answers was never there). A table: who's
coming, their names sealed, what they bring, for a year after the last guest unless the two of them have a Belluh. It can't read a name or a date. `day_sweep` clears up, from `sweepWords`.

## At home

In 28 languages. The number is written the way numbers are there (999.999, 9,99,999), the date the way dates are (October 10, 4763; พ.ศ. 5306), weekdays and "47 days" come from `Intl`, so no language has to
bend a noun. Adding a thing people know in one country: its days in `HERE`, its first and last day in the test, its name in every language spoken there that Belluh has. Two people who are both from there
should smile at it: Cologne would not have thanked us for the cathedral.

## What it's for, in numbers

Counted without anybody's name (`half_days`): `day_answered` (questions that were answered), `day_table` (invitations somebody said yes to), `day_guest`, and `day_via` (tables begun by somebody who came as a guest).
`day_via / day_table` is how much of it grows by itself, and `day_guest / day_table` how many come. In analytics, for whoever allows it: `day_said`, `day_asked`, `day_answered`, `day_back`, `day_posted`, `day_invited`,
`day_coming`, `day_from_guest`, `day_calendar`, `day_ask`.

## After changing any of it

`npm test` (tests/day.test.ts), `tests/e2e/day.e2e.test.mjs`, the walk `day` in `tests/e2e/day.app.e2e.mjs`, and a look at it in six places' languages, one of them read from the right.
