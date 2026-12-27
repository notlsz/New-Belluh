// A kiss that's been, seen and heard again (docs/kiss-song.md): its rings come in with the notes they were made with. Used wherever one is looked at close up.
import React, { forwardRef, useCallback, useEffect, useImperativeHandle, useRef } from 'react';
import type { Kiss } from '../../lib/kiss/kiss';
import { paint, seedOf, type Tone } from '../../lib/kiss/print';
import { pulseAt, tonesAt } from '../../lib/kiss/light';
import { scoreOf } from '../../lib/kiss/song';
import { playAll, type Playing } from '../../lib/kiss/sound';
import type { Played } from './Stage';
import { calm } from '../../lib/useSeen';
import { leave, stay } from '../../lib/kiss/ear';

export interface Tape { toggle: () => void; stop: () => void }
const Heard = forwardRef<Tape, { kiss: Kiss; tones: readonly [Tone, Tone]; played: Played; at?: number; room?: number; /** Never more of the height than this */ tall?: number; /** As soon as it's there: whoever opened it has just tapped */ auto?: boolean; onPlaying?: (v: boolean) => void; onCount?: (s: number | null) => void; className?: string }>(({ kiss, tones, played, at = .5, room = .86, tall, auto, onPlaying, onCount, className = '' }, ref) => {
  const cv = useRef<HTMLCanvasElement>(null), tape = useRef<Playing | null>(null), id = useRef(0), says = useRef({ onPlaying, onCount }); says.current = { onPlaying, onCount };
  const draw = useCallback((t: number, lights = -1) => { const c = cv.current; if (!c) return; const w = c.clientWidth, h = c.clientHeight; if (!w || !h) return; const k = Math.min(2.5, window.devicePixelRatio || 1); if (c.width !== Math.round(w * k) || c.height !== Math.round(h * k)) { c.width = Math.round(w * k); c.height = Math.round(h * k); } const x = c.getContext('2d')!, seed = seedOf(kiss); x.setTransform(k, 0, 0, k, 0, 0); paint(x, kiss, seed, { w, h, at, room, tall, tones: lights >= 0 && !calm() ? tonesAt(lights, tones, seed) : tones }, t, { beat: lights >= 0 && !calm() ? pulseAt(lights) : 0 }); }, [kiss, tones[0].ink, tones[1].ink, at, room, tall]);
  const stop = useCallback(() => { if (!tape.current) return; tape.current.stop(); tape.current = null; cancelAnimationFrame(id.current); says.current.onPlaying?.(false); says.current.onCount?.(null); draw(kiss.ms / 1000); }, [draw, kiss]);
  const play = useCallback(() => {
    tape.current?.stop(); cancelAnimationFrame(id.current); const { notes, secs } = scoreOf(kiss, played.tune, played.from), all = kiss.ms / 1000, tp = playAll(notes, secs, () => { tape.current = null; says.current.onPlaying?.(false); says.current.onCount?.(null); draw(all); }); if (!tp) return; tape.current = tp; says.current.onPlaying?.(true); let over = false;
    const show = () => { if (tape.current !== tp) return; const s = tp.at(); if (s < all) { draw(Math.max(.02, s), s); says.current.onCount?.(s); } else if (!over) { over = true; draw(all); says.current.onCount?.(null); } id.current = requestAnimationFrame(show); }; show();
  }, [kiss, played, draw]);
  useImperativeHandle(ref, () => ({ toggle: () => (tape.current ? stop() : play()), stop }), [play, stop]);
  useEffect(() => { draw(kiss.ms / 1000); const c = cv.current, ro = new ResizeObserver(() => { if (!tape.current) draw(kiss.ms / 1000); }); if (c) ro.observe(c); return () => ro.disconnect(); }, [draw]);
  useEffect(() => { stay(); if (auto) play(); return () => { leave(); tape.current?.stop(); tape.current = null; cancelAnimationFrame(id.current); }; }, []);
  return <canvas ref={cv} className={`kiss-print ${className}`} aria-hidden="true" data-testid="kiss-print" />;
});
export default Heard;
