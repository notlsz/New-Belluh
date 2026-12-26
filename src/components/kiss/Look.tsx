// A kiss off the museum's wall, close up (docs/kiss.md): the same screen it was made on, to be posted, or taken down by either of them.
import React, { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { useI18n, useUi } from '../../i18n';
import words from '../../i18n/ui/kiss';
import Phrased from '../Phrased';
import Print from './Print';
import { BIG, useFound, useSaid } from './said';
import { usePost } from './usePost';
import { band, factsOf, yearsOf } from '../../lib/kiss/kiss';
import type { Tone } from '../../lib/kiss/print';
import type { Hung } from '../../services/kiss';

const Look: React.FC<{ hung: Hung; tones: readonly [Tone, Tone]; names: [string, string] | null; onClose: () => void; onDown: () => void }> = ({ hung, tones, names, onClose, onDown }) => {
  const T = useUi(words), S = useSaid(), found = useFound()(hung.late), { date, f } = useI18n(), years = yearsOf(hung.at, hung.kiss.ms), span = years ? f(T.span, { a: String(years[0]), b: String(years[1]) }) : undefined, post = usePost(), box = useRef<HTMLDivElement>(null), [sure, setSure] = useState(false), facts = factsOf(hung.kiss), when = date(new Date(`${hung.day}T12:00:00`), { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  useEffect(() => { const was = document.body.style.overflow; document.body.style.overflow = 'hidden'; box.current?.focus(); const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); }; window.addEventListener('keydown', key); return () => { document.body.style.overflow = was; window.removeEventListener('keydown', key); }; }, []);
  return (
    <div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label={T.name} data-app data-over data-testid="kiss-look" className="fixed inset-0 z-[125] font-sans text-slate-900 focus:outline-none">
      <section className="kiss is-over" data-at="done" style={{ ['--a' as any]: tones[0].ground, ['--b' as any]: tones[1].ground }}>
        <Print kiss={hung.kiss} tones={tones} at={.51} room={.94} play={1.6} className="absolute inset-0" />
        <button type="button" onClick={onClose} aria-label={T.close} className="word-close"><X size={23} /></button>
        <div className="kiss-top"><h2 className={`${BIG} kiss-secs`}>{S.secs(hung.kiss.ms)}</h2>{facts[0] && <p className={`${BIG} kiss-fact`}><Phrased text={S.fact(facts[0], names)} whole={names ?? []} /></p>}</div>
        <div className="kiss-low"><p className="kiss-long">{span ?? found ?? (facts[1] ? S.fact(facts[1], names) : T.long[band(hung.kiss.ms) - 1])}</p><p className="text-[1.0625rem] font-medium">{when}</p>
          <div className="grid w-full grid-cols-2 gap-2.5"><button type="button" onClick={onClose} className="deck-btn bg-white text-slate-900 hover:bg-slate-50">{T.done}</button><button type="button" disabled={post.busy} onClick={() => void post.go({ kiss: hung.kiss, tones, names, day: hung.day, over: span ?? found ?? undefined })} className="deck-btn bg-slate-900 text-white hover:bg-black" data-testid="post">{post.busy ? T.posting : post.note ?? T.post}</button></div>
          <div className="flex flex-wrap justify-center gap-x-6"><button type="button" disabled={post.busy} onClick={() => void post.go({ kiss: hung.kiss, tones, names, day: hung.day, over: span ?? found ?? undefined, clip: true })} className="word-link">{T.clip}</button><button type="button" onClick={() => (sure ? onDown() : setSure(true))} className="word-link" data-testid="kiss-down">{sure ? T.sure : T.down}</button></div></div>
      </section>
    </div>
  );
};
export default Look;
