# Jinx: five picks a day for two

The same five for both of them on the same day: one about food, one about what comes after, three about which of the two it is ("Who falls asleep
first?"). Ten seconds. What the other one said is sealed until both have played; then it opens line by line, "4 of 5".

- `src/lib/jinx.ts` picks the five from the date, so both phones have the same ones without asking anybody: all 45 "who" questions in 15 days,
  every pair of foods in 136. Pure (`tests/jinx.test.ts`).
- "0" is whichever of the two has the smaller account number, so "Sam" means Sam on both phones.
- Table `jinx` and two functions (`20261226030000_jinx.sql`): `jinx_play` keeps five picks once a day and doesn't take them back; `jinx_day` says your
  picks, whether the other one has played, theirs once both have, and how many days in a row. Somebody can read only their own rows.
- Home (`src/pages/Today.tsx`): "Five picks" once a day, "Maya played. Your turn." when she has, and "It's open." when both have, also the next
  morning for whoever went to bed first. The game is `src/components/deck/Jinx.tsx`; the halves of the screen are the colors the two of them wear.
- **"Jinx!"** Where they agreed on something, whoever calls it first is owed a kiss (`jinx_call`; two at once and one of them was first). The day's kiss pays it (docs/kiss.md).
- It's on Home every third day, in turn with the portrait and the question (`roundOf`, docs/deck.md), and under the last card on the others.
- What's shared is hearts, a score and the address, never what was asked or said.
- The name is what people shout when two say the same thing at once: 찌찌뽕, 心有灵犀, "Chips !", "Zwei Dumme, ein Gedanke". A new question needs a line in
  every language, and `WHO` in `src/lib/jinx.ts` counts them.
- After changing it: `npm test`, `node --test tests/e2e/jinx.e2e.test.mjs`, `tests/e2e/jinx.app.e2e.mjs`.
