// Paying up in a game of Don't say it that isn't kept in Belluh (docs/kiss.md): one kiss, and every second of it pays one of what each of them owes.
import React, { useRef, useState } from 'react';
import { useI18n, useUi } from '../../i18n';
import words from '../../i18n/ui/kiss';
import Stage from './Stage';
import { usePost } from './usePost';
import { useSong } from './useSong';
import { keep, newId } from '../../lib/kiss/keep';
import { mayHear } from '../../lib/kiss/ear';
import { whole, write } from '../../lib/kiss/kiss';
import { toneOf } from '../../lib/kiss/print';
import { dayIn, zone } from '../../lib/word/day';
import { Emoji } from '../../lib/emoji3d';
import { trackEvent } from '../../services/analytics';

const Pay: React.FC<{ colors: [string, string]; names: [string, string]; owed: [string[], string[]]; onPaid: (ids: string[]) => void; onClose: () => void }> = ({ colors, names, owed, onPaid, onClose }) => {
  const T = useUi(words), { f, num } = useI18n(), post = usePost(), song = useSong('', null), [paid, setPaid] = useState(0), tones = useRef([toneOf(colors[0]), toneOf(colors[1])] as const).current, tag = (n: number) => (n ? <span className="kiss-owes"><Emoji e="💋" size="1.5em" now /><b>×{num(n)}</b></span> : null);
  return (
    <div role="dialog" aria-modal="true" aria-label={T.name} data-app data-over data-testid="pay" className="fixed inset-0 z-[125] font-sans text-slate-900">
      <Stage className="is-over" h1={false} onClose={onClose} tones={tones} names={names} tags={[tag(owed[0].length), tag(owed[1].length)]} act="kiss" score={song.score} first={{ now: !mayHear(), head: T.open[0], sub: T.openB, go: T.openGo }} onDone={k => { song.add(k); const n = whole(k.ms), ids = [...owed[0].slice(0, n), ...owed[1].slice(0, n)]; keep({ id: newId(), at: Date.now(), day: dayIn(zone()), line: write(k) }); setPaid(ids.length); onPaid(ids); trackEvent('kiss_done', { s: Math.floor(k.ms / 1000), act: k.act, from: 'game' }); }}>
        {(k, _again, played, hear) => <><p className="text-[1.0625rem] font-medium" data-testid="paid-for">{f(paid === 1 ? T.paid1 : T.paidN, { n: num(paid) })}</p><div className="grid w-full grid-cols-2 gap-2.5"><button type="button" disabled={!!post.busy} onClick={() => void post.go({ kiss: k, played, tones, names, day: dayIn(zone()) })} className="deck-btn bg-white text-slate-900 hover:bg-slate-50" data-testid="post">{post.label}</button><button type="button" onClick={onClose} className="deck-btn bg-slate-900 text-white hover:bg-black" data-testid="pay-done">{T.done}</button></div>{hear}</>}
      </Stage>
    </div>
  );
};
export default Pay;
