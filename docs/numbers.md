# Belluh in numbers

belluh.com/numbers is the ten founders' check (docs/growth/ten-founders.md) with what people really do in it, instead of what we think of ourselves. Ten questions, each with a number, what a ten would be and a
score out of ten by a formula. **Nothing on it is anybody's opinion.** On the day it was made it said 0.0.

It's for whoever runs Belluh: in English, linked from nowhere, and opened with a key after the #. The database only has the hash of that key (`numbers_key` in `supabase/migrations/20270102010000_everybody.sql`), so
the key isn't in this repository, which anybody can read. Lost it, or it got out: make 32 letters from `abcdefghjkmnpqrstuvwxyz23456789`, put their SHA-256 in a new migration, and the old one opens nothing any more.

## The ten

`src/lib/numbers.ts` works them out; the counts come from `numbers()` in the database.

| Whose | Asked | A ten is | Said from |
| --- | --- | --- | --- |
| Nikita Bier | Does it spread by itself? | A third of the books, lists and tables were begun by somebody who came in through another one | 30 of them |
| Peter Thiel | Is there one place it owns? | Every seat in one place taken | the first |
| Elon Musk | Is anything in it that nobody opens? | Every part that's left is opened by a quarter of the people past their first week | 30 people |
| Larry Page | Do both of them come back, most days? | Four in ten couples who've been here seven weeks: both, on four of seven days | 20 couples |
| Larry Ellison | Is there more here every year than they could carry in their heads? | A hundred couples with a hundred days or more in Belluh | the first |
| Eric Schmidt | Does anybody pay? | A hundred | the first |
| Adam Neumann | Do they bring the people around them? | A hundred books or lists with four couples or more | the first |
| Masayoshi Son | Does it work in the next country, too? | Ten countries with ten couples or more | the first |
| Sam Altman | Would they miss it? | Four in ten "very much", and a hundred of them | 20 answers |
| Jeff Bezos | Is it so good that they pay after two evenings? | One in twenty couples who've had two evenings | 40 couples |

What nobody can say yet counts as nothing. The targets were written down before there was anything to compare them with; changing one is a line in docs/growth/CHANGELOG.md with the reason.

## Would you miss it?

"If Belluh were gone tomorrow, would you miss it?" is asked once in a life, as a card on Home, two weeks in at the earliest and only of two who are both there (`miss_due`). It isn't answered by a
swipe, which a thumb does out of habit: three answers that look the same, and then why, if they want to say, and they're told who reads it before they write. Never by a push, never twice, never beside a price. A "why" that says somebody is in danger gets the line to call first (`src/lib/urgent.ts`).

Whoever wrote why can be written back to, by hand, from the page (`talks`, `talk_back`; migration 20270103030000). They find it on Home, their phone says so once at nine in the morning, and they can answer once to each answer.
The page never says who it is, and there's no button that writes to everybody: this is for talking to people while there are few enough to talk to. Nothing answers for you.

## Taking money

The Stripe key is pasted there, and Belluh can take money a minute later (docs/payments.md, "Switch it on"). It says whose account the money goes to, how many couples pay, and when Stripe last told us something.

## Places

The page opens a place, closes it again, and prints its poster in any of the 28 languages (docs/day.md, "A place"). Every seat costs what planning for two costs and never brings in anything: open one place, fill it, and
look at the other nine numbers before the next.

## What it doesn't say

Nobody's name, address or anything they keep in Belluh. What's opened is only counted of people who allow it (services/analytics.ts), so it's low, and it's low everywhere the same. The two people somebody
makes up to try Belluh out (docs/try.md) aren't counted among the couples.
