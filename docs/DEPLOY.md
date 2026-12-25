# Deploying the backend

The website deploys from `main` on Cloudflare Pages (docs/hosting.md). The backend pieces below live in Supabase and must be set up once Belluh's Supabase project is reachable again. Until then the site loads, but sign-in (and everything behind it) depends on the database.

## Automatic (recommended)

`.github/workflows/supabase-deploy.yml` does every step below on GitHub's servers whenever `supabase/` changes on `main`, using only Belluh's own Supabase token, so no other Supabase account is touched. One-time setup: add three repository secrets (Settings → Secrets and variables → Actions): `SUPABASE_ACCESS_TOKEN`, `SUPABASE_DB_PASSWORD`, `GEMINI_API_KEY`. It also moves old voice notes and photos from the public `journal-media` bucket into private storage (`scripts/migrate-legacy-media.mjs`, safe to re-run). Add the four `WHATSAPP_*` secrets and it also deploys WhatsApp dates and reminders; add `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN` and `TWILIO_FROM` and it does the same by plain SMS. It always deploys the private calendar feed (`belluh-calendar`). Until the secrets exist the workflow skips with a warning. Re-run it any time from the Actions tab.

## Manual

Do these in order.

1. **Migrations** (Supabase SQL editor, or `supabase db push`), oldest first:
   - `supabase/migrations/20261012000000_occasions_whatsapp.sql`
   - `supabase/migrations/20261012010000_belluh_agent.sql`
   - `supabase/migrations/20261012020000_security_hardening.sql`
   - `supabase/migrations/20261012030000_weekly_loop.sql`
   - `supabase/migrations/20261013000000_security_fixes.sql`
   - `supabase/migrations/20261013010000_belluh_reminders.sql`
   - `supabase/migrations/20261013020000_plans_calendar.sql`
   - `supabase/migrations/20261013030000_sms_channel.sql`
   - `supabase/migrations/20261014000000_web_push.sql`
   - `supabase/migrations/20261014010000_us_thread.sql`

   The last one replaces the access rules on `journal_entries` and `partner_connections`, adds one-time invite links, and creates the private `journal-private` storage bucket.

2. **Secrets** (Edge Functions → Secrets): `GEMINI_API_KEY` (required), from a Google project with **billing on** (Google AI Studio, Settings, Billing). The privacy policy says our AI providers may not learn from what couples write, and Google's terms only promise that for paid use; without billing Google also stops after a few hundred answers a day. Which model answers is decided in `supabase/functions/_shared/gemini.ts`; `node scripts/ai-check.mjs` (or the "Check the AI answers" workflow) says which ones answer this key, and how fast. Optional: `GEMINI_FAST_MODEL`, `GEMINI_AGENT_MODEL`, `GEMINI_MODEL`, `AI_HOURLY_LIMIT` (default 120), `AGENT_HOURLY_LIMIT` (default 40). WhatsApp secrets are in `docs/whatsapp-occasions.md`.

3. **Functions:**
   ```bash
   supabase functions deploy gemini-proxy
   supabase functions deploy belluh-agent
   supabase functions deploy belluh-weekly --no-verify-jwt
   supabase functions deploy belluh-calendar --no-verify-jwt      # calendar apps can't sign in; the link's token is the key
   supabase functions deploy belluh-push                          # notifications; makes its own VAPID keys on first use
   supabase functions deploy whatsapp-webhook --no-verify-jwt     # when WhatsApp is ready
   supabase functions deploy occasion-reminders --no-verify-jwt   # when WhatsApp or SMS is ready
   supabase functions deploy sms-webhook --no-verify-jwt          # when SMS (Twilio) is ready
   ```

4. **Weekly loop schedule** (SQL editor, needs `pg_cron` and `pg_net`; set the `CRON_SECRET` secret first):
   ```sql
   select cron.schedule('belluh-weekly', '10 * * * *', $$
     select net.http_post(
       url := 'https://<project-ref>.supabase.co/functions/v1/belluh-weekly',
       headers := jsonb_build_object('x-cron-secret', '<CRON_SECRET>')
     );
   $$);
   ```
   It runs hourly and acts only on Sunday from 9am and Wednesday from 6pm in each person's own time zone. To try it immediately: `POST .../belluh-weekly?force=weekly&user=<your user id>` with the same header.

## What works before step 1-3, after the database is back

- Sign-in, writing, liking, the timeline: yes.
- Invite links: the old style still works, as a request the other person accepts in their profile. Once step 1 is done, new links are one-time and ask "Connect with Maya?" before connecting.
- Voice notes and photos: saved to the original storage until the private bucket exists.
- AI features (transcription, patterns, forecast, letters, Belluh): need steps 2 and 3. The live site had no AI key in it before this change either.

## Smoke test after deploying

With two test accounts: invite by link and accept; write a shared and a private entry each; check each sees only the other's shared entry; heart the partner's entry; record a voice note and reload after an hour; answer today's question on both; ask Belluh to send a note and confirm it arrives; force the weekly job for one account, tap "We did it" on the home card, and check the partner sees it.
