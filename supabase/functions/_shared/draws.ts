// Draw me, what the server knows of it (docs/draw-me.md): that something sealed is on its way from one phone to another, or hangs on a wall, and
// how far along it is. Who's in the picture, who drew it and what the plaque says is sealed with a key that's only in the link, after its #.
// Pure rules here, unit-tested in Node (tests/draw.test.ts); the rest is in the database (migration 20261227010000).

const DAY = 86_400_000;
export const isDraw = (v: unknown): v is string => typeof v === 'string' && /^[a-z2-9]{12}$/.test(v);
/** What shows that somebody sent it, or drew on it */
export const isOwn = (v: unknown): v is string => typeof v === 'string' && /^[a-z2-9]{32}$/.test(v);
export const SEALED = { card: 600, work: 14_000, paid: 200 } as const;
export const isSealed = (v: unknown, what: keyof typeof SEALED): v is string => typeof v === 'string' && v.length >= 40 && v.length <= SEALED[what] && /^[\w-]+$/.test(v);
/** What one address may ask, in so many minutes: a school shares one, so these stop a script and not a class */
export const LIMITS = { leave: [60, 10], work: [120, 10], pay: [60, 10] } as const;
/** All of it together, in a day, before someone should look at the bill */
export const A_DAY = 80_000;
/** As many as fit on a wall */
export const ON_A_WALL = 60;

/** What was kept long enough goes: called every hour by belluh-nudges. What hangs on a wall goes with it. */
export async function sweepDraws(db: any, now = Date.now()): Promise<number> {
  const before = (days: number) => new Date(now - days * DAY).toISOString(); let n = 0;
  for (const q of [db.from('draws').delete({ count: 'exact' }).eq('kind', 'two').is('answered_at', null).lt('created_at', before(14)), db.from('draws').delete({ count: 'exact' }).eq('kind', 'two').lt('answered_at', before(45)), db.from('draws').delete({ count: 'exact' }).eq('kind', 'many').lt('created_at', before(30))]) n += (await q).count ?? 0;
  return n;
}
