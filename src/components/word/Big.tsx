// The big screen at a party (docs/dont-say-it.md): the word for everybody to see and nobody to read out, a code to scan, who's ahead, and a name in
// letters a metre high whenever somebody slips. At midnight it says what everybody's shouting.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { useI18n, useUi } from '../../i18n';
import words from '../../i18n/ui/word';
import Phrased from '../Phrased';
import Burst from '../Burst';
import Said, { Clock, Last } from './Said';
import { Stripes } from './Board';
import { Quote } from './Slips';
import { newYear } from './Over';
import { Big as Pic } from '../../lib/emoji3d';
import { qrMatrix, qrPath } from '../../lib/qr';
import { colorOf, endOf, type Entry } from '../../lib/word/day';
import { counts, ranked, seatOf, type Slip, type Table } from '../../lib/word/table';

/** What a game show does when somebody's wrong. Only here, where somebody asked for it. */
function buzzer(): void { try { const A = window.AudioContext ?? (window as any).webkitAudioContext, a = new A(), g = a.createGain(), t = a.currentTime; g.connect(a.destination); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.22, t + .015); g.gain.setValueAtTime(.22, t + .42); g.gain.exponentialRampToValueAtTime(.0001, t + .6); for (const h of [98, 103.8]) { const o = a.createOscillator(); o.type = 'sawtooth'; o.frequency.value = h; o.connect(g); o.start(t); o.stop(t + .62); } setTimeout(() => void a.close(), 900); } catch { /* it's silent */ } }
export const Code: React.FC<{ url: string; className?: string }> = ({ url, className = '' }) => { const q = useMemo(() => { const m = qrMatrix(url); return m ? qrPath(m) : null; }, [url]); return q && <svg viewBox={`0 0 ${q.size} ${q.size}`} className={className} role="img" aria-label={url} shapeRendering="crispEdges"><rect width={q.size} height={q.size} rx="2" fill="#fff" /><path d={q.d} fill="#0b0b0c" /></svg>; };

const Big: React.FC<{ table: Table; day: string | null; entry: Entry | null; pic: string; url: string | null; now: () => number; onClose: () => void }> = ({ table, day, entry, pic, url, now, onClose }) => {
  const T = useUi(words), { f } = useI18n(), box = useRef<HTMLDivElement>(null), seen = useRef(new Set(table.slips.map(s => s.k))), line = useRef<Slip[]>([]), [up, setUp] = useState<Slip | null>(null), [over, setOver] = useState<string | null>(null), was = useRef(day), shown = over ?? day;
  useEffect(() => { void box.current?.requestFullscreen?.().catch(() => {}); const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); }; window.addEventListener('keydown', key); const w = document.body.style.overflow; document.body.style.overflow = 'hidden'; let lock: any = null; void (navigator as any).wakeLock?.request?.('screen').then((l: any) => { lock = l; }).catch(() => {}); return () => { window.removeEventListener('keydown', key); document.body.style.overflow = w; void lock?.release?.(); if (document.fullscreenElement) void document.exitFullscreen().catch(() => {}); }; }, []);
  // Midnight stays up until somebody closes it
  useEffect(() => { if (was.current && day && day !== was.current) setOver(was.current); was.current = day; }, [day]);
  useEffect(() => { const fresh = table.slips.filter(s => !seen.current.has(s.k) && counts(s) && !s.k.startsWith('~')); for (const s of table.slips) seen.current.add(s.k); if (fresh.length) { line.current.push(...fresh); setUp(u => u ?? line.current.shift() ?? null); } }, [table.slips]);
  // What was said may only be written down a few seconds after somebody was caught: it's shown as soon as it's there
  const now1 = up ? table.slips.find(s => s.k === up.k) ?? up : null; useEffect(() => { if (!up) return; buzzer(); const t = window.setTimeout(() => setUp(line.current.shift() ?? null), 6500); return () => clearTimeout(t); }, [up?.k]);
  const rows = shown ? ranked(table, shown) : table.seats.map(seat => ({ seat, n: 0 })), word = entry?.[0] ?? '';
  return (
    <div ref={box} role="dialog" aria-modal="true" aria-label={T.big} data-app data-testid="big" className="big" style={{ background: over ? '#0b0b0c' : colorOf(shown ?? table.from) }}>
      <button type="button" onClick={onClose} aria-label={T.close} className={`absolute z-20 top-4 right-4 w-12 h-12 flex items-center justify-center hover:opacity-65 ${over ? 'text-white' : ''}`}><X size={26} /></button>
      {over ? <div className="big-over text-white" data-testid="big-over"><Burst emoji={['🎉', '✨', '🎆', '🥂']} n={160} /><h1 className="font-display"><Phrased text={newYear(over) ? T.newYear : T.free} /></h1></div> : (
        <div className="big-in">
          <div className="big-word"><Said word={word || '…'} most={900} before={<p className="big-until">{T.until}</p>} after={entry && <p className="big-line">{entry[1]}</p>} /><p className="big-clock font-display">{shown && <Clock end={endOf(shown, table.tz)} now={now} bare />}</p></div>
          <div className="big-side">{url && <div className="big-code"><Code url={url} /><p>{T.scan}</p></div>}<div className="big-rows"><Stripes rows={rows.slice(0, 9)} me={null} pic={pic} big bg={colorOf(shown ?? table.from)} /></div></div>
        </div>
      )}
      {shown && !over && <Last end={endOf(shown, table.tz)} now={now} />}
      {now1 && !over && <div key={now1.k} className="big-up" data-testid="big-up"><Pic e={pic} className="big-pic" /><p className="font-display">{f(T.said, { name: seatOf(table, now1.who)?.name ?? '' })}</p>{now1.quote && <p className="big-quote font-display"><Quote text={now1.quote} word={word} /></p>}</div>}
    </div>
  );
};
export default Big;
