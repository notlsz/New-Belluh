# The front door

What anyone sees before they're a couple on Belluh: the public pages, the invitation, signing up. Since 2026-12-23 they
arrive as finished HTML, one address per language, and the app (`src/App.tsx`) is downloaded only by people who need it.

| Same phone, 4G, same test | Before | After |
|---|---|---|
| First words on the home page | 7.1 s | 0.6 s |
| The photo, sharp (a soft blur of it is there with the first words) | 9.0 s | 1.9 s |
| Phone frozen while scripts run | 2.7 s | 0.2 to 0.3 s |
| Downloaded | 1,972 KB in 59 requests | 774 KB in 46 requests |

Measured on this machine at 1.6 Mbps, 150 ms and a processor slowed four times, median of three. Chrome's "largest
contentful paint" leaves out a photo that fills the screen, as the old first photo did, so the photo is timed on its own.

## How a page gets there

1. `vite build` makes two entries out of `index.tsx`: the **site** (`src/boot/site.tsx`, no app, no account connection) and
   the **app** (`src/boot/app.tsx`).
2. `scripts/prerender.mjs` draws every public page in every language and writes it out: `/`, `/ja/`, `/ko/about`, and so on
   (11 languages, 23 pages), each with its title, description, share card, language links, the few styles it needs
   inline, and hints for only its own files. It also writes `app.html` (a splash, then the app), `404.html`,
   `sitemap.xml`, `robots.txt` and `llms.txt`.
3. A few lines in the head (`src/boot/head.ts`) run before anything is drawn. Signed in on `/`: the splash and the app.
   A reader of another language: their own address. An older `/?invite=` link: the invitation.
4. React takes the HTML over in place. The first drawing in the browser must match what was written, so anything that
   depends on the browser (screen, time, WebGL, storage) waits for an effect or asks `src/lib/firstDraw.ts`.

Which address needs what is one list: `src/site/routes.ts` (pages) and `src/site/pages.ts` (code and words per page).

## Words

Each part of the site keeps its words in one table with every language side by side (`src/i18n/ui/*.ts`). The build splits
them into packs, one per language and part of the site (`scripts/words.mjs`), so a visitor downloads one language, not
eleven. **A new table that a public page uses goes in `GROUPS` there**, and `tests/front-door.test.ts` says so if you forget.

## The invitation

`belluh.com/ja/invite?invite=TOKEN&from=Yuki` (`src/pages/Invite.tsx`, `src/lib/invite.ts`). The sender's language is in the
address, because that's what the chat's preview shows; the page opens in the reader's own. It says who sent it, and the
token survives signing up, including when the confirmation email opens in another browser. A `from` that isn't a name is
never shown.

With `&date=1` it asks them out instead: "Sam asked you out.", the day and what it is (`invite_date` in the database, which
answers anyone who holds the token), and never where. When that can't be looked up, the page is the plain invitation. Their
"I'm in" is kept in the browser and given for them once the two are connected (`src/lib/invite.ts`, `saidYes`).

## The first photo

Two faces, on `/` and `/invite` (`src/components/FirstPhoto.tsx`; a blurred copy of 500 bytes comes inside the page). No
word goes over them: the couple are above the words on a phone and beside them on a
laptop. The headline is sized to its longest line in each language so it can't climb. `tests/e2e/site/faces.mjs` measures it.

## The notice in Europe

`src/components/ConsentBanner.tsx` asks once someone starts reading. It never covers the first screen, an invitation or a
sign-up form, and "no" is the same size as "yes". Nothing that needs a yes is kept before the answer.

## Checks

`npm test` covers the lists (addresses against `vercel.json`, words per page, no app code or other company's server on a
public page). The rest needs the build served by Cloudflare's own runtime and Playwright:

```bash
npm run build:cloudflare && npx wrangler pages dev dist --port 8788
export PLAYWRIGHT=/path/to/playwright/index.mjs
node tests/e2e/site/pages.mjs http://127.0.0.1:8788 390       # and 1280: every page in every language, taken over in place
node tests/e2e/site/flows.mjs http://127.0.0.1:8788           # languages, invites, sign-up, signed-in home, 404s
node tests/e2e/site/faces.mjs http://127.0.0.1:8788 /         # and /invite: no word over a face, button in reach
```

Copy `dist` somewhere else before serving it if you'll rebuild meanwhile.

Share cards (`public/og/`) are drawn by `scripts/og-cards.mjs`; run it after changing a headline.
