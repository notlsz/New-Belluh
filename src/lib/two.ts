// The two names someone put on the front page (src/components/front/Names.tsx): from there down the page is about them. They
// stay in this browser. A link takes them to the other one after its #, which no server is ever sent, and signing up takes
// them along (src/pages/Onboarding.tsx).
import { useSyncExternalStore } from 'react';
import { nameFrom } from './invite.ts';

export interface Two { me: string; them: string; /** It came by link, from this one */ by?: true }
const KEY = 'belluh_two';

/** Two names that can be shown, or nothing */
export const twoFrom = (me: unknown, them: unknown): Two | null => {
  const a = nameFrom(typeof me === 'string' ? me : ''), b = nameFrom(typeof them === 'string' ? them : '');
  return a && b ? { me: a, them: b } : null;
};
/** belluh.com/#for=Tom&by=Anna. Whoever opens it is the one it's for. */
export const twoLink = (origin: string, path: string, t: Two): string => `${origin}${path}#${new URLSearchParams({ for: t.them, by: t.me })}`;
export function twoIn(hash: string): Two | null {
  const q = new URLSearchParams(hash.replace(/^#/, '')), t = twoFrom(q.get('for'), q.get('by'));
  return t && { ...t, by: true };
}

let now: Two | null = null;
const ears = new Set<() => void>();
const say = () => ears.forEach(f => f());

/** What's kept in this browser */
export const keptTwo = (): Two | null => { try { const x = JSON.parse(localStorage.getItem(KEY) ?? 'null'); return x && twoFrom(x.me, x.them); } catch { return null; } };
export function setTwo(t: Two | null): void {
  if (t?.me === now?.me && t?.them === now?.them) return;
  now = t;
  try { if (t) localStorage.setItem(KEY, JSON.stringify({ me: t.me, them: t.them })); else localStorage.removeItem(KEY); } catch { /* storage off: they stay as long as the page is open */ }
  say();
}
/** Once, when the front page is up: the names in the link that opened it, or the ones from last time. The link's are taken
 *  out of the address, so the page can be passed on without them. */
export function openTwo(): Two | null {
  const sent = twoIn(window.location.hash);
  if (sent) { setTwo(sent); window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search); }
  else if (!now) { now = keptTwo(); if (now) say(); }
  return now;
}
/** The first drawing has the page's own two in it, exactly as the page arrived; theirs follow */
export const useTwo = (): Two | null => useSyncExternalStore(f => { ears.add(f); return () => { ears.delete(f); }; }, () => now, () => null);

/** Somebody we've no picture of: the first letter of their name, on the color they wear, else on the color of their half (src/lib/half/poster.ts) */
export function letterFace(name: string, side: 0 | 1, color?: string | null): string {
  const letter = ([...name.normalize('NFC')][0] ?? '').toLocaleUpperCase().replace(/[<>&"]/g, '');
  return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 100" preserveAspectRatio="xMidYMid slice"><path fill="${color ?? (side ? '#f0addd' : '#9bbecb')}" d="M0 0h80v100H0z"/><text x="40" y="51" font-family="system-ui,sans-serif" font-weight="600" font-size="34" fill="#0f172a" text-anchor="middle" dominant-baseline="central">${letter}</text></svg>`)}`;
}

/** Thirty years on: where the page ends */
export const LAST_DAY = 10957;
/** Which day it is so far down the page, from the deck (0) to the last photo (1). The first years go slowly, the way they do. */
export const dayAt = (p: number): number => (!(p > 0) ? 1 : p >= 1 ? LAST_DAY : Math.max(1, Math.round(1 + (LAST_DAY - 1) * p ** 2.1)));
