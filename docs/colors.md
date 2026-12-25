# The box of colors

Every pastel there is, to wear: 24 in the box, one that's only there for its month, and any other mixed by hand. The color somebody
picks is the ground of every screen of theirs, the one they're with sees it on them, and together they're one macaron: you on top, them
underneath. It's a part of the front page (`src/components/front/Colors.tsx`), a sheet in the app (`src/components/ColorSheet.tsx`, from Settings or
the event `belluh:colors`), and a card on Home.

- `src/lib/colors.ts`: the colors, made in OKLCH so equal steps look equal. Each brings its panel, its shell, its shadow and the ink that can
  be read on it; `tests/colors.test.ts` holds every one of them, and 72 of the mixed ones, to that.
- **With none picked, every card brings its own color,** as before (docs/deck.md). `ground(tone)`, `groundSoft`, `groundInk` in `src/lib/deck.ts`
  ask for the worn color first. A new screen's ground should come from them. Bella's own room stays her blue, and lilac after a fight.
- `src/lib/wear.ts` puts it on and lets it spread from under the finger (a view transition; without one it just changes).
- **Kept on the account** (`profiles.color`, `20261226010000_colors.sql`), and on this device for the first drawing. Picked before there's an
  account, it's worn from the first card and saved when there is one. The one you give the other on the front page is theirs until they pick.
- **One a month** (`MONTHS`): yours for as long as you wear it. Home deals it once.
- Names are what people there would call them (`src/i18n/ui/colors.ts`): 桂花 for October in Chinese, Muguet for May in French, Água de coco for a
  January that's summer. A new color needs a name in every language, and must not look like another (the test says when it does).
- The macaron was drawn once in no color by `scripts/art/macaron.c` and packed by `scripts/art/macaron.py`: where it is, how deep it goes
  (color-burn) and where it shines (screen), 54 KB for all of it, fetched when it's near the screen.
