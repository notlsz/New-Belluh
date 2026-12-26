// Things you two said (docs/dont-say-it.md): every slip, word for word, newest first. It's the journal nobody had to write: a year of it is how the two
// of them talk.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { useI18n, useUi } from '../../i18n';
import words from '../../i18n/ui/word';
import Phrased from '../Phrased';
import { BIG, DARK, Quote } from './Slips';
import { ground } from '../../lib/deck';
import { Emoji } from '../../lib/emoji3d';
import type { One } from '../../lib/draw/who';
import { ours, type OurSlip } from '../../services/word';

const PAGE = 200;
const Lines: React.FC<{ me: One; them: One | null; /** Straight to one day */ at?: string; onClose: () => void }> = ({ me, them, at, onClose }) => {
  const T = useUi(words), { num, date } = useI18n(), box = useRef<HTMLDivElement>(null), end = useRef<HTMLDivElement>(null), [all, setAll] = useState<OurSlip[] | null>(null), [done, setDone] = useState(false), [lost, setLost] = useState(false), busy = useRef(false);
  const load = async (before: number | null) => { if (busy.current) return; busy.current = true; const r = await ours.all(them?.id ?? null, before, PAGE); busy.current = false; if (!r) { setLost(true); return; } setLost(false); setAll(o => [...(before ? o ?? [] : []), ...r]); setDone(r.length < PAGE); };
  useEffect(() => { void load(null); box.current?.focus(); }, []);
  useEffect(() => { const el = end.current; if (!el || done || !all?.length) return; const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) void load(all[all.length - 1].at); }, { root: box.current, rootMargin: '800px 0px' }); io.observe(el); return () => io.disconnect(); }, [all, done]);
  useEffect(() => { if (at && all?.length) box.current?.querySelector(`[data-day="${at}"]`)?.scrollIntoView({ block: 'start' }); }, [!!all?.length]);
  /** The one that has cost the most, once there's something to compare */
  const dear = useMemo(() => { const n = new Map<string, number>(); for (const s of all ?? []) n.set(s.word, (n.get(s.word) ?? 0) + 1); const [w, c] = [...n].sort((a, b) => b[1] - a[1])[0] ?? ['', 0]; return c > 2 && n.size > 1 ? { w, c } : null; }, [all]);
  const days = useMemo(() => { const m = new Map<string, OurSlip[]>(); for (const s of all ?? []) m.set(s.day, [...(m.get(s.day) ?? []), s]); return [...m]; }, [all]);
  return (
    <div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label={T.linesT} data-app data-testid="lines" data-n={all?.length ?? -1} className="word-over is-scroll text-slate-900" style={{ background: ground('butter') }}>
      <button type="button" onClick={onClose} aria-label={T.close} className="word-close !fixed z-10"><X size={23} /></button>
      <div className="word-sheet lines-sheet">
        <h1 className={`${BIG} text-[clamp(2.6rem,12vw,5rem)]`}><Phrased text={all && !all.length ? T.linesNone : T.linesT} /></h1>
        {dear && <p className="lines-dear" data-testid="dearest"><span>{T.dearest}</span><b className="font-display">{dear.w}</b><span className="inline-flex items-center gap-1.5 text-[1.3rem] font-semibold"><Emoji e="💋" size={28} now />×{num(dear.c)}</span></p>}
        {days.map(([d, list]) => <section key={d} data-day={d} className="lines-day"><h2>{date(new Date(`${d}T12:00:00`), { weekday: 'long', month: 'long', day: 'numeric', ...(d.slice(0, 4) !== String(new Date().getFullYear()) ? { year: 'numeric' } : {}) })}</h2>
          <ul className="word-lines !mt-2.5">{list.map(s => <li key={s.id} data-testid="said-line"><p className="font-display lines-said"><Quote text={s.quote} word={s.word} /></p><p className="word-who">{s.me ? me.name : them?.name ?? ''}</p></li>)}</ul></section>)}
        {lost && <button type="button" onClick={() => void load(all?.length ? all[all.length - 1].at : null)} className={`${DARK} mt-8`}>{T.retry}</button>}
        <div ref={end} className="h-px" />
      </div>
    </div>
  );
};
export default Lines;
