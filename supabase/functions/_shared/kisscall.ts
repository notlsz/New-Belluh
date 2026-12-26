// "Now." Once a day, at a moment nobody knows, on both phones at once (docs/kiss.md). When it is and for whom is decided in the database (kiss_due,
// 20261229010000_kisses.sql); here it goes out. Never where something either of them wrote sounds like fear: being told to kiss somebody is the last thing
// to hear then, so that day has no moment, and neither of them is told that it hasn't.
import { db } from './agentdb.ts';
import { notify } from './notify.ts';
import { kissCall } from './kisswords.ts';
import { eitherMayBeUnsafe } from './unsafe.ts';
import { localDateParts } from './occasions.ts';

interface Due { a: string; b: string; day: string }
const first = (s: unknown): string => String(s ?? '').trim().split(/\s+/)[0] ?? '';

/** Every five minutes. How many couples were called. `at`: another time than now, for a test. */
export async function callThem(at?: string): Promise<number> {
  const { data, error } = await db.rpc('kiss_due', at ? { p_now: at } : {}); if (error) { console.error('kiss', error.message.slice(0, 160)); return 0; }
  const all = (data ?? []) as Due[]; let n = 0;
  for (let i = 0; i < all.length; i += 40) {
    const some = all.slice(i, i + 40), ids = [...new Set(some.flatMap(d => [d.a, d.b]))];
    const [{ data: names }, { data: tongues }] = await Promise.all([db.from('profiles').select('id, full_name').in('id', ids), db.from('agent_settings').select('user_id, lang').in('user_id', ids)]);
    const name = (id: string) => first(names?.find(x => x.id === id)?.full_name), lang = (id: string) => tongues?.find(x => x.user_id === id)?.lang ?? null;
    await Promise.all(some.map(async d => {
      try {
        if (await eitherMayBeUnsafe([d.a, d.b])) { await db.from('kiss_calls').update({ hush: true }).eq('a', d.a).eq('b', d.b).eq('day', d.day); return; }
        const say = (to: string, other: string) => { const [title, body] = kissCall(lang(to), name(other) || '…'); return notify(to, body, { pushOnly: true, title, tag: 'kiss', url: '/?tab=kiss' }); };
        // Both at once: whoever's is second would hear the first one's
        const [x, y] = await Promise.all([say(d.a, d.b), say(d.b, d.a)]); if (x || y) n++;
      } catch (e) { console.error('kiss call', String((e as Error)?.message ?? e).slice(0, 120)); }
    }));
  }
  return n;
}

/** One of them has just told Bella about a fight: nothing tells the two of them to kiss today, and the other one isn't told why. Making up is theirs to begin. */
export async function notToday(me: string, them: string | null, tz: string | null): Promise<void> {
  if (!them) return; const d = localDateParts(new Date(), tz ?? 'America/New_York'), [a, b] = [me, them].sort();
  const { error } = await db.from('kiss_calls').upsert({ a, b, day: `${d.y}-${String(d.m).padStart(2, '0')}-${String(d.d).padStart(2, '0')}`, at: new Date().toISOString(), hush: true }, { onConflict: 'a,b,day' }); if (error) console.error('kiss hush', error.message.slice(0, 120));
}
