# Hosting: Cloudflare Pages

Vercel paused the Hobby team in December 2026 and every deployment, belluh.com's included, answers
`DEPLOYMENT_DISABLED`. The site builds for Cloudflare Pages now.

## Where it is today (2026-12-23)

**https://belluh.placetta.pages.dev**, a temporary home. The Cloudflare account's one connected project builds every branch
of `notlsz/placetta`, so its branch `belluh` holds two small files: `COMMIT` (which commit of this repo to show) and a build
script that clones that commit, runs `npm ci && npm run build:cloudflare` and hands over `dist`. To release: put the new
commit in `COMMIT`, commit, push. Never merge that branch into Placetta's `main`. Search engines are told not to list it.

While belluh.com answers nobody, a shared link's picture has to come from where the site is, or every link sent from it shows an empty
card. So the build script sets `SITE_URL` (`scripts/prerender.mjs`: canonical, share card and sitemap addresses) to
`https://belluh.placetta.pages.dev`. Once belluh.com is back, take that line out; the build says belluh.com by itself.

Signing in with Google and the links in confirmation and password emails come back there too: the deploy workflow adds the
address to Belluh's sign-in settings (`scripts/sign-in-addresses.jq`, approved by the founder on 2026-12-23). Once belluh.com
is back, take the address out of that step (what's left of it lets people in with one tap, docs/one-tap.md) and delete the two
`belluh.placetta.pages.dev` lines in Supabase, Authentication, URL Configuration. Previews of other branches offer email and password only.

## The project belluh.com should have

Cloudflare, Workers & Pages, project `belluh`, connected to `notlsz/new-belluh`, production branch `main`.

| Setting | Value |
| --- | --- |
| Framework preset | None |
| Build command | `npm run build:cloudflare` |
| Build output directory | `dist` |
| Root directory | (empty) |
| Node | from `.node-version` (22) |

`npm run build:cloudflare` is the normal build plus `scripts/cloudflare-pages.mjs`, which reads `vercel.json` (still
the one place routes and headers are written) and writes `dist/_headers` and `dist/_redirects`. Pages does the rest
by itself: `/about` is served from `about.html`, `/ja/` from `ja/index.html`, and an address nobody has is a real 404
(docs/front-door.md). Every address the app answers needs its rewrite in `vercel.json`; the script stops the build if one
is missing, if there are more than 20,000 files, or if one file is over 25 MiB (the largest today is ONNX Runtime's 21 MB
wasm).

## Variables (Settings, Variables and Secrets, for Production and Preview)

Every one is optional: without them the site still loads and signs in (`src/lib/supabaseClient.ts` has Belluh's
Supabase URL and public key built in). They are read at build time, so redeploy after changing one.

| Variable | What it turns on |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (or `_ANON_KEY`) | another Supabase project than the built-in one |
| `VITE_BELLUH_IMESSAGE_NUMBER`, `VITE_BELLUH_SMS_NUMBER`, `VITE_BELLUH_WHATSAPP_NUMBER`, `VITE_BELLUH_TELEGRAM_BOT`, `VITE_BELLUH_LINE_ID` | the Connect buttons in Me, Settings (docs/turn-on-texting.md) |
| `VITE_SPOTIFY_CLIENT_ID`, `VITE_APPLE_DEVELOPER_TOKEN` | music in moments |
| `VITE_GA_MEASUREMENT_ID`, `VITE_MIXPANEL_TOKEN`, `VITE_MIXPANEL_API_HOST` | analytics |
| `BELLUH_APPLE_TEAM_ID`, `BELLUH_ANDROID_CERT_SHA256` | `/.well-known/` files that open the iOS and Android apps (docs/native-app.md) |

Copy the values the Vercel project had (Vercel, the Belluh project, Settings, Environment Variables); values Vercel
marked Sensitive can't be read back and have to come from where they were made.

## The domain

belluh.com's DNS is at IONOS (`ns1023.ui-dns.de` and three more) and its mail is Zoho (MX `mx.zoho.com` 10,
`mx2.zoho.com` 20, `mx3.zoho.com` 50, SPF `v=spf1 include:zohomail.com ~all`, and Zoho's signature, the TXT at
`zoho._domainkey.belluh.com`: 415 characters, copy it whole from `dig TXT zoho._domainkey.belluh.com`, not from a
list that cuts it short). There is no `_dmarc`, `mail`, `autodiscover` or `send` record (looked up on 2026-12-27). Pages
can serve the bare belluh.com only when the domain's DNS is on Cloudflare, so:

1. Cloudflare, Add a domain, `belluh.com`, Free plan. Cloudflare copies the records it finds.
2. Before going on, compare its list with IONOS's (IONOS, Domains & SSL, belluh.com, DNS) and add anything missing,
   above all the mail records: the three Zoho MX, the SPF TXT and Zoho's DKIM TXT at `zoho._domainkey`. Cloudflare's
   own look often misses that last one, and without it mail from belluh.com lands in spam. Delete the two Vercel
   records (the apex A `216.198.79.1` and the `www` CNAME to `vercel-dns-017.com`).
3. IONOS, belluh.com, Name servers: use custom name servers, the two Cloudflare names.
4. Once Cloudflare shows the domain Active: Workers & Pages, belluh, Custom domains, add `belluh.com` and
   `www.belluh.com`. Cloudflare writes their records and the certificates.

The other way, keeping DNS at IONOS: `www` as a CNAME to `belluh.pages.dev`, and IONOS forwarding the bare domain to
`https://www.belluh.com`. It works, but www becomes the address people see and app links have to use it.

## Checks after a deploy

```bash
curl -sI https://belluh.com/ | head -1                          # 200
curl -s https://belluh.com/ko/ | grep -o '<title>[^<]*'         # in Korean: each language has its own address
curl -s -o /dev/null -w '%{http_code}\n' https://belluh.com/login      # 200, the app
curl -s -o /dev/null -w '%{http_code}\n' https://belluh.com/nowhere    # 404
curl -sI https://belluh.com/.well-known/apple-app-site-association | grep -i content-type  # application/json, once the team id is set
curl -sI -H 'Range: bytes=0-99' https://belluh.com/film/belluh-film.mp4 | head -1           # 206, or Safari won't play the film
```

A `/.well-known/` file that doesn't exist answers 404. Apple and Google read that as no link.
