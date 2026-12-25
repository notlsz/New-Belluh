// What this browser remembers of Other Half: the halves that wait for an answer and the pictures up for a vote, for as long
// as the server keeps them, and the finished picture while someone signs up to keep it for good.
import { isId, isKey } from './half.ts';
import { isVote } from './api.ts';

export interface Waiting { id: string; key: string; at: number }
export interface Mine { v: string; owner: string; names: [string, string]; at: number; /** Home has said how it ended */ told?: boolean }
const WEEK = 7 * 86_400_000;
function read<T>(k: string, ok: (x: any) => boolean): T[] { try { const a = JSON.parse(localStorage.getItem(k) ?? '[]'); return Array.isArray(a) ? a.filter(x => x && Date.now() - x.at < WEEK && ok(x)) : []; } catch { return []; } }
function write(k: string, a: unknown[]) { try { if (a.length) localStorage.setItem(k, JSON.stringify(a.slice(0, 12))); else localStorage.removeItem(k); } catch { /* storage off: the link still works */ } }

export const waiting = (): Waiting[] => read<Waiting>('belluh_halves', x => isId(x.id) && isKey(x.key));
export const keepWaiting = (id: string, key: string) => write('belluh_halves', [{ id, key, at: Date.now() }, ...waiting().filter(x => x.id !== id)]);
export const doneWaiting = (id: string) => write('belluh_halves', waiting().filter(x => x.id !== id));
/** The half in this link was made here: whoever opens it is the one who sent it */
export const madeHere = (id: string): Waiting | null => waiting().find(x => x.id === id) ?? null;

export const myVotes = (): Mine[] => read<Mine>('belluh_votes', x => isVote(x.v) && typeof x.owner === 'string');
export const keepVote = (m: Omit<Mine, 'at'>) => write('belluh_votes', [{ ...m, at: Date.now() }, ...myVotes().filter(x => x.v !== m.v)]);
export const toldVote = (v: string) => write('belluh_votes', myVotes().map(x => (x.v === v ? { ...x, told: true } : x)));
export const dropVote = (v: string) => write('belluh_votes', myVotes().filter(x => x.v !== v));

/** The first page of their story, held on this device until there's an account to put it in (src/lib/half/story.ts) */
export interface FirstPage { picture: string; names: [string, string]; tells: [string, string]; at: number }
const PAGE = 'belluh_first_page';
export async function holdPage(b: Blob, p: Omit<FirstPage, 'picture' | 'at'>): Promise<boolean> {
  try {
    const url = await new Promise<string>((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = () => no(r.error); r.readAsDataURL(b); });
    localStorage.setItem(PAGE, JSON.stringify({ ...p, picture: url, at: Date.now() })); return true;
  } catch { return false; }
}
export const heldPage = (): FirstPage | null => { try { const p = JSON.parse(localStorage.getItem(PAGE) ?? 'null'); return p && /^data:image\/jpeg;base64,/.test(p.picture) && Date.now() - p.at < 4 * WEEK ? p : null; } catch { return null; } };
/** Who owes the date, until one is planned: said on the card that plans it */
const OWES = 'belluh_owes';
export const holdOwes = (name: string) => { try { localStorage.setItem(OWES, JSON.stringify({ name, at: Date.now() })); } catch { /* storage off */ } };
export const heldOwes = (): string => { try { const x = JSON.parse(localStorage.getItem(OWES) ?? 'null'); return x && typeof x.name === 'string' && Date.now() - x.at < 4 * WEEK ? x.name.slice(0, 24) : ''; } catch { return ''; } };
export const dropPage = () => { try { localStorage.removeItem(PAGE); } catch { /* storage off */ } };
