// What this browser remembers of Plot Twist: the quizzes sent from it, with the number that shows they're its own, and the one it said yes to.
import { askFrom, type Ask } from './quiz.ts';

export interface Sent { id: string; key: string; owner: string; ask: Ask; at: number }
const LIFE = 45 * 86_400_000, SENT = 'belluh_asks', DATE = 'belluh_ask_date';
const read = (k: string): any => { try { return JSON.parse(localStorage.getItem(k) ?? 'null'); } catch { return null; } };
const write = (k: string, v: unknown) => { try { if (v) localStorage.setItem(k, JSON.stringify(v)); else localStorage.removeItem(k); } catch { /* storage off: the link still works */ } };
export const sentAsks = (): Sent[] => { const a = read(SENT); return Array.isArray(a) ? a.filter(x => typeof x?.id === 'string' && typeof x.key === 'string' && typeof x.owner === 'string' && Date.now() - x.at < LIFE && askFrom(x.ask)).map(x => ({ ...x, ask: askFrom(x.ask)! })) : []; };
export const keepAsk = (s: Omit<Sent, 'at'>) => write(SENT, [{ ...s, at: Date.now() }, ...sentAsks().filter(x => x.id !== s.id)].slice(0, 12));
export const dropAsk = (id: string) => { const left = sentAsks().filter(x => x.id !== id); write(SENT, left.length ? left : null); };
/** Made here: whoever opens this link is the one who sent it */
export const madeHere = (id: string): Sent | null => sentAsks().find(x => x.id === id) ?? null;

/** The two of them and their first evening, for the Belluh it turns into (src/lib/dayOne.ts has the day) */
export interface First { me: string; them: string; day: string }
export const holdDate = (d: First) => write(DATE, d);
export const heldDate = (): First | null => { const d = read(DATE); return typeof d?.me === 'string' && typeof d.them === 'string' && typeof d.day === 'string' ? d : null; };
