// What this browser remembers of Draw me: what was sent from it, with the number that shows it's its own; what it drew on somebody's wall; and the
// two that go into the museum as soon as there is one (docs/draw-me.md).
import { workFrom, workOut, type Work } from './work.ts';

export interface Sent { kind: 'two' | 'many'; id: string; key: string; owner: string; /** Whose wall it is, or who it was sent to */ name: string; me: string; at: number; work?: object }
const LIFE = 45 * 86_400_000, SENT = 'belluh_draws', MINE = 'belluh_draws_mine', PAIR = 'belluh_draws_pair', KNOWN = 'belluh_draws_known';
const read = (k: string): any => { try { return JSON.parse(localStorage.getItem(k) ?? 'null'); } catch { return null; } };
const write = (k: string, v: unknown) => { try { if (v) localStorage.setItem(k, JSON.stringify(v)); else localStorage.removeItem(k); } catch { /* storage off: the link still works */ } };
const text = (x: any, ...ks: string[]) => ks.every(k => typeof x?.[k] === 'string');
export const sentDraws = (): Sent[] => { const a = read(SENT); return Array.isArray(a) ? a.filter(x => text(x, 'id', 'key', 'owner', 'name', 'me') && (x.kind === 'two' || x.kind === 'many') && Date.now() - x.at < LIFE) : []; };
export const keepDraw = (s: Omit<Sent, 'at'>) => write(SENT, [{ ...s, at: Date.now() }, ...sentDraws().filter(x => x.id !== s.id)].slice(0, 8));
export const dropDraw = (id: string) => { const left = sentDraws().filter(x => x.id !== id); write(SENT, left.length ? left : null); };
/** Made here: whoever opens this link is the one who sent it */
export const madeHere = (id: string): Sent | null => sentDraws().find(x => x.id === id) ?? null;

/** What this browser drew on somebody's wall: it may look at the wall from then on */
export const drewOn = (id: string): string | null => { const m = read(MINE); return typeof m?.[id] === 'string' ? m[id] : null; };
export const keepDrewOn = (id: string, mine: string) => write(MINE, Object.fromEntries([[id, mine], ...Object.entries(read(MINE) ?? {}).filter(([k]) => k !== id)].slice(0, 30)));

/** Whose drawings the owner of a wall knew at first sight: right or wrong, by number */
export const knownOn = (id: string): Record<number, boolean> => { const k = read(KNOWN)?.[id]; return k && typeof k === 'object' ? k : {}; };
export const keepKnown = (id: string, n: number, right: boolean) => { const all = read(KNOWN) ?? {}; write(KNOWN, { ...Object.fromEntries(Object.entries(all).slice(-7)), [id]: { ...knownOn(id), [n]: right } }); };

/** The first two of a museum: mine is what I drew, theirs is what they drew of me */
export interface Pair { id: string; /** What opens the link, so the way in can be left behind it for the other one */ key?: string; mine: Work; theirs: Work; /** What I paid for theirs */ paid: number | null; got: number | null }
export const holdPair = (p: Pair) => write(PAIR, { id: p.id, key: p.key, mine: workOut(p.mine), theirs: workOut(p.theirs), paid: p.paid, got: p.got });
export const heldPair = (): Pair | null => { const p = read(PAIR), mine = workFrom(p?.mine), theirs = workFrom(p?.theirs); return mine && theirs && typeof p.id === 'string' ? { id: p.id, key: typeof p.key === 'string' ? p.key : undefined, mine, theirs, paid: typeof p.paid === 'number' ? p.paid : null, got: typeof p.got === 'number' ? p.got : null } : null; };
export const dropPair = () => write(PAIR, null);
