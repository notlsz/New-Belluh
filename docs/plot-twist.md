# Plot Twist: ask your crush out without asking

You send a quiz: ramen or tacos, the arcade or a long walk, Friday or Saturday. Ten seconds later it says "Plot twist. You just
planned a date. With Alex." You watched every tap.

belluh.com/crush makes one, belluh.com/quiz#... is what the other one opens. No account for either. It's a part of the front page
you can play ("Day 0", `src/components/front/DayZero.tsx`), and a card on Home for the couple who already have each other:
"Still have a crush on Tom?"

## Why it works

- **The hard part is over before anyone knows it's hard.** Nobody writes "do you want to go out". Whoever asks picks two evenings;
  whoever is asked picks one before they know what it's for.
- **Both of them are in it at once.** The asker sees each tap as it happens. The other one is told "Alex is holding their breath
  right now", only when it's true (their page asked within the last 15 seconds).
- **A hand does something.** To send it you hold a beating heart down for a second and a half and let go. Let go early and nothing
  is sent.
- **"Maybe" runs away.** Yes and no never do.
- **It ends in something real:** a ticket, a calendar file, a mission each that the other doesn't know about, and after the
  evening one question, "Again?", told only when both say yes. Then it's day 1, and that's Belluh.

## The rules it keeps

1. **It says who it's from, and that they see the answers, before the first question.** The surprise is what it's for, not who's watching.
2. **No is as easy as yes:** same size, same row, one tap, never moves. A no is told kindly, closes the link, and takes what was
   sealed with it. There's no second quiz to the same link, and the Terms say not to ask again after a no.
3. **Nothing can be typed but two first names** (`nameFrom` in `src/lib/invite.ts`). Everything else is picked from our own lists, so it can't
   carry a message, an address or an insult.
4. **We contact nobody.** The asker sends the link themselves, so there's nothing here to spam with.
5. **Sealed.** Names, evenings, questions and answers are encrypted in the browser (AES-GCM); the key is after the # in the link.
   The server knows that something was opened, how many taps, and yes or no.
6. **For adults, both of them.** It says so where one is made.

## How it goes

| Step | Asks (`Maker.tsx`, `Watch.tsx`) | Is asked (`src/pages/Quiz.tsx`, `Quiz.tsx`) |
| --- | --- | --- |
| 0 | Two names. The quiz comes ready; tap anything to change it, or shuffle | |
| | Hold the heart, let go: the share sheet, or the clipboard | |
| 1 | "Sam opened it." | "Alex has three questions for you." |
| 2 to 4 | "Sam picked ramen." | Two halves of the screen, one tap each, a clock that does nothing at zero |
| 5 | "Sam knows." | Adding it up, the twist, the ticket, "So, are you in?" |
| | "Sam is chasing Maybe." | Maybe runs seven times, then it's gone |
| Yes | "Sam said yes." | "It's a date." Or "Yes, but another evening" |
| No | "Not this time." | "That's okay." |
| After | "Again?" | "Again?" |

Several taps between two looks are shown one at a time, so none is missed. The tab's title says it too.

## Where things are

- `src/lib/ask/quiz.ts`: what's asked where (Korea gets pasta or samgyeopsal, then a photo booth or a night walk; Italy gets aperitivo or
  gelato), the evenings, the sealing, the calendar file. Pure (`tests/ask.test.ts`). `api.ts` asks the server, `keep.ts` remembers on this device.
- `src/i18n/ui/twist.ts` (the quiz; on the front page) and `ask.ts` (everything around it). The names of what's eaten and done are in the first.
- `supabase/functions/belluh-ask` and `_shared/asks.ts`; table `asks` and its functions in `20261226020000_asks.sql`. Swept every hour by
  `belluh-nudges`: two weeks unanswered, two days after a no, 45 days after a yes.
- Counted in whole numbers in `half_days`, nobody in them: `asks`, `asks_via_quiz` (by someone who came from a quiz), `asks_opened`,
  `asks_played`, `asks_yes`, `asks_no`, `asks_again`.
- Share cards: `node scripts/og-cards.mjs "" crush` and `quiz`. The quiz's own card shows only the first question: a preview that says what it is
  would spoil it.

## After changing it

`npm test`, `node --test tests/e2e/ask.e2e.test.mjs`, `tests/e2e/ask.app.e2e.mjs` (two browsers that don't know each other: 42 checks), and
the site walks `pages.mjs` and `flows.mjs`.
