// A kiss somebody else can hear (docs/kiss-song.md): belluh.com/kiss#k=…, with all of it behind the #, which no server is ever sent. What's kept of it is one line, so that's all the
// link carries: the line, what their song is made of, how far into it they were, and two first names if they've said them. Pure, so it's tested.
import { read, type Kiss } from './kiss.ts';
import { tuneFrom, type Tune } from './song.ts';
import { nameFrom } from '../invite.ts';

export interface Sent { kiss: Kiss; tune: Tune; from: number; names: [string, string] | null }
export function kissLink(origin: string, path: string, x: { line: string; tune: Pick<Tune, 'seed' | 'place'>; from: number; names?: readonly [string, string] | null }): string {
  const q = new URLSearchParams({ k: x.line, s: x.tune.seed.toString(36) }); if (x.tune.place) q.set('p', x.tune.place); if (x.from) q.set('f', String(x.from)); const [a, b] = (x.names ?? ['', '']).map(nameFrom); if (a && b) { q.set('a', a); q.set('b', b); } return `${origin}${path}#${q}`;
}
/** Null for anything that isn't one: it may have come from anybody */
export function kissIn(hash: string): Sent | null {
  const q = new URLSearchParams(hash.replace(/^#/, '')), kiss = read(q.get('k')), s = q.get('s') ?? '', f = q.get('f') ?? '0'; if (!kiss || !/^[0-9a-z]{1,7}$/.test(s) || !/^\d{1,5}$/.test(f)) return null;
  const p = q.get('p') ?? '', a = nameFrom(q.get('a')), b = nameFrom(q.get('b')); return { kiss, tune: tuneFrom(parseInt(s, 36) >>> 0, /^[A-Z]{2}$/.test(p) ? p : null), from: +f, names: a && b ? [a, b] : null };
}
