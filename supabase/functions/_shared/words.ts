// What Don't say it keeps behind its links, and for how long (docs/dont-say-it.md). Everything else about it is in the database itself
// (20261228010000_word.sql): this is only the broom, once an hour.
const DAY = 86_400_000;
/** A table for two goes three weeks after anybody last did anything at it, a table for many after ten days, and one nobody ever sat down at after five. One that's been set for a night to come stays
 *  until that night is over. What addresses were hashed with goes the day after. */
export async function sweepWords(db: any, now = Date.now()): Promise<number> {
  const before = (days: number) => new Date(now - days * DAY).toISOString(), day = (days: number) => before(days).slice(0, 10); let n = 0;
  for (const q of [db.from('word_tables').delete({ count: 'exact' }).eq('two', true).lt('touched_at', before(21)).lt('day', day(3)), db.from('word_tables').delete({ count: 'exact' }).eq('two', false).lt('touched_at', before(10)).lt('day', day(3))]) n += (await q).count ?? 0;
  const { data: empty } = await db.rpc('word_empty', { p_days: 5 }); n += Number(empty ?? 0); await db.from('word_salt').delete().lt('day', day(1));
  // What came of "What day are you two on?" goes with it (docs/day.md)
  const { data: old } = await db.rpc('day_sweep'); return n + Number(old ?? 0);
}
