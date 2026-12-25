// Plot Twist, what the server knows of it (docs/plot-twist.md): that something sealed is on its way from one phone to another, how far along
// it is, and yes or no. Who they are, which evening and what was tapped is sealed with a key that's only in the link, after its #.
// Pure rules here, unit-tested in Node (tests/ask.test.ts); the rest is in the database (migration 20261226020000).

const DAY = 86_400_000;
export const isAsk = (v: unknown): v is string => typeof v === 'string' && /^[a-z2-9]{12}$/.test(v);
export const isOwner = (v: unknown): v is string => typeof v === 'string' && /^[a-z2-9]{32}$/.test(v);
export const isSealed = (v: unknown, max: number): v is string => typeof v === 'string' && v.length >= 40 && v.length <= max && /^[\w-]+$/.test(v);
export const SEALED = { ask: 1600, picks: 600 };
/** What one address may ask, in so many minutes: a dormitory shares one, so these stop a script and not a party */
export const LIMITS = { leave: [40, 10], say: [60, 10], again: [40, 60] } as const;
/** All of it together, in a day, before someone should look at the bill */
export const A_DAY = 60_000;

/** What was kept long enough goes: called every hour by belluh-nudges, beside Other Half's */
export async function sweepAsks(db: any, now = Date.now()): Promise<number> {
  const before = (days: number) => new Date(now - days * DAY).toISOString(); let n = 0;
  for (const [what, by] of [[null, 14], ['no', 2], ['yes', 45]] as const) {
    const q = db.from('asks').delete({ count: 'exact' }), { count } = await (what ? q.eq('answer', what).lt('answered_at', before(by)) : q.is('answer', null).lt('created_at', before(by))); n += count ?? 0;
  }
  return n;
}
