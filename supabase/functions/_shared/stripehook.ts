// Telling Stripe where to send its events, for a key that's handed over (belluh-keys). The deploy workflow does the same for one that's set up on GitHub (scripts/stripe-webhook.mjs), and
// tests/handed.test.ts holds the two together. The deciding is pure.
import { stripe } from './pay.ts';

/** Every change to a subscription, a finished checkout, money that did or didn't arrive, and money given back */
export const EVENTS = ['checkout.session.completed', 'checkout.session.async_payment_succeeded', 'charge.refunded', 'customer.subscription.created', 'customer.subscription.updated', 'customer.subscription.deleted', 'customer.subscription.paused', 'customer.subscription.resumed', 'invoice.paid', 'invoice.payment_failed'];
export const hookUrl = (base: string): string => `${base.replace(/\/$/, '')}/functions/v1/stripe-webhook`;
/** The endpoints at Stripe for this address, and the one we hold the secret of. Stripe says the secret once, when it's made, so one we don't hold is no use: it's switched off, never deleted. */
export function decide(endpoints: any[], url: string, kept: string | null): { make: boolean; off: string[] } {
  const ours = endpoints.filter(e => e?.url === url && e.status === 'enabled'), held = ours.find(e => e.id === kept && EVENTS.every(x => e.enabled_events?.includes(x) || e.enabled_events?.includes('*')));
  return { make: !held, off: ours.filter(e => e !== held).map(e => String(e.id)) };
}
export async function register(as: string, base: string, version: string, kept: { hook: string; hookId: string } | null): Promise<{ hook: string; hookId: string }> {
  const url = hookUrl(base), { make, off } = decide((await stripe('GET', 'webhook_endpoints?limit=100', undefined, undefined, as)).data ?? [], url, kept?.hookId ?? null); if (!make && kept) return { hook: kept.hook, hookId: kept.hookId };
  const made = await stripe('POST', 'webhook_endpoints', { url, api_version: version, description: 'Belluh Duo: who is covered (made on belluh.com/numbers)', enabled_events: EVENTS }, undefined, as);
  if (typeof made?.secret !== 'string' || typeof made?.id !== 'string') throw new Error('Stripe made the endpoint without a secret');
  for (const id of off) await stripe('POST', `webhook_endpoints/${id}`, { disabled: true }, undefined, as);
  return { hook: made.secret, hookId: made.id };
}
export const unregister = (as: string, id: string): Promise<unknown> => stripe('POST', `webhook_endpoints/${id}`, { disabled: true }, undefined, as);
