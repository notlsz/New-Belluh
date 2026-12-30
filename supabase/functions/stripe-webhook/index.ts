// Stripe telling us something changed: paid, renewed, a card that failed, ended, a gift bought or given back. An event is only a hint of where to look.
// What's kept is read back from Stripe (../_shared/pay.ts), so one that's repeated, late or out of order does no harm.
// Deploy with: supabase functions deploy stripe-webhook --no-verify-jwt   (Stripe signs its events instead)
// The deploy workflow registers this address with Stripe and keeps its signing secret as STRIPE_WEBHOOK_SECRET.

import { db } from '../_shared/agentdb.ts';
import { everOf, paymentsOn, returnEver, settleEver, signed, subOf, syncSub } from '../_shared/pay.ts';
import { giftOf, returnGift, settleGift } from '../_shared/gifts.ts';

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });
  const secret = Deno.env.get('STRIPE_WEBHOOK_SECRET');
  if (!secret || !paymentsOn()) return new Response('Not set up', { status: 503 });
  const body = await req.text();
  if (body.length > 512 * 1024 || !(await signed(body, req.headers.get('stripe-signature'), secret))) return new Response('Bad signature', { status: 400 });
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
