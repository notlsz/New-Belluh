// The book on a big screen, for a room full of people (docs/day.md, "The room"): the question, a code to scan, and everybody who's said theirs. Then all of them stand up, the number climbs,
// whoever it passes sits down, and two are left. DJs have done this at weddings for years, by asking; the longest married couple is who the newlyweds want to hear from. No sound: the
// music is somebody else's.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { X } from 'lucide-react';
import Burst from '../Burst';
import Code from '../Code';
import { useBook } from './useBook';
import { ems } from '../../lib/ems';
import { calm } from '../../lib/useSeen';
import { addressHere, webOrigin } from '../../lib/address';
import { between, daysOf, eveOf, longest, namesOf, numberAt, standing, type Entry } from '../../lib/day/book';
import { bookLink, type Book } from '../../lib/day/link';
import { TONES, type Tone } from '../../lib/deck';
import { trackEvent } from '../../services/analytics';
import type { DayBookWords } from '../../i18n/ui/dayBook';
import type { Say } from './useSay';

const FLOOR: Tone[] = ['butter', 'mint', 'sky', 'lilac', 'rose', 'peach'];
/** Names on a wall, as large as so many of them can be */
const Wall: React.FC<{ all: Entry[]; gone?: Set<number>; few?: boolean }> = ({ all, gone, few }) => { const n = all.length, size = n <= 6 ? 7.4 : n <= 14 ? 5.6 : n <= 30 ? 4.2 : n <= 60 ? 3.1 : n <= 110 ? 2.4 : 1.8; return <ul className="room-wall" style={{ ['--px' as any]: `min(${size}cqw, ${(size * 1.5).toFixed(1)}cqh)` }} data-few={few ? '' : undefined}>{all.map(e => <li key={e.n} className="font-display" data-gone={gone?.has(e.n) ? '' : undefined}>{namesOf(e.who)}</li>)}</ul>; };

