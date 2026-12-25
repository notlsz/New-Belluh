// The ten seconds (docs/draw-me.md). The clock starts with the first touch and the room fills up with color until there's none left; then the pen
// stops, wherever it is. On some days there's a catch.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { useI18n, useUi } from '../../i18n';
import words from '../../i18n/ui/draw';
import { Big } from '../../lib/emoji3d';
import { buzz } from '../../lib/buzz';
import { INKS, PAPER, penFor, timeFor, type Drawing, type Line, type Rule } from '../../lib/draw/ink';
import { paintLine, sheet } from '../../lib/draw/paint';

const long = (ls: Line[]) => ls.reduce((n, l) => n + l.pts.reduce((m, p, i) => m + (i ? Math.hypot(p[0] - l.pts[i - 1][0], p[1] - l.pts[i - 1][1]) : 0), 0), 0);
export const TURN = 200;

const Easel: React.FC<{ title: string; sub?: string; rule?: Rule; /** The room, what it fills up with, and the paper */ colors: { bg: string; deep: string; paper: string }; onDone: (d: Drawing) => void; onClose: () => void }> = ({ title, sub, rule = 'plain', colors, onDone, onClose }) => {
  const T = useUi(words), { num } = useI18n(), [state, setState] = useState<'ready' | 'going' | 'time'>('ready'), [ink, setInk] = useState(0), [dotted, setDotted] = useState(false), limit = timeFor(rule), pen = penFor(rule);
  const cv = useRef<HTMLCanvasElement>(null), spin = useRef<HTMLDivElement>(null), room = useRef<HTMLDivElement>(null), clock = useRef<HTMLSpanElement>(null), hint = useRef<HTMLSpanElement>(null);
  const now = useRef({ t0: 0, lines: [] as Line[], live: null as Line | null, id: -1, frame: 0, c: null as CanvasRenderingContext2D | null, back: null as HTMLCanvasElement | null, drawn: 0, last: -1, over: false }), inkOf = useRef(0); inkOf.current = ink;
  const catchy = rule !== 'plain' ? T.rules[rule] : null;

  /** The paper, as sharp as the screen; lines that are finished stay on a sheet of their own */
  const fit = useCallback(() => { const el = cv.current, n = now.current; if (!el) return; const w = Math.min(1300, Math.round(el.clientWidth * Math.min(3, window.devicePixelRatio || 1))); if (w < 8) return; n.c = sheet(el, w); n.back ??= document.createElement('canvas'); const b = sheet(n.back, w); if (b && rule !== 'dark') for (const l of n.lines) paintLine(b, l, pen); n.drawn = n.lines.length; show(); }, [rule, pen]);
  const show = () => {
    const n = now.current, c = n.c; if (!c || !n.back) return; const b = n.back.getContext('2d')!; if (rule !== 'dark') while (n.drawn < n.lines.length) paintLine(b, n.lines[n.drawn++], pen);
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, c.canvas.width, c.canvas.height); c.drawImage(n.back, 0, 0); c.restore(); if (!n.live) return;
    if (rule === 'dark') { const p = n.live.pts[n.live.pts.length - 1]; c.beginPath(); c.arc(p[0], p[1], 22, 0, 7); c.lineWidth = 6; c.strokeStyle = '#171a2e55'; c.stroke(); } else paintLine(c, n.live, pen, true);
  };
  const end = useCallback((clockDid: boolean) => {
    const n = now.current; if (n.over || !n.t0) return; cancelAnimationFrame(n.frame); if (n.live) { n.lines.push(n.live); n.live = null; }
    // A tap by mistake isn't a portrait
    if (long(n.lines) < 160) { n.lines = []; n.t0 = 0; n.drawn = 0; n.last = -1; if (room.current) room.current.style.transform = 'scaleY(0)'; if (spin.current) spin.current.style.transform = ''; fit(); setDotted(true); setState('ready'); return; }
    n.over = true; show(); buzz(clockDid ? [60, 40, 140] : 40); setState('time'); window.setTimeout(() => onDone({ rule, lines: n.lines }), 720);
  }, [rule, onDone, fit]);
  const tick = (at: number) => {
    const n = now.current; if (n.over || !n.t0) return; const ms = at - n.t0, p = Math.min(1, ms / limit), left = Math.max(1, Math.ceil((limit - ms) / 1000));
    if (room.current) room.current.style.transform = `scaleY(${p.toFixed(4)})`; if (rule === 'turning' && spin.current) spin.current.style.transform = `rotate(${(p * TURN).toFixed(2)}deg)`;
    if (left !== n.last) { n.last = left; if (clock.current) { clock.current.textContent = num(left); clock.current.classList.remove('easel-tick'); void clock.current.offsetWidth; clock.current.classList.add('easel-tick'); } if (left <= 3) buzz(16); }
    show(); if (ms >= limit) { end(true); return; } n.frame = requestAnimationFrame(tick);
  };
  /** Where on the paper that is, also while it's turning */
  const spot = (e: { clientX: number; clientY: number }): [number, number] => {
    const r = cv.current!.parentElement!.parentElement!.getBoundingClientRect(), n = now.current; let x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
    if (rule === 'turning' && n.t0) { const a = -Math.min(1, (performance.now() - n.t0) / limit) * TURN * Math.PI / 180; [x, y] = [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]; }
    return [(x / r.width + .5) * PAPER.w, (y / r.height + .5) * PAPER.h];
  };
  const add = (e: PointerEvent | React.PointerEvent) => { const n = now.current; if (!n.live) return; const t = Math.min(limit, Math.max(0, performance.now() - n.t0)), p = n.live.pts, [x, y] = spot(e), [a, b] = p[p.length - 1]; if (Math.abs(x - a) + Math.abs(y - b) > 1.5) p.push([x, y, t]); };
  const down = (e: React.PointerEvent) => {
    const n = now.current; if (n.over || n.id >= 0 || (e.pointerType === 'mouse' && e.button)) return; e.preventDefault(); n.id = e.pointerId; try { (e.target as Element).setPointerCapture(e.pointerId); } catch { /* already gone */ }
    const at = performance.now(); if (!n.t0) { n.t0 = at; if (hint.current) hint.current.style.opacity = '0'; setDotted(false); setState('going'); n.frame = requestAnimationFrame(tick); }
    const [x, y] = spot(e); n.live = { ink: inkOf.current, pts: [[x, y, Math.min(limit, at - n.t0)]] };
  };
  const move = (e: React.PointerEvent) => { const n = now.current; if (e.pointerId !== n.id || !n.live) return; const all = (e.nativeEvent as PointerEvent).getCoalescedEvents?.() ?? []; if (all.length) all.forEach(add); else add(e); };
  const up = (e: React.PointerEvent) => { const n = now.current; if (e.pointerId !== n.id) return; add(e); n.id = -1; if (n.live) { n.lines.push(n.live); n.live = null; } if (rule === 'once' && long(n.lines) > 160) end(false); };
  useEffect(() => { fit(); const ro = 'ResizeObserver' in window && cv.current ? new ResizeObserver(fit) : null; if (cv.current) ro?.observe(cv.current); return () => { ro?.disconnect(); cancelAnimationFrame(now.current.frame); }; }, [fit]);
  // Nothing moves under the finger: no scrolling, no bouncing, no loupe
  useEffect(() => { const el = cv.current; if (!el) return; const stop = (e: Event) => e.preventDefault(); el.addEventListener('touchstart', stop, { passive: false }); el.addEventListener('touchmove', stop, { passive: false }); return () => { el.removeEventListener('touchstart', stop); el.removeEventListener('touchmove', stop); }; }, []);

  return (
    <div className="easel" style={{ background: colors.bg }} data-testid="easel" data-state={state}>
      <div ref={room} aria-hidden="true" className="absolute inset-0 origin-bottom" style={{ background: colors.deep, transform: 'scaleY(0)' }} />
      <button type="button" onClick={onClose} aria-label={T.close} className="absolute z-20 top-2 right-2 w-12 h-12 flex items-center justify-center hover:opacity-65"><X size={23} /></button>
      <div className="easel-say">
        {state === 'ready' && <><h1 className="font-display text-slate-900 leading-[1] [text-wrap:balance] [word-break:auto-phrase] easel-title">{catchy ? catchy[0] : title}</h1><p className="mt-2 text-[16px] md:text-[17.5px] leading-[1.35] text-slate-800 [text-wrap:balance]" role="status">{dotted ? T.dot : catchy ? <><span className="block font-semibold text-slate-900">{title}</span><span className="block">{catchy[1]}</span></> : sub ?? T.start}</p></>}
        {state === 'going' && <span ref={clock} className="easel-clock easel-tick" aria-hidden="true">{num(limit / 1000)}</span>}
        {state === 'time' && <p className="easel-clock" role="status">{T.time}</p>}
      </div>
      <div className="easel-paper"><div ref={spin} className="absolute inset-0 rounded-[1.5rem]" style={{ background: colors.paper, boxShadow: '0 1.4rem 3rem -1.2rem rgba(60,14,60,.45)' }}>
        <canvas ref={cv} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onContextMenu={e => e.preventDefault()} role="img" aria-label={T.paper} data-testid="paper" className="absolute inset-0 w-full h-full rounded-[1.5rem] cursor-crosshair touch-none select-none" style={{ WebkitTouchCallout: 'none' }} />
        <span ref={hint} aria-hidden="true" className="absolute inset-0 flex items-center justify-center pointer-events-none transition-opacity duration-200" style={{ opacity: state === 'ready' ? 1 : 0 }}><Big e="✏️" size="min(7rem, 22%)" className="easel-hint" /></span>
      </div></div>
      <div className="easel-inks" role="radiogroup" aria-label={T.inks.join(', ')}>
        {INKS.map((c, i) => <button key={c} type="button" role="radio" aria-checked={ink === i} aria-label={T.inks[i]} onPointerDown={e => { e.preventDefault(); inkOf.current = i; setInk(i); }} onClick={() => setInk(i)} data-ink={i} className="easel-ink"><span style={{ background: c }} /></button>)}
      </div>
    </div>
  );
};
export default Easel;
