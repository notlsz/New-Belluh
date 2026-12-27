# Try all of it: belluh.com/try

Belluh is for two, so nobody could see most of it alone: the museum, what the other one drew, who said the word, Us. Asked for on 2026-12-26: "Now let me try the entire app."

One tap on `/try` opens the whole app with two people we made up already living in it, a month behind them, and whoever is holding the phone is both: "Be Dan" at the bottom of the
screen, and it's Dan's phone. No account, nothing to fill in, no second phone.

Since 2026-12-27 the front page leads here too: one line under its two buttons, "Or try the whole app first" (`hero-try` in `src/components/front/HeroPhoto.tsx`), which the founder asked for.

## How it works

- `src/lib/try.ts` makes two guests like anybody's (docs/one-tap.md) and connects them with an ordinary invitation. Their month (12 kisses, 8 portraits, 7 slips, 7 lines, two days worth remembering) goes in through the
  same functions a new couple uses to bring along what they did before they had a Belluh. Nothing on the server knows about it except that the two are marked `trying` on the account, so they can be swept up.
- **Two phones on one phone.** Each of the two has everything this browser keeps for whoever's on it; switching puts one away, takes the other out and starts the page again. What was here before, somebody's own login included, is put
  aside untouched and comes back when they leave.
- **"Now." when they like.** The moment nobody knows is the best thing in here, and whoever's trying it would have to wait for the evening. The bell at the bottom makes both phones say it right away (`try_now`, which does so for two who are
  marked `trying` and for nobody else).
- **From afar, with somebody made up.** Holding on from two phones takes a second one (docs/afar.md). Here `src/lib/far/stand.ts` plays it: it comes, waits for your thumb, holds on and lets go after seven to sixteen seconds.
- **Leaving deletes both** (`delete-account`, the same as anybody's). Two nobody left are deleted by the server a day later (`sweep_guests`).
- The two have the names of the reader's place (`NAMES` in `src/i18n/place.ts`), what they do with two thumbs is what's done there, and what they wrote says nothing about a season, a city, or who is he or she.
- They're made up, and the page says so. Never use what's in it as a testimonial or count it as somebody using Belluh.

## Where things are

`src/pages/Try.tsx` (the page), `src/components/TryBar.tsx` (whose phone this is), `src/i18n/ui/try.ts` (the words, and what the two of them wrote), `src/lib/draw/month.ts` (their portraits, from `scripts/art/month.mjs`). It's opened by the app's own
entry (`src/boot/app.tsx`) and isn't for search engines.

## Checks

`tests/e2e/try.app.e2e.mjs`: in, both sides, the museum, their song, "Now.", a kiss, the other one's phone, and out with nothing left behind.
