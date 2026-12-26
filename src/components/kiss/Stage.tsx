// The kiss (docs/kiss.md): the screen split between the two of them, a heart of two thumbs in the middle, and nothing to look at once their eyes are shut.
// Both thumbs down starts it, the first one up ends it. What it drew is what's left on the screen, and exactly what goes out when it's posted.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { useI18n, useUi } from '../../i18n';
import words from '../../i18n/ui/kiss';
import Phrased from '../Phrased';
import Heart from './Heart';
import { BIG, Said, useSaid } from './said';
import { ACTS, band, factsOf, LEAST, type Act, type Kiss, type Side } from '../../lib/kiss/kiss';
import { Hold } from '../../lib/kiss/hold';
import { paint, seedOf, type Tone } from '../../lib/kiss/print';
import { began, beat, over, wake } from '../../lib/kiss/beat';
import { calm } from '../../lib/useSeen';

export type At = 'ready' | 'one' | 'on' | 'done';
/** Where the heart stands and how large it gets: it begins just as wide as the one that waited, which styles.css gives its size (--hw), and grows from there */
const AT = .51, ROOM = .64, FULL = .94, wide = (b: HTMLElement) => b.querySelector('.kiss-heart')?.getBoundingClientRect().width || b.clientWidth * ROOM, tallOf = (b: HTMLElement) => (wide(b) * (FULL / ROOM)) / (1.32 * (b.clientHeight || 1));

