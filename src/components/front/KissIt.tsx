// Right under the first screen, the one thing all of it leads to (docs/kiss.md): two thumbs, a kiss, and what it draws and plays (docs/kiss-song.md). The two on the page do it over and
// over, a quick one, a real one, a long one, and somebody always lets go first. Nothing's heard until somebody asks to hear it.
import React, { useEffect, useRef, useState } from 'react';
import { useI18n, useUi } from '../../i18n';
import words from '../../i18n/ui/kissFront';
import kissWords from '../../i18n/ui/kiss';
import Go from './Go';
import Title, { Lead } from './Title';
import Heart from '../kiss/Heart';
import { BIG, useSaid } from '../kiss/said';
import { ACTS, factsOf, read, type Kiss } from '../../lib/kiss/kiss';
import { actAt } from '../../lib/kiss/where';
import { paint, seedOf, toneOf } from '../../lib/kiss/print';
import { roomOf } from '../../lib/draw/day';
import { calm } from '../../lib/useSeen';
import { wake } from '../../lib/kiss/ear';
import { pulseAt, tonesAt } from '../../lib/kiss/light';
import { chordsIn, scoreOf, tuneOf } from '../../lib/kiss/song';
import type { Playing } from '../../lib/kiss/sound';
import { Emoji } from '../../lib/emoji3d';
import { trackEvent } from '../../services/analytics';
import { go } from '../../lib/go';

const TONES = [toneOf(roomOf(null, true).frame), toneOf(roomOf(null, false).frame)] as const;
/** What the two of them do, one after the other: 6.4 seconds, 2.3 and 11.7. Where the other hand is taken instead, the seconds are the same. */
const SHOWN = ['k1-4xs-001-7-9a7b-1112121-0101001', 'k1-1rw-010-c-7988-464-122', 'k1-910-001-1m-8b98-122321232123-011211121101'].map(read).filter((k): k is Kiss => !!k);
/** Where the heart stands on this paper, and how much of it it may have. The waiting one is just as large (.kiss-front in src/styles.css). */
const ROOM = .6, FULL = .9;

