// Tells Stripe where to send its events, and keeps what signs them. The deploy workflow runs it when payments have a
// key: node scripts/stripe-webhook.mjs <file to write the secrets to>. Nothing it prints is secret.
//
// Stripe gives an endpoint's signing secret once, when it's made, so the endpoint's id is kept beside its secret. When the
// one at Stripe is the one we hold the secret of, nothing changes. Otherwise (the first time, or a new key for another
// account or mode) a new one is made, and older ones for the same address are switched off, never deleted.
import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

/** Every change to a subscription, a finished checkout, money that did or didn't arrive (_shared/pay.ts, subOf), and a gift
 *  given back (_shared/gifts.ts, giftOf) */
export const EVENTS = ['checkout.session.completed', 'checkout.session.async_payment_succeeded', 'charge.refunded', 'customer.subscription.created', 'customer.subscription.updated', 'customer.subscription.deleted', 'customer.subscription.paused', 'customer.subscription.resumed', 'invoice.paid', 'invoice.payment_failed'];
export const sha = s => createHash('sha256').update(s).digest('hex');

/** What to do, given the endpoints at Stripe and the fingerprint of the id we kept (Supabase shows only fingerprints). `add`:
 *  the one we hold was made when there was less to hear about; it keeps its secret and is told to send the rest. */
export function decide(endpoints, url, keptId) {
  const ours = endpoints.filter(e => e.url === url && e.status === 'enabled');
  const held = ours.find(e => keptId && sha(e.id) === keptId);
  const hears = held?.enabled_events ?? EVENTS, add = held && !hears.includes('*') && EVENTS.some(e => !hears.includes(e)) ? held.id : null;
  return { make: !held, add, off: ours.filter(e => e !== held).map(e => e.id) };
}

export async function register({ key, url, version, keptId, api = 'https://api.stripe.com', fetch: go = fetch }) {
  const ask = async (method, path, body) => {
    const r = await go(`${api}/v1/${path}`, { method, headers: { Authorization: `Bearer ${key}`, 'Stripe-Version': version, ...(body ? { 'Content-Type': 'application/x-www-form-urlencoded' } : {}) }, ...(body ? { body: new URLSearchParams(body).toString() } : {}) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(`Stripe answered ${r.status} ${j?.error?.code ?? j?.error?.type ?? ''} to ${path.split('?')[0]}`);
    return j;
  };
  const { make, add, off } = decide((await ask('GET', 'webhook_endpoints?limit=100')).data ?? [], url, keptId);
  if (add) await ask('POST', `webhook_endpoints/${add}`, EVENTS.map(e => ['enabled_events[]', e]));
  if (!make) return null;
  const made = await ask('POST', 'webhook_endpoints', [['url', url], ['api_version', version], ['description', 'Belluh Duo: who is covered (made by the deploy)'], ...EVENTS.map(e => ['enabled_events[]', e])]);
  if (!made.secret) throw new Error('Stripe made the endpoint without a secret');
  for (const id of off) await ask('POST', `webhook_endpoints/${id}`, [['disabled', 'true']]);
  return { id: made.id, secret: made.secret };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { STRIPE_SECRET_KEY: key, PROJECT_REF: ref, SUPABASE_ACCESS_TOKEN: token } = process.env, out = process.argv[2];
  const url = `https://${ref}.supabase.co/functions/v1/stripe-webhook`;
  // The same version the functions talk to Stripe in
  const version = /const VERSION = '([^']+)'/.exec((await import('node:fs')).readFileSync(new URL('../supabase/functions/_shared/pay.ts', import.meta.url), 'utf8'))[1];
  const kept = await fetch(`https://api.supabase.com/v1/projects/${ref}/secrets`, { headers: { Authorization: `Bearer ${token}` } }).then(r => (r.ok ? r.json() : [])).catch(() => []);
  const made = await register({ key, url, version, keptId: kept.find?.(s => s.name === 'STRIPE_WEBHOOK_ID')?.value ?? null });
  if (made) console.log(`::add-mask::${made.secret}`);
  writeFileSync(out, `STRIPE_SECRET_KEY=${key}\n${made ? `STRIPE_WEBHOOK_SECRET=${made.secret}\nSTRIPE_WEBHOOK_ID=${made.id}\n` : ''}`, { mode: 0o600 });
  console.log(made ? 'Stripe will send its events to Belluh.' : 'Stripe already sends its events to Belluh.');
}
