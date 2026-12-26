// The kisses this phone has seen without anybody being signed in (docs/kiss.md). They stay here; whoever starts a Belluh brings them along, and they hang
// in the museum from the first day.
import { read } from './kiss.ts';

export interface Kept { id: string; at: number; day: string; line: string }
const KEY = 'belluh_kisses', ACT = 'belluh_kiss_act', MOST = 120;
const box = (): Storage | null => { try { return globalThis.localStorage ?? null; } catch { return null; } };
export function kept(): Kept[] { try { const a = JSON.parse(box()?.getItem(KEY) ?? '[]'); return Array.isArray(a) ? a.filter(x => typeof x?.id === 'string' && /^\d{4}-\d\d-\d\d$/.test(x.day) && Number.isFinite(x.at) && !!read(x.line)) : []; } catch { return []; } }
const save = (a: Kept[]) => { try { if (a.length) box()?.setItem(KEY, JSON.stringify(a.slice(0, MOST))); else box()?.removeItem(KEY); } catch { /* storage off: it's there as long as the page is */ } };
/** How many there are now, this one included */
export function keep(k: Kept): number { const a = [k, ...kept().filter(x => x.id !== k.id)]; save(a); return a.length; }
export const drop = (ids: string[]): void => save(kept().filter(k => !ids.includes(k.id)));
/** What they've picked, where that isn't what's usual there */
export const keptAct = (): string | null => box()?.getItem(ACT) ?? null;
export const keepAct = (a: string): void => { try { box()?.setItem(ACT, a); } catch { /* until the page is closed */ } };
export const newId = (): string => { try { return crypto.randomUUID(); } catch { const h = [...crypto.getRandomValues(new Uint8Array(16))].map((b, i) => (i === 6 ? (b & 15) | 64 : i === 8 ? (b & 63) | 128 : b).toString(16).padStart(2, '0')).join(''); return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`; } };
