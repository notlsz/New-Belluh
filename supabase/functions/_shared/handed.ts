// Keys that were handed over on belluh.com/numbers (docs/payments.md, "Switch it on") instead of being set up on GitHub. They're kept in the database, sealed with something made from the
// server's own key, which only the functions have. One that's in the environment always comes first. The sealing is unit-tested in Node (tests/handed.test.ts).
import { serverKey } from './keys.ts';

const te = new TextEncoder(), b64 = (b: Uint8Array) => btoa(String.fromCharCode(...b)), un = (s: string) => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function lock(secret: string): Promise<CryptoKey> {
  if (secret.length < 20) throw new Error('no server key');
  const from = await crypto.subtle.importKey('raw', te.encode(secret), 'HKDF', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: te.encode('belluh handed over'), info: te.encode('1') }, from, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
/** Sealed under its own name, so one can't be put in the place of another */
export async function shut(o: unknown, name: string, secret = serverKey()): Promise<string> { const iv = crypto.getRandomValues(new Uint8Array(12)), c = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: te.encode(name) }, await lock(secret), te.encode(JSON.stringify(o))); return `1.${b64(iv)}.${b64(new Uint8Array(c))}`; }
export async function unshut<T>(s: string | null | undefined, name: string, secret = serverKey()): Promise<T | null> {
  const [v, iv, c] = (s ?? '').split('.'); if (v !== '1' || !iv || !c) return null;
  try { return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: un(iv), additionalData: te.encode(name) }, await lock(secret), un(c)))); } catch { return null; }
}

/** `hook`: what Stripe signs its events with, and which endpoint of theirs that is */
export interface Handed { key: string; hook: string; hookId: string }
let held: Record<string, Handed | null> = {}, until = 0, asking: Promise<void> | null = null;
/** What was handed over, looked up once a minute at the most, so a new one is on everywhere within that. If the database can't be asked, what was known stays. */
export async function handed(db: any): Promise<void> {
  if (Date.now() < until) return;
  asking ??= (async () => {
    try {
      const { data, error } = await db.from('server_keys').select('name, shut').not('shut', 'is', null); if (error) throw new Error(error.code);
      held = Object.fromEntries(await Promise.all((data ?? []).map(async (r: any) => [r.name, await unshut<Handed>(r.shut, r.name)]))); until = Date.now() + (Number((globalThis as any).Deno?.env.get('HANDED_FOR')) || 60_000);
    } catch (e) { console.error('handed over', String((e as Error)?.message ?? e).slice(0, 80)); until = Date.now() + 10_000; } finally { asking = null; }
  })();
  await asking;
}
export const heldKey = (name: 'stripe' | 'stripe_test'): Handed | null => held[name] ?? null;
/** This very function changed it */
export const forget = (): void => { until = 0; };