const Stage: React.FC<{
  nav?: React.ReactNode; onClose?: () => void; tones: readonly [Tone, Tone]; /** Whose thumb is left and whose is right, once it's known */ names: readonly [string, string] | null; /** Under each name: what they owe */ tags?: readonly [React.ReactNode, React.ReactNode]; act: Act; onAct?: (a: Act) => void;
  /** In place of what it asks */ head?: string; sub?: string; /** Under the heart until it starts */ low?: React.ReactNode; onAt?: (at: At) => void; /** Long enough to be one */ onDone?: (k: Kiss) => void;
  /** Under what came of it */ children?: (k: Kiss, again: () => void) => React.ReactNode; /** Something that can only be said about this one, before anything else */ note?: string | null; /** The page's own heading, or a screen's */ h1?: boolean; className?: string;
}> = ({ nav, onClose, tones, names, tags, act, onAct, head, sub, low, onAt, onDone, children, note, h1 = true, className = '' }) => {
  const T = useUi(words), S = useSaid(), { f } = useI18n(), box = useRef<HTMLElement>(null), cv = useRef<HTMLCanvasElement>(null), count = useRef<HTMLParagraphElement>(null), hold = useRef(new Hold(act)), run = useRef(0), sec = useRef(0);
  const [at, setAt] = useState<At>('ready'), [there, setThere] = useState<Side | null>(null), [short, setShort] = useState(false), [res, setRes] = useState<Kiss | null>(null), tapped = useRef(false), look = useRef(tones); look.current = tones;
  const go = (a: At) => { setAt(a); onAt?.(a); };
  /** The canvas is as large as the screen it's on, and as sharp as is worth it */
  const sheet = () => { const c = cv.current, b = box.current; if (!c || !b) return null; const w = b.clientWidth, h = b.clientHeight, k = Math.min(2.5, window.devicePixelRatio || 1); if (c.width !== Math.round(w * k) || c.height !== Math.round(h * k)) { c.width = Math.round(w * k); c.height = Math.round(h * k); } const x = c.getContext('2d')!; x.setTransform(k, 0, 0, k, 0, 0); return { x, w, h, tall: tallOf(b) }; };
  const draw = useCallback((k: Kiss, t: number, b = 0) => { const s = sheet(); if (s) paint(s.x, k, seedOf(k), { w: s.w, h: s.h, at: AT, room: ROOM, full: FULL, tall: s.tall, tones: look.current }, t, { beat: b }); }, []);
  const frame = useCallback(() => {
    const h = hold.current, now = performance.now(), phase = h.tick(now);
    if (phase === 'both') { const k = h.sofar(now), s = k.ms / 1000, n = Math.floor(s); if (n > sec.current) { sec.current = n; beat(); } draw(k, s, calm() || n < 1 ? 0 : Math.exp(-(s - n) * 7)); if (count.current) count.current.textContent = s >= 1 ? S.count(s) : '\u00a0'; run.current = requestAnimationFrame(frame); return; }
    if (phase === 'done' && h.result) { const k = h.result; hold.current = new Hold(act); if (k.ms < LEAST) { setShort(true); setThere(null); go('ready'); return; } draw(k, k.ms / 1000); over(); setRes(k); go('done'); onDone?.(k); }
  }, [act, draw, onDone]);
  const ask = () => { cancelAnimationFrame(run.current); run.current = requestAnimationFrame(frame); };
  /** What just came down or went up */
  const see = () => { const h = hold.current; if (h.phase === 'both' && at !== 'on') { sec.current = 0; setShort(false); began(); try { void (navigator as any).wakeLock?.request('screen').catch(() => {}); } catch { /* it stays on while it's touched */ } go('on'); ask(); } else if (h.phase === 'one') { setThere(h.alone); if (at !== 'one') go('one'); } else if (h.phase === 'none' && at === 'one') { setThere(null); go('ready'); } };
  const unit = () => { const b = box.current; return b ? wide(b) * .42 : 90; };
  const press = (e: React.PointerEvent) => { if (at === 'done' || (e.pointerType === 'mouse' && e.button !== 0)) return; const b = box.current!.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; e.preventDefault(); hold.current.act = act; hold.current.unit = unit(); if (!hold.current.press(e.pointerId, x < b.width / 2 ? 0 : 1, x, y, performance.now())) return; try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* gone already */ } see(); };
  const move = (e: React.PointerEvent) => { const b = box.current!.getBoundingClientRect(); hold.current.move(e.pointerId, e.clientX - b.left, e.clientY - b.top, performance.now()); };
  const lift = (e: React.PointerEvent) => { wake(); hold.current.lift(e.pointerId, performance.now()); if (at === 'on') ask(); see(); };
  // On a computer two fingers can't be on one mouse: a key each, F and J, the two that have a bump on them
  useEffect(() => {
    const b = box.current; if (!b) return; const key = (e: KeyboardEvent) => (e.code === 'KeyF' ? 0 : e.code === 'KeyJ' ? 1 : null), busy = (e: KeyboardEvent) => { const t = e.target as HTMLElement | null; return e.metaKey || e.ctrlKey || e.altKey || !!t?.closest?.('input, textarea, select, [contenteditable=true]') || Array.from(document.querySelectorAll('[role=dialog]')).some(d => !d.contains(b) && !b.contains(d)); };
    const down = (e: KeyboardEvent) => { const s = key(e); if (s === null || e.repeat || at === 'done' || busy(e)) return; const r = b.getBoundingClientRect(); if (r.bottom < innerHeight * .4 || r.top > innerHeight * .6) return; e.preventDefault(); wake(); hold.current.act = act; if (hold.current.press(-10 - s, s, 0, 0, performance.now())) see(); };
    const up = (e: KeyboardEvent) => { const s = key(e); if (s === null) return; hold.current.lift(-10 - s, performance.now()); if (at === 'on') ask(); see(); };
    const stop = (e: Event) => e.preventDefault(); window.addEventListener('keydown', down); window.addEventListener('keyup', up); b.addEventListener('gesturestart', stop); return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); b.removeEventListener('gesturestart', stop); };
  });
  useEffect(() => { const b = box.current; if (!b || !res) return; const ro = new ResizeObserver(() => draw(res, res.ms / 1000)); ro.observe(b); return () => ro.disconnect(); }, [res, draw, tones[0].ink, tones[1].ink]);
  // Somebody rang, or switched to another app: it ended there
  useEffect(() => { const away = () => { if (document.hidden && hold.current.phase === 'both') { hold.current.stop(performance.now()); ask(); } }; document.addEventListener('visibilitychange', away); return () => { document.removeEventListener('visibilitychange', away); cancelAnimationFrame(run.current); }; }, []);
  const again = () => { setRes(null); setThere(null); setShort(false); tapped.current = false; go('ready'); };
  const start = () => { wake(); tapped.current = true; hold.current.act = act; hold.current.start(performance.now()); see(); }, stop = () => { hold.current.stop(performance.now()); ask(); };
  const facts = res ? factsOf(res) : [], H = h1 ? 'h1' : 'h2', i = ACTS.indexOf(act), left = there === 0 ? 1 : 0;
  return (
    <section ref={box} className={`kiss ${className}`} data-testid="kiss" data-at={at} style={{ ['--a' as any]: tones[0].ground, ['--b' as any]: tones[1].ground }} onContextMenu={e => { if (!(e.target as HTMLElement).closest('input')) e.preventDefault(); }}>
      <Heart tones={tones} there={there} />
      <canvas ref={cv} className="kiss-paper" aria-hidden="true" />
      <div className="kiss-zone" onPointerDown={press} onPointerMove={move} onPointerUp={lift} onPointerCancel={lift} data-testid="kiss-zone" />
      {nav && <div className="kiss-nav">{nav}</div>}{onClose && at !== 'on' && <button type="button" onClick={onClose} aria-label={T.close} className="word-close" data-testid="kiss-close"><X size={23} /></button>}
      <div className="kiss-top" aria-live="polite">
        {at === 'done' && res ? <><H className={`${BIG} kiss-secs`} data-testid="kiss-secs">{S.secs(res.ms)}</H>{facts[0] && <p className={`${BIG} kiss-fact`} data-testid="kiss-fact"><Phrased text={S.fact(facts[0], names)} whole={names ? [...names] : []} /></p>}</>
          : at === 'on' ? <><p className={`${BIG} kiss-go`}>{T.go[i]}</p><p ref={count} className="kiss-count font-display" aria-hidden="true" data-testid="kiss-count">{'\u00a0'}</p></>
          : <><H className={`${BIG} kiss-ask`}><Said text={at === 'one' ? (names ? f(T.waits, { name: names[left] }) : T.next) : head ?? T.ask[i]} whole={names ? [...names] : []} /></H><p className="kiss-sub">{short ? T.tap : sub ?? T.askB}</p></>}
      </div>
      {names && <div className="kiss-names" dir="ltr">{([0, 1] as const).map(s => <div key={s}><p className="font-display">{names[s]}</p>{tags?.[s]}</div>)}</div>}
      <div className="kiss-low">
        {at === 'done' && res ? <><p className="kiss-long" data-testid="kiss-long">{note ?? (facts[1] && names?.every(Boolean) ? S.fact(facts[1], names) : T.long[band(res.ms) - 1])}</p>{children?.(res, again)}</>
          : at === 'on' ? <><p className="kiss-shut">{T.shut}</p>{tapped.current && <button type="button" onClick={stop} className="deck-btn w-full bg-slate-900 text-white" data-testid="kiss-stop">{T.stop}</button>}</>
          : <>{low}{onAct && <div className="kiss-acts" role="radiogroup" aria-label={T.act}>{ACTS.map((a, j) => <button key={a} type="button" role="radio" aria-checked={a === act} onClick={() => onAct(a)} data-testid={`act-${a}`}>{T.acts[j]}</button>)}</div>}<p className="kiss-keys">{T.keys}</p><button type="button" onClick={start} className="word-link" data-testid="kiss-start">{T.start}</button></>}
      </div>
    </section>
  );
};
export default Stage;
