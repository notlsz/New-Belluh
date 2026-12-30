// Stripe telling us something changed: paid, renewed, a card that failed, ended, a gift bought or given back. An event is only a hint of where to look.
// What's kept is read back from Stripe (../_shared/pay.ts), so one that's repeated, late or out of order does no harm.
// Deploy with: supabase functions deploy stripe-webhook --no-verify-jwt   (Stripe signs its events instead)
// Whoever switches payments on registers this address with Stripe and keeps its signing secret: the deploy workflow (STRIPE_WEBHOOK_SECRET), or belluh-keys, for a key handed over on
// belluh.com/numbers. A test key handed over there sells to nobody: its events only show that Stripe can reach us.

import { db } from '../_shared/agentdb.ts';
import { everOf, hookSecret, paymentsOn, returnEver, settleEver, signed, subOf, syncSub } from '../_shared/pay.ts';
import { heldKey } from '../_shared/handed.ts';
import { giftOf, returnGift, settleGift } from '../_shared/gifts.ts';

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });
  const on = await paymentsOn(db), secret = on ? hookSecret() : undefined, trying = heldKey('stripe_test')?.hook;
  if (!secret && !trying) return new Response('Not set up', { status: 503 });
  const body = await req.text(), by = req.headers.get('stripe-signature'), heard = (name: string) => db.from('server_keys').update({ heard_at: new Date().toISOString() }).eq('name', name).then(() => {}, () => {});
  if (body.length > 512 * 1024) return new Response('Bad signature', { status: 400 });
  if (!secret || !(await signed(body, by, secret))) { if (!trying || !(await signed(body, by, trying))) return new Response('Bad signature', { status: 400 }); await heard('stripe_test'); return Response.json({ received: true }); }
  if (heldKey('stripe')?.hook === secret) await heard('stripe');
  let event: any;
  try { event = JSON.parse(body); } catch { return new Response('Bad JSON', { status: 400 }); }
  const id = subOf(event), gift = giftOf(event), ever = everOf(event);
  // A failure here is answered with an error, and Stripe sends the event again
  try {
    if (gift) await ('session' in gift ? settleGift(db, gift.session) : returnGift(db, gift.charge));
    else if (ever) await ('session' in ever ? settleEver(db, ever.session) : returnEver(db, ever.charge));
    else if (id) await syncSub(db, id);
  } catch { return new Response('Try again', { status: 500 }); }
  return Response.json({ received: true });
});