const KissIt: React.FC = () => {
  const T = useUi(words), K = useUi(kissWords), S = useSaid(), { d, own, place } = useI18n(), [i, setI] = useState(0), [on, setOn] = useState(false), [over, setOver] = useState<Kiss | null>(null), room = useRef<HTMLElement>(null), box = useRef<HTMLDivElement>(null), cv = useRef<HTMLCanvasElement>(null), count = useRef<HTMLSpanElement>(null), [loud, setLoud] = useState(false), sound = useRef<{ on: () => void; off: () => void } | null>(null);
  useEffect(() => setI(ACTS.indexOf(actAt(place, own))), [place, own]);
  useEffect(() => {
    const b = box.current, c = cv.current; if (!b || !c) return; let id = 0, seen = false, k = 0, from = 0, stop = false, shown: Kiss | null = null;
    const draw = (x: Kiss, t: number, beat = 0, lights = -1) => { const w = b.clientWidth, h = b.clientHeight, z = Math.min(2, window.devicePixelRatio || 1), seed = seedOf(x); if (c.width !== Math.round(w * z) || c.height !== Math.round(h * z)) { c.width = Math.round(w * z); c.height = Math.round(h * z); } const g = c.getContext('2d')!, two = lights >= 0 && !calm() ? tonesAt(lights, TONES, seed) : TONES; g.setTransform(z, 0, 0, z, 0, 0); g.clearRect(0, 0, w, h); if (room.current) { room.current.style.setProperty('--a', two[0].ground); room.current.style.setProperty('--b', two[1].ground); } paint(g, x, seed, { w, h, at: .5, room: ROOM, full: FULL, tall: .96, tones: two, bare: true }, t, { beat }); };
    // With the sound on, the clock is the music's own
    let tape: Playing | null = null, ringing = false; const tune = tuneOf(SHOWN[2], place), before = (n: number) => SHOWN.slice(0, n % SHOWN.length).reduce((q, x) => q + chordsIn(x.ms), 0);
    const ring = () => { const x = SHOWN[k % SHOWN.length], { notes, secs } = scoreOf(x, tune, before(k)); ringing = true; void import('../../lib/kiss/sound').then(m => { if (stop || !ringing) return; tape = m.playAll(notes, secs, () => { tape = null; if (!ringing) return; k++; ring(); }); cancelAnimationFrame(id); id = requestAnimationFrame(step); }); };
    sound.current = { on: () => { k = 2; shown = null; ring(); }, off: () => { ringing = false; tape?.stop(); tape = null; from = performance.now() - 1e6; } };
    const still = () => { const x = SHOWN[0]; shown = x; draw(x, x.ms / 1000); setOn(true); setOver(x); };
    const step = () => { if (stop || !seen) return; const x = SHOWN[k % SHOWN.length], secs = x.ms / 1000, t = ringing ? tape?.at() ?? 0 : (performance.now() - from) / 1000; if (t < secs) { draw(x, Math.max(.02, t), ringing ? pulseAt(t) : t < 1 ? 0 : Math.exp(-(t % 1) * 7), ringing ? t : -1); if (count.current) count.current.textContent = S.count(t); if (shown !== null) { shown = null; setOver(null); } setOn(true); } else { if (shown !== x) { shown = x; draw(x, secs); setOver(x); } if (!ringing && t > secs + 3.4) { k++; from = performance.now(); } } id = requestAnimationFrame(step); };
    const io = new IntersectionObserver(e => { const v = e[e.length - 1].isIntersecting; if (v === seen) return; seen = v; cancelAnimationFrame(id); if (!v) { if (ringing) { sound.current?.off(); setLoud(false); } return; } if (calm()) { still(); return; } if (!from) from = performance.now() + 500; else if (!shown) from = performance.now(); id = requestAnimationFrame(function wait() { if (performance.now() < from) { id = requestAnimationFrame(wait); return; } step(); }); }, { threshold: .45 }); io.observe(b);
    const ro = new ResizeObserver(() => { if (shown) draw(shown, shown.ms / 1000); }); ro.observe(b); return () => { stop = true; tape?.stop(); cancelAnimationFrame(id); io.disconnect(); ro.disconnect(); };
  }, [place]);
  const hear = () => { if (loud) { sound.current?.off(); setLoud(false); return; } wake(); trackEvent('kiss_heard', { from: 'front' }); setLoud(true); sound.current?.on(); };
  const names: [string, string] = [d.common.me, d.common.partner], fact = over ? factsOf(over)[0] : null;
  return (
    <section ref={room} id="kiss" data-testid="kiss-front" data-loud={loud || undefined} className="kiss-front" style={{ ['--a' as any]: TONES[0].ground, ['--b' as any]: TONES[1].ground }}>
      <div className="page-x kiss-front-say"><Title>{T.title[i]}</Title><Lead className="mt-5 max-w-[40rem] mx-auto text-slate-800">{T.lead}</Lead><p className="kiss-eve">{K.eve}</p></div>
      <div ref={box} className="kiss-front-heart" data-on={on || undefined}><Heart tones={TONES} /><canvas ref={cv} aria-hidden="true" /></div>
      <div className="kiss-front-said" aria-hidden="true"><p className={`${BIG} kiss-front-secs`}>{over ? S.secs(over.ms) : <span ref={count}>{'\u00a0'}</span>}</p><p className={`${BIG} kiss-front-fact`}>{fact ? S.fact(fact, names) : '\u00a0'}</p></div>
      <p className="sr-only">{K.docLine}</p>
      <div className="page-x flex flex-wrap justify-center gap-2.5"><button type="button" onClick={hear} aria-pressed={loud} className="deck-btn px-8 bg-white text-slate-900 hover:bg-slate-50" data-testid="front-hear"><Emoji e="🎧" size="1.45em" className="me-2.5" />{loud ? T.off : T.hear}</button><Go to="/kiss" onGo={() => { trackEvent('kiss_cta', { from: 'front' }); go('/kiss'); }} className="deck-btn px-12 bg-slate-900 text-white hover:bg-black" testid="front-kiss">{T.go}</Go></div>
    </section>
  );
};
export default KissIt;
