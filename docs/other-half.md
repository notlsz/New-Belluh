# Other Half

You take half a face, the one you love takes the other half, and the two halves meet as one. Each of you tells one thing on
the other. Then your friends say who's the better half, and the other one owes a date, which Bella plans.

belluh.com/half, no account. It's the first button on the front page and the screen right under it, a card on Home, and what a
couple sends to people who have never heard of Belluh.

## Why it travels

Each part is there because it worked somewhere before, and each app's mistake is left out.

| Learned from | What we took | What we left |
| --- | --- | --- |
| BeReal | You see theirs only after giving yours; two people, one moment | A notification every day. This is for now and then: Home deals it once a month at most |
| Gas | Friends answer a kind question by tapping | A school directory. Nobody is findable here, a vote lives a day at a link |
| Tell on me (Tellonym) | One link, no account, "tell on them" | Words from strangers. Only the two of them write anything; friends only tap |
| Snapchat | Gone after a while; the camera is the first screen | |
| Instagram, early | An ordinary photo comes out looking like a magazine cover; one press to post it anywhere | |
| Tinder | Nothing happens until both have said yes; one swipe, two answers | |
| Hinge | A line about someone beats a photo of them; it ends in a date | |

And one rule of its own: **it can't be finished alone.** Every picture needs a second person, and every vote ends by asking the
friend who tapped, "What do you two look like as one?"

## How it goes

1. **The camera** (`src/components/half/Viewfinder.tsx`). Whoever stands in front of it is already cut out, in black and white, on
   their own color, nose on the line. Where a page may not use the camera (some apps open links in a browser of their own),
   the phone's own camera or a photo does the same.
2. **Tell on them** (`Tells.tsx`). Guilty to the right, innocent to the left, or their own words (60 characters). Sixteen lines mean the same in
   every language, so each reads the other's in their own; four more are only from home (breaking spaghetti in Italy,
   "one bite" in Korea) and travel as written.
3. **"Where's your other half?"** Right here: the phone is handed over. Somewhere else: a link. Neither shows anything of the first half until the
   second is in, not even that it's funny.
4. **They meet** (`PosterView.tsx`, drawn by `src/lib/half/poster.ts`, moving by `film.ts`). The same drawing is the screen, the picture and the clip.
   Two phones in two time zones: "Taken 4 seconds and 17 hours apart", and on one night a year, "Half of us is already in
   2027."
5. **Friends decide** (`src/pages/Vote.tsx`). Asked first, because until then only the two of them could see it. Open a day, one tap
   for each browser, and no numbers before you've tapped. The winner wears a crown, the other one owes a date, and "Let Bella plan it" is where the
   product begins.
6. **Keep it** (`src/lib/half/story.ts`): the first page of their story. Made without an account it waits on the device and goes in with the first Home.

## What happens to a face

- **Nothing about it leaves the phone.** `native/half/half.c` finds the face, its points and the outline, and lays every face on the
  same lines (eyes at 640, mouth at 930 of 1500), so any half fits any other. Half a megabyte, in a thread of its own, about 40 ms a frame on a laptop. No measurements
  are kept or sent, and nothing in it can tell who somebody is.
- **A half travels sealed** (AES-GCM, `src/lib/half/half.ts`). The key is in the link after the #, which browsers never send. The server
  carries what it can't open and drops it after a week.
- **A vote is the one thing that's public,** to whoever has the link, and only once they've been told so and pressed "Put it up". A model looks at the picture and
  the words first (`CHECK` in `supabase/functions/_shared/halves.ts`): nudity, insults, or anyone who may be under 18 and it doesn't go up; when nobody can look, nothing does.
  **Anyone in it takes it down at once,** without an account and without asking whoever put it up. Don't add a step to that.
- The privacy policy says all of this in section 2.8, the terms ask for the consent of whoever is shown (5.5), and the cookie
  policy lists what the browser keeps. Change them together with the code.

## The server

`supabase/functions/belluh-half` (what it answers is at the top of the file), tables `half_*` in
`supabase/migrations/20261224030000_halves.sql`, buckets `halves` (private) and `posters` (public, names nobody can guess).
Limits are by a hash of the address that changes daily, generous enough for a dormitory on one Wi-Fi. `belluh-nudges` sweeps every hour.

**What it costs.** Two halves are about 150 KB for a week, a vote's picture 70 to 100 KB for each person who looks. Supabase's free plan (1 GB
of files, 5 GB out and 5 GB from its cache, 500,000 calls a month; read on 2026-12-24) carries about 6,000 pairs in any week and 50,000 looks a month. **Before
anyone with a following posts it, be on Pro** ($25 a month: 100 GB, 250 + 250 GB, 2 million calls). `A_DAY` in `halves.ts` is the
ceiling after which people are told to come back later; raise it with the plan.

## Is it working?

The one number: for every vote that goes up, how many new halves and votes come from someone who tapped on it. Above 1 it grows by itself.
Each day is kept in whole numbers with nobody in them (`half_days`); Belluh's owner can read them with `admin_half_days()`, or:

```sql
select day, sum(n) filter (where what = 'votes') votes, sum(n) filter (where what = 'taps') taps,
  round(sum(n) filter (where what in ('left_via_vote', 'votes_via_vote'))::numeric / nullif(sum(n) filter (where what = 'votes'), 0), 2) as k
from half_days group by day order by day;
```

Halves made on one phone and never put up aren't counted there; `half_met` in the app's own events has them, for people who allow it.
If k is low, look at where it stops: few taps a vote means the link isn't being posted (work on "Post it"), many taps and few halves means the
last screen of the vote isn't asking well.

## Getting it seen

- **New Year's Eve** is the one night when two phones can be in two years. "Half of us is already in 2027" is drawn by itself when
  it's true. Long-distance couples first: post it on the afternoon of the 31st in Los Angeles, when it's midnight in Seoul and Tokyo.
- **The clip is the ad.** The second when the halves meet is what people stop for. Show the wait, then the click, then the crown.
- Half-face pictures were already everywhere in December 2026, made by one person in an editing app. The line that's ours: *"You
  can't make this one alone."*
- Valentine's Day: "Who's the better half? The other one plans February 14."
- Never: fake votes, a number we didn't count, a picture of someone who didn't agree, or a prize for posting.

## Changing it

- The eye: edit `native/half/half.c`, run `native/half/build.sh`, commit both `.wasm` files. The networks come from `convert.py`. `tests/half.test.ts`
  holds both builds to a face. It was held against Google's own runtime when it was written: points within 0.6 px, the outline identical.
- Words: `src/i18n/ui/half.ts`; what the front page, the vote and Home share is in `deck.ts`. `tells` keep their order forever: halves on their way carry the number, not the words.
- After any change: `npm test`, `tests/e2e/half.e2e.test.mjs` and `tests/e2e/half.app.e2e.mjs` (tests/e2e/README.md), the last one on a finished build, where
  a link opens in the reader's language.
- Preview cards: `node scripts/og-cards.mjs "" vote` (and `front`, `half`).

## Not done

- A vote's link shows the same card for everyone, in their language. Their own two halves on it would need a page made on request, which
  waits for Belluh's own Cloudflare project (docs/hosting.md).
- The clip needs a browser that can write H.264 (Safari 16.4 and Chrome have it); anywhere else the picture is sent.
- The couple on the front page is the same in every country.
