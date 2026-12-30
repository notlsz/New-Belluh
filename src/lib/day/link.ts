// The links of "What day are you two on?" (docs/day.md). Everything they carry is behind the #, which no server is ever sent:
//   #q=…  a question: who asks, whom, and the day they've said themselves, sealed until the other one has said theirs
//   #r=…  how it came out: both days, sealed, so it opens on any phone, also when no server can be reached
//   #i=…  an invitation to dinner on day 999,999: two names, day 1, and the key the guests' names are sealed with
//   #o=…  their own big day, out of their calendar: only day 1
// Pure but for the browser's own cryptography, so it's tested (tests/day.test.ts).
import { newKey, seal, unseal } from '../ask/quiz.ts';
import { nameFrom } from '../invite.ts';
import { canBe } from './count.ts';

export const WHY = ['msg', 'date', 'kiss', 'said', 'met'] as const;
export type Why = typeof WHY[number];
/** What one of them says: when it started, and what it was */
export interface Said { n: string; d: string; w: Why | null }
export interface Both { a: Said; b: Said }
export interface Question { id: string; key: string; shut: string; from: string; to: string }
export interface Invitation { id: string; key: string; a: string; b: string; d: string }

const LETTERS = 'abcdefghjkmnpqrstuvwxyz23456789';
/** Letters nobody mixes up, all equally likely */
export function letters(n: number): string { let s = ''; while (s.length < n) for (const b of crypto.getRandomValues(new Uint8Array(n * 2))) if (b < 248 && s.length < n) s += LETTERS[b % 31]; return s; }
export const isId = (v: unknown): v is string => typeof v === 'string' && /^[a-z2-9]{12}$/.test(v);
const isKey = (v: unknown): v is string => typeof v === 'string' && /^[\w-]{22}$/.test(v);
/** Whatever arrives is read as if a stranger wrote it */
export function saidFrom(x: any, now = new Date()): Said | null { const n = nameFrom(typeof x?.n === 'string' ? x.n : ''); return n && typeof x.d === 'string' && canBe(x.d, now) ? { n, d: x.d.slice(0, 10), w: WHY.includes(x.w) ? x.w : null } : null; }
export function bothFrom(x: any, now = new Date()): Both | null { const a = saidFrom(x?.a, now), b = saidFrom(x?.b, now); return a && b ? { a, b } : null; }

const at = (origin: string, path: string, q: Record<string, string>) => `${origin}${path}#${new URLSearchParams(q)}`;
export async function question(me: Said, to: string): Promise<Question> { const key = newKey(); return { id: letters(12), key, shut: await seal(me, key, 'day-a'), from: me.n, to }; }
export const questionLink = (origin: string, path: string, q: Question): string => at(origin, path, { q: `${q.id}.${q.key}.${q.shut}`, n: q.from, t: q.to });
/** Only once the other one has said theirs: until then the page doesn't ask for it */
export const openQuestion = async (q: Question): Promise<Said | null> => saidFrom(await unseal(q.shut, q.key, 'day-a'));
export const sealBoth = (x: Both, key: string): Promise<string> => seal(x, key, 'day-ab');
export const openBoth = async (shut: string, key: string): Promise<Both | null> => bothFrom(await unseal(shut, key, 'day-ab'));
export const resultLink = (origin: string, path: string, r: { id: string; key: string; shut: string }): string => at(origin, path, { r: `${r.id}.${r.key}.${r.shut}` });
export const inviteLink = (origin: string, path: string, i: Invitation): string => at(origin, path, { i: `${i.id}.${i.key}`, a: i.a, b: i.b, d: i.d.replace(/-/g, '') });
export const ownLink = (origin: string, path: string, d: string): string => at(origin, path, { o: d.replace(/-/g, '') });

export type Come = { is: 'question'; q: Question } | { is: 'result'; id: string; key: string; shut: string } | { is: 'invitation'; i: Invitation } | { is: 'own'; d: string };
const dashed = (v: string | null) => { const m = /^(\d{4})(\d\d)(\d\d)$/.exec(v ?? ''); return m ? `${m[1]}-${m[2]}-${m[3]}` : ''; };
/** What somebody came with, or null for anything that isn't one of these */
export function cameWith(hash: string, now = new Date()): Come | null {
  const h = new URLSearchParams(hash.replace(/^#/, '')), three = (v: string | null) => { const [id, key, shut] = (v ?? '').split('.'); return isId(id) && isKey(key) && /^[\w-]{50,700}$/.test(shut ?? '') ? { id, key, shut } : null; };
  if (h.has('q')) { const x = three(h.get('q')), from = nameFrom(h.get('n')), to = nameFrom(h.get('t')); return x && from ? { is: 'question', q: { ...x, from, to } } : null; }
  if (h.has('r')) { const x = three(h.get('r')); return x && { is: 'result', ...x }; }
  if (h.has('i')) { const [id, key] = (h.get('i') ?? '').split('.'), a = nameFrom(h.get('a')), b = nameFrom(h.get('b')), d = dashed(h.get('d')); return /^[0-9a-f]{24}$/.test(id) && isKey(key) && a && b && canBe(d, now) ? { is: 'invitation', i: { id, key, a, b, d } } : null; }
  if (h.has('o')) { const d = dashed(h.get('o')); return canBe(d, now) ? { is: 'own', d } : null; }
  return null;
}
/** A table belongs to whoever knows the number its name was made from (day_off, day_keep in the database) */
export async function tableId(owner: string): Promise<string> { return [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(owner)))].slice(0, 12).map(b => b.toString(16).padStart(2, '0')).join(''); }
/** Whose day was first: 0 for a, 1 for b, null when it's the same one */
export const firstOf = (x: Both): 0 | 1 | null => (x.a.d === x.b.d ? null : x.a.d < x.b.d ? 0 : 1);
