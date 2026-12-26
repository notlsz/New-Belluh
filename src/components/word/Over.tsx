// Midnight. The word may be said again, and that's the moment for it; who said it how often; what's still owed. Then it's on to the next one.
import React, { useEffect } from 'react';
import { useI18n, useUi } from '../../i18n';
import words from '../../i18n/ui/word';
import Phrased from '../Phrased';
import Burst from '../Burst';
import Said from './Said';
import HeapView from './HeapView';
import { BIG, DARK, WHITE } from './Slips';
import { usePost } from './usePost';
import { buzz } from '../../lib/buzz';
import { colorOf } from '../../lib/word/day';
import { ranked, said, type Table } from '../../lib/word/table';

/** On December 31 everybody says it at once */
export const newYear = (day: string): boolean => day.slice(5) === '12-31';
const Over: React.FC<{ table: Table; day: string; word: string; pic: string; onNext: () => void; /** For two who aren't in Belluh yet */ keep?: { onKeep: () => void } | null }> = ({ table, day, word, pic, onNext, keep }) => {
  const T = useUi(words), { f, num } = useI18n(), rows = ranked(table, day), post = usePost(), ny = newYear(day), all = rows.reduce((a, r) => a + r.n, 0), line = (r: { seat: { name: string }; n: number }) => (r.n ? f(r.n === 1 ? T.r1 : T.rN, { name: r.seat.name, n: num(r.n) }) : f(T.r0, { name: r.seat.name }));
  useEffect(() => { buzz([30, 60, 30, 60, 120]); }, []);
  return (
    <div className="over" style={{ background: colorOf(day) }} data-testid="over" data-day={day}>
      <Burst emoji={ny ? ['🎉', '✨', '🎆', '🥂'] : all ? [pic, pic, '✨'] : ['✨', '😇']} n={ny ? 130 : 46} />
      <div className="over-in">
        <h1 className={`${BIG} text-center ${ny ? 'text-[clamp(2.8rem,13vw,8rem)]' : 'text-[clamp(1.7rem,7.4vw,2.8rem)]'}`}><Phrased text={ny ? T.newYear : T.free} /></h1>
        {!ny && <div className="over-word"><Said word={word} pop /></div>}
        <div className="over-heap">{all > 0 && <HeapView ids={table.seats.flatMap(s => said(table, s.n, day).map(x => x.k))} pic={pic} label={String(all)} />}</div>
        <ul className="over-rows">{rows.slice(0, 8).map(r => <li key={r.seat.n} className="font-display" data-testid="over-row"><Phrased text={line(r)} whole={[r.seat.name]} /></li>)}</ul>
        <div className="over-do">
          {keep && table.two && <div className="mb-1 text-center"><p className="font-display text-[1.6rem] leading-[1.08] [text-wrap:balance]">{T.keepT}</p><p className="mt-1.5 text-[16px] leading-snug text-slate-800 [text-wrap:balance]">{T.keepB}</p></div>}
          {keep && table.two && <button type="button" onClick={keep.onKeep} className={DARK} data-testid="keep-ours">{T.keepGo}</button>}
          <div className="grid grid-cols-2 gap-2.5"><button type="button" onClick={() => void post.go({ day, word, pic, rows: rows.map(r => ({ name: r.seat.name, n: r.n })) })} disabled={post.busy} className={WHITE} data-testid="post">{post.busy ? T.posting : post.note ?? T.post}</button><button type="button" onClick={onNext} className={keep && table.two ? WHITE : DARK} data-testid="next-word">{T.next}</button></div>
        </div>
      </div>
    </div>
  );
};
export default Over;