export const RoomView: React.FC<{ say: Say; B: DayBookWords; b: Book; all: Entry[]; /** Goes round by itself, to show how it is (src/pages/Wedding.tsx) */ show?: boolean; onClose?: () => void }> = ({ say, B, b, all: raw, show, onClose }) => {
  const { W, f } = say, [day1, setDay1] = useState(() => new Date().toDateString()), all = useMemo(() => raw.map(e => ({ ...e, days: daysOf(e.who) })), [raw, day1]);
  const box = useRef<HTMLDivElement>(null), seen = useRef<Set<number> | null>(null), line = useRef<Entry[]>([]), [up, setUp] = useState<Entry | null>(null), [mode, setMode] = useState<'in' | 'up' | 'run' | 'last'>(show ? 'up' : 'in'), [ms, setMs] = useState(0), [turn, setTurn] = useState(false), game = useMemo(() => standing(all), [mode === 'in' || mode === 'last' ? all : null, mode]), url = bookLink(webOrigin(), '/day', b), at = mode === 'run' ? numberAt(ms, game) : mode === 'last' ? game.last[0]?.days ?? 1 : 1, gone = useMemo(() => new Set(mode === 'run' ? game.falls.filter(x => ms >= x.at).map(x => x.n) : mode === 'last' ? game.falls.map(x => x.n) : []), [mode, ms, game]);
  // Midnight comes round for all of them at once
  useEffect(() => { const now = new Date(), t = setTimeout(() => { setDay1(new Date().toDateString()); setTurn(true); setTimeout(() => setTurn(false), eveOf(new Date()).at === 0 ? 26_000 : 9000); }, +new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1) - +now + 400); return () => clearTimeout(t); }, [day1]);
  // On New Year's Eve everybody is looking at a screen at midnight, so it may as well be this one: ten seconds, the year, and then a day more for all of them
  const [eve, setEve] = useState<number | null>(null); useEffect(() => { if (show) return; let t = 0; const look = () => { const e = eveOf(new Date()); setEve(e.at); t = window.setTimeout(look, e.next + 4); }; look(); return () => clearTimeout(t); }, [show]);
  // Whoever's just written stands there for a moment, in letters a metre high
  useEffect(() => { if (show) return; if (!seen.current) { if (raw.length || day1) seen.current = new Set(raw.map(e => e.n)); return; } const fresh = raw.filter(e => !seen.current!.has(e.n)); for (const e of raw) seen.current.add(e.n); if (fresh.length) { line.current.push(...fresh); setUp(u => u ?? line.current.shift() ?? null); } }, [raw]);
  useEffect(() => { if (!up) return; const t = window.setTimeout(() => setUp(line.current.shift() ?? null), line.current.length > 6 ? 1400 : 3400); return () => clearTimeout(t); }, [up?.n]);
  useEffect(() => { if (mode === 'up') { setMs(0); const t = setTimeout(() => setMode('run'), show ? 1800 : 5200); return () => clearTimeout(t); } if (mode === 'last' && show) { const t = setTimeout(() => setMode('up'), 6400); return () => clearTimeout(t); } if (mode !== 'run') return; if (calm() || !game.last.length) { setMode('last'); return; } let run = 0; const from = performance.now(), step = (t: number) => { const p = t - from; setMs(p); if (p < game.ms) run = requestAnimationFrame(step); else setMode('last'); }; run = requestAnimationFrame(step); return () => cancelAnimationFrame(run); }, [mode]);
  const go = () => { trackEvent('day_room', { n: all.length }); setMode('up'); }, sum = between(all), said = say.day(at), bg = TONES[mode === 'in' ? 'butter' : mode === 'last' ? 'rose' : FLOOR[Math.floor((gone.size / Math.max(1, game.falls.length)) * (FLOOR.length - 1))]].bg, can = game.falls.length + game.last.length > 1;
  return <div ref={box} className="room" data-at={mode} data-testid="room" style={{ background: bg }}>
    {onClose && <button type="button" onClick={onClose} aria-label={B.close} className="absolute z-20 top-4 end-4 w-12 h-12 flex items-center justify-center hover:opacity-65"><X size={26} /></button>}
    {mode === 'in' ? <div className="room-in"><div className="room-ask"><h1 className="font-display">{W.ask}</h1><p>{f(B.card, { names: `${b.a} & ${b.b}` })}</p><div className="room-code"><Code url={url} /><span>{addressHere('/day')}</span></div></div>
        <div className="room-side"><Wall all={longest(all).slice(0, 160)} />{sum > 0 && <p className="room-sum font-display" data-testid="room-sum">{turn ? B.midnight : f(B.room, { days: say.days(sum) })}</p>}{can && <button type="button" onClick={go} className="room-go" data-testid="room-go">{B.go}</button>}</div></div>
      : mode === 'up' ? <div className="room-up"><h1 className="font-display">{B.up}</h1><p>{B.down}</p></div>
      : mode === 'run' ? <div className="room-run"><p className="room-n font-display" style={{ ['--ems' as any]: ems(say.day(game.last[0]?.days ?? 1)).toFixed(2) }} data-testid="room-n">{said}</p><Wall all={[...all].filter(e => e.days && !e.who.u).sort((x, y) => x.n - y.n)} gone={gone} /></div>
      : <div className="room-last" data-testid="room-last">{!calm() && <Burst within emoji={['🎉', '💐', '✨', '🥂']} n={show ? 26 : 90} />}<h1 className="font-display" style={{ ['--ems' as any]: Math.max(4, ...game.last.map(e => ems(namesOf(e.who)))).toFixed(2) }}>{game.last.map(e => <span key={e.n} className="block">{namesOf(e.who)}</span>)}</h1><p className="room-n font-display" style={{ ['--ems' as any]: ems(said).toFixed(2) }}>{said}</p><p>{B.last} {B.how}</p>{!show && <button type="button" onClick={() => setMode('in')} className="room-go" data-testid="room-again">{f(B.room, { days: say.days(sum) })}</button>}</div>}
    {eve !== null && <div key={`eve${eve}`} className="room-new is-eve" style={{ background: TONES[FLOOR[eve % FLOOR.length]].bg }} data-testid="room-eve" aria-live="assertive">{eve === 0 && !calm() && <Burst within emoji={['🎉', '✨', '🥂', '💐']} n={90} />}<p className="font-display" style={{ ['--ems' as any]: Math.max(1.6, ems(eve ? say.num(eve) : say.year(new Date()))).toFixed(2) }}>{eve ? say.num(eve) : say.year(new Date())}</p></div>}
    {up && mode === 'in' && <div key={up.n} className="room-new" style={{ background: TONES[FLOOR[up.n % FLOOR.length]].bg }} data-testid="room-new"><p className="font-display" style={{ ['--ems' as any]: Math.max(4, ems(namesOf(up.who))).toFixed(2) }}>{namesOf(up.who)}</p>{up.days && <p className="room-n font-display" style={{ ['--ems' as any]: ems(say.day(up.days)).toFixed(2) }}>{say.day(up.days)}</p>}</div>}
  </div>;
};

const Room: React.FC<{ say: Say; B: DayBookWords; b: Book; onClose: () => void }> = ({ say, B, b, onClose }) => {
  const { all } = useBook(b, true), box = useRef<HTMLDivElement>(null);
  useEffect(() => { void box.current?.requestFullscreen?.().catch(() => {}); const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); }; window.addEventListener('keydown', key); const w = document.body.style.overflow; document.body.style.overflow = 'hidden'; let lock: any = null; void (navigator as any).wakeLock?.request?.('screen').then((l: any) => { lock = l; }).catch(() => {}); return () => { window.removeEventListener('keydown', key); document.body.style.overflow = w; void lock?.release?.(); if (document.fullscreenElement) void document.exitFullscreen().catch(() => {}); }; }, []);
  return <div ref={box} role="dialog" aria-modal="true" aria-label={B.screen} className="room-over">{all && <RoomView say={say} B={B} b={b} all={all} onClose={onClose} />}</div>;
};
export default Room;
