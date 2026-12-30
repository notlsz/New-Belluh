// Duo for the two of them: see where they stand, start a checkout, stop or keep going, and cards and receipts.
// Deploy with: supabase functions deploy belluh-pay --no-verify-jwt   (it checks the sign-in itself, like belluh-agent)
//
// POST body: { action: 'status' }                       → { pay }
//            { action: 'checkout', every: 'month'|'year'|'ever' } → { url } to Stripe's page, or { already: true } when one of them pays
//            { action: 'done', session: 'cs_...' }       → { pay }   back from the checkout, looked up at Stripe
//            { action: 'stop' } / { action: 'keep' }     → { pay }   ends with what's already paid, or takes that back
//            { action: 'portal' }                        → { url }   cards and receipts, on Stripe's page
//
// Off until STRIPE_SECRET_KEY is set: then status says so, and nothing in Belluh is limited (../_shared/pay.ts).

import { db, loadCtx } from '../_shared/agentdb.ts';
import { finishCheckout, homeOrigin, payView, paymentsOn, portal, setEnding, startCheckout } from '../_shared/pay.ts';
import { priceFor } from '../_shared/datesdb.ts';
import { tagFor } from '../_shared/datewords.ts';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
  const { data: { user } } = await db.auth.getUser((req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, ''));
  if (!user) return json({ error: 'Not signed in' }, 401);
  let body: any;
  try { body = await req.json(); } catch { return json({ error: 'Bad JSON' }, 400); }

  const { data: s } = await db.from('agent_settings').select('timezone, lang').eq('user_id', user.id).maybeSingle();
  const ctx = await loadCtx(user.id, s?.timezone ?? 'America/New_York'), tag = s?.lang ?? null, origin = homeOrigin(req.headers.get('origin'));
  const { country, sold } = await priceFor(ctx);
  const pay = () => payView(db, user.id, ctx.partnerId, country, tagFor(tag), sold);
  if (!paymentsOn()) return json(body.action === 'status' ? { pay: await pay() } : { error: 'Payments are not on yet' }, body.action === 'status' ? 200 : 409);
  try {
    switch (body.action) {
      case 'status': return json({ pay: await pay() });
      // Nobody pays for something only one browser can open: an email or Google first (src/components/KeepIt.tsx)
      case 'checkout': return user.is_anonymous ? json({ error: 'keep' }, 409) : !sold ? json({ error: 'Not sold there yet' }, 409) : json(await startCheckout(db, { user: user.id, partner: ctx.partnerId, email: user.email ?? null, country, tag, every: body.every === 'year' || body.every === 'ever' ? body.every : 'month', origin }));
      case 'done': return json({ done: await finishCheckout(db, user.id, String(body.session ?? '')), pay: await pay() });
      case 'stop': case 'keep': return (await setEnding(db, user.id, body.action === 'stop')) ? json({ pay: await pay() }) : json({ error: 'Nothing to change' }, 404);
      case 'portal': { const url = await portal(db, user.id, origin, tag); return url ? json({ url }) : json({ error: 'Nothing to show' }, 404); }
      default: return json({ error: 'Unknown action' }, 400);
    }
  } catch (e) {
    console.error('belluh-pay', body.action, String((e as Error)?.message ?? e).slice(0, 120));
    return json({ error: 'Something went wrong' }, 502);
  }
});
