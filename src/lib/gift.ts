// A gift from the browser's side (docs/payments.md, "Gifts"): what its link carries, keeping it in hand while someone signs
// up, and the few things Belluh's server is asked about it. Opening one needs an account: src/services/dates.ts.
import { supabaseUrl } from './supabaseUrl.ts';

const WAITING = 'pending_gift';
const isCode = (v: unknown): v is string => typeof v === 'string' && /^[a-z2-9]{20}$/.test(v);

/** The gift in this address (belluh.com/gift?g=...), if there is one */
export const giftIn = (search: string): string | null => { const g = new URLSearchParams(search).get('g'); return isCode(g) ? g : null; };
/** The checkout its giver just came back from */
export const paidIn = (search: string): string | null => { const s = new URLSearchParams(search).get('s') ?? ''; return /^cs_\w{8,200}$/.test(s) ? s : null; };

/** Keeps it on this device while they sign up or log in */
export const holdGift = (code: string) => { try { localStorage.setItem(WAITING, code); } catch { /* storage blocked: it's in the address too */ } };
export const heldGift = (): string | null => { try { const g = localStorage.getItem(WAITING); return isCode(g) ? g : null; } catch { return null; } };
export const dropGift = () => { try { localStorage.removeItem(WAITING); } catch { /* storage blocked */ } };
/** The one to open, wherever it was kept: the address, this device, or the account they made on another one */
export const giftToOpen = (...kept: unknown[]): string | null => kept.find(isCode) ?? null;

export type GiftState = 'ready' | 'opened' | 'unpaid' | 'gone';
export interface GiftView { state: GiftState; from: string; one: string; two: string; note: string; look: number; mail: boolean }

const zone = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { return undefined; } };
/** Null when the server can't be reached; what it says otherwise, a refusal included */
async function ask<T>(body: object): Promise<(T & { http: number }) | null> {
  try {
    const r = await fetch(`${supabaseUrl}/functions/v1/belluh-gift`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...body, timezone: zone() }) });
    return { ...(await r.json()), http: r.status };
  } catch { return null; }
}
export const gifts = {
  /** Is there one to buy, from where they are? */
  sold: async (): Promise<boolean> => { const r = await ask<{ sold?: boolean }>({ action: 'sold' }); return !r || r.sold === true; },
  give: (order: object) => ask<{ url?: string; sold?: boolean }>(order),
  /** 'lost': there's no such gift. Null: it couldn't be looked up. */
  see: async (code: string): Promise<GiftView | 'lost' | null> => {
    const r = await ask<{ gift?: GiftView }>({ action: 'see', code });
    return r?.gift ?? (r?.http === 404 ? 'lost' : null);
  },
};

/** What was filled in, kept in this tab only while they're on Stripe's page, so Back finds it as they left it */
const DRAFT = 'belluh_gift_draft';
export const keepDraft = (o: object) => { try { sessionStorage.setItem(DRAFT, JSON.stringify(o)); } catch { /* storage off */ } };
export const draft = (): Record<string, any> | null => { try { const d = JSON.parse(sessionStorage.getItem(DRAFT) ?? 'null'); return d && typeof d === 'object' ? d : null; } catch { return null; } };
export const dropDraft = () => { try { sessionStorage.removeItem(DRAFT); } catch { /* storage off */ } };
