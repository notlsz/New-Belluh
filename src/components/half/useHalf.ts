// What Home has to say about Other Half: that the other half has come in since, or that friends have decided. Both are only
// known on the device they were made on, so nothing is asked of the server when nothing was made here.
import { useEffect, useState } from 'react';
import { halves, votes } from '../../lib/half/api';
import { doneWaiting, dropVote, myVotes, toldVote, waiting } from '../../lib/half/keep';

export type HalfNews = { kind: 'in'; id: string; key: string } | { kind: 'done'; v: string; names: [string, string]; win: 0 | 1 | null } | null;
export function useHalf(tick: number): [HalfNews, () => void] {
  const [news, setNews] = useState<HalfNews>(null), [again, setAgain] = useState(0);
  useEffect(() => {
    let off = false;
    void (async () => {
      const w = waiting()[0], v = myVotes().find(x => !x.told && Date.now() - x.at > 86_400_000 - 60_000);
      if (w) { const r = await halves.look(w.id); if (r.status === 404) doneWaiting(w.id); else if (r.data?.both) { if (!off) setNews({ kind: 'in', id: w.id, key: w.key }); return; } }
      if (v) { const r = await votes.see(v.v); if (r.status === 404) dropVote(v.v); else if (r.data && !r.data.open) { const [a, b] = r.data.taps; if (!off) setNews({ kind: 'done', v: v.v, names: r.data.names, win: a === b ? null : b > a ? 1 : 0 }); return; } }
      if (!off) setNews(null);
    })();
    return () => { off = true; };
  }, [tick, again]);
  return [news, () => { if (news?.kind === 'done') toldVote(news.v); setNews(null); setAgain(x => x + 1); }];
}
