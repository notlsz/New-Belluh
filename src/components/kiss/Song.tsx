// All of their song, from the first kiss in it to the last (docs/kiss-song.md). Every kiss is on the screen while it's being played, with the day it was. Under it the whole song at a
// glance: a stroke for each kiss, as tall as it was long, in the color of whoever's phone it was; a tap on one goes there.
import React, { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { useI18n, useUi } from '../../i18n';
import words from '../../i18n/ui/kiss';
import { BIG } from './said';
import { TwoLines, useSongLine } from './SongLine';
import type { Singing } from './useSong';
import { paint, seedOf, type Tone } from '../../lib/kiss/print';
import { beatOf, lit } from '../../lib/kiss/light';
import { minutes, CHORD, partAt, wholeOf } from '../../lib/kiss/song';
import { ACTS } from '../../lib/kiss/kiss';
import { playAll, type Playing } from '../../lib/kiss/sound';
import { leave, stay } from '../../lib/kiss/ear';
import { dayIn, zone } from '../../lib/word/day';
import { faceOf } from '../../lib/word/hello';
import { addressHere, webOrigin } from '../../lib/address';
import { trackEvent } from '../../services/analytics';
import { calm } from '../../lib/useSeen';

const Song: React.FC<{ song: Singing; /** The two colors, whoever's phone it was */ sides: (id: string | undefined) => readonly [Tone, Tone]; title: string; /** "Kiss Dan", and there */ next?: { say: string; run: () => void }; onClose: () => void }> = ({ song, sides, title, next, onClose }) => {
  const T = useUi(words), { f, num, date, at: pathOf, tag } = useI18n(), line = useSongLine(), box = useRef<HTMLDivElement>(null), cv = useRef<HTMLCanvasElement>(null), clock = useRef<HTMLHeadingElement>(null), tape = useRef<Playing | null>(null), id = useRef(0);
  const [n, setN] = useState(song.songs.length - 1), one = song.songs[n], whole = useRef(wholeOf(one)), [i, setI] = useState(0), [state, setState] = useState<'on' | 'off' | 'over'>('off'), [busy, setBusy] = useState(''), [note, setNote] = useState<string | null>(null), made = useRef<File | null>(null);
  const draw = (t: number, on: boolean) => {
    const c = cv.current, W = whole.current; if (!c || !W.marks.length) return; const w = c.clientWidth, h = c.clientHeight, k = Math.min(2.5, window.devicePixelRatio || 1); if (c.width !== Math.round(w * k) || c.height !== Math.round(h * k)) { c.width = Math.round(w * k); c.height = Math.round(h * k); } const x = c.getContext('2d')!; x.setTransform(k, 0, 0, k, 0, 0);
    let m = W.marks.findIndex(y => t < y.t + y.secs); if (m < 0) m = W.marks.length - 1; const y = W.marks[m], part = Math.max(0, Math.min(1, (t - y.t) / y.secs)), p = Math.floor(Math.min(t, W.marks[W.marks.length - 1].t + W.marks[W.marks.length - 1].secs - .01) / CHORD), { stage, first } = partAt(p), own = sides(y.sung.id), seed = seedOf(y.sung.kiss), lights = on && !calm();
    paint(x, y.sung.kiss, seed, { w, h, at: .47, room: .64, full: .9, tall: .56, tones: lights ? lit(stage, t, own, seed) : own }, Math.max(.05, part * (y.sung.kiss.ms / 1000)), { beat: lights && t > .02 ? beatOf(stage, t, first) : 0 }); if (m !== shown.current) { shown.current = m; setI(m); } if (clock.current) clock.current.textContent = minutes(Math.min(t, W.marks[W.marks.length - 1].t + W.marks[W.marks.length - 1].secs));
  };
  const shown = useRef(0), stop = () => { tape.current?.stop(); tape.current = null; cancelAnimationFrame(id.current); };
  const play = (from: number) => {
    stop(); const W = whole.current, off = Math.max(0, from), end = W.marks[W.marks.length - 1].t + W.marks[W.marks.length - 1].secs, tp = playAll(W.notes.filter(x => x.t >= off - .01).map(x => ({ ...x, t: Math.max(0, x.t - off) })), W.secs - off, ended => { tape.current = null; setState(ended ? 'over' : 'off'); }); if (!tp) return; tape.current = tp; setState('on');
    const show = () => { if (tape.current !== tp) return; const s = off + tp.at(); draw(Math.min(s, end), s < end); id.current = requestAnimationFrame(show); }; show();
  };
  useEffect(() => { whole.current = wholeOf(one); made.current = null; setNote(null); shown.current = 0; setI(0); play(0); trackEvent('song_played', { kisses: one.sung.length, s: Math.round(one.chords * CHORD), n: one.n }); return stop; }, [n]);
  useEffect(() => { stay(); const was = document.body.style.overflow; document.body.style.overflow = 'hidden'; box.current?.focus(); const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); }, ro = new ResizeObserver(() => { if (!tape.current) { const m = whole.current.marks[shown.current]; if (m) draw(m.t + m.secs - .01, false); } }); if (cv.current) ro.observe(cv.current); window.addEventListener('keydown', key); return () => { document.body.style.overflow = was; window.removeEventListener('keydown', key); ro.disconnect(); leave(); }; }, []);
  const m = whole.current.marks[i] ?? whole.current.marks[0], when = m ? date(new Date(`${dayIn(zone(), m.sung.at)}T12:00:00`), { weekday: 'long', month: 'long', day: 'numeric' }) : '', most = Math.max(...one.sung.map(x => x.kiss.ms)), name = f(T.ourSong, { n: num(one.n) });
  const post = async () => {
    if (busy) return; stop(); setState(s => (s === 'on' ? 'off' : s)); setNote(null); const { post: out } = await import('../../lib/draw/print'), by = T.wrote[ACTS.indexOf(one.sung[one.sung.length - 1].kiss.act)], text = `${by} ${T.yours} ${webOrigin()}${pathOf('/kiss')}`; let file = made.current;
    if (!file) { setBusy(T.posting); const { filmSong } = await import('../../lib/kiss/post'), b = await filmSong({ whole: whole.current, sides: x => sides(x), title, by, long: minutes(one.chords * CHORD), day: a => date(new Date(`${dayIn(zone(), a)}T12:00:00`), { weekday: 'long', month: 'long', day: 'numeric' }), yours: T.yours, foot: addressHere('/kiss'), serif: faceOf(), tag }, x => setBusy(`${T.posting} ${Math.round(x * 100)}%`)); setBusy(''); if (!b) return; file = made.current = new File([b], 'belluh-song.mp4', { type: b.type }); const nav = navigator as any; if (nav.userActivation && !nav.userActivation.isActive && nav.canShare?.({ files: [file] })) { setNote(T.ready); return; } }
    const how = await out(file, text); if (how) trackEvent('song_posted', { n: one.n, s: Math.round(one.chords * CHORD) }); setNote(how === 'saved' ? T.saved : null);
  };
  return (
    <div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label={name} data-app data-over data-testid="song" data-state={state} className="fixed inset-0 z-[125] font-sans text-slate-900 focus:outline-none">
      <section className="kiss is-over song"><canvas ref={cv} className="kiss-paper" style={{ opacity: 1 }} aria-hidden="true" />
        <button type="button" onClick={onClose} aria-label={T.close} className="word-close"><X size={23} /></button>
        <div className="kiss-top"><h2 ref={clock} className={`${BIG} kiss-secs tabular-nums`} data-testid="song-clock">0:00</h2><p className="song-when" aria-live="polite">{state === 'over' ? (one.done ? line.whole(one.n) : T.stops) : when}</p></div>
        <div className="kiss-low">
          <div className="song-strokes" role="group" aria-label={name}>{whole.current.marks.map((x, k) => <button key={k} type="button" onClick={() => play(x.t)} aria-label={date(new Date(x.sung.at), { month: 'long', day: 'numeric' })} data-on={k <= i || undefined} style={{ ['--h' as any]: (.16 + .84 * Math.sqrt(x.sung.kiss.ms / most)).toFixed(3), ['--ink' as any]: sides(x.sung.id)[0].ink, flexGrow: Math.max(1, Math.sqrt(x.secs)) }} />)}</div>
          <p className="text-[1.0625rem] font-semibold leading-snug [text-wrap:balance]" data-testid="song-line">{one.done ? name : <TwoLines long={line.long(one.chords)} next={line.more(one.chords)} />}</p>
          <div className="grid w-full grid-cols-2 gap-2.5"><button type="button" disabled={!!busy} onClick={() => void post()} className="deck-btn bg-white text-slate-900 hover:bg-slate-50" data-testid="song-post">{busy || note || T.post}</button>{state === 'over' && next ? <button type="button" onClick={next.run} className="deck-btn bg-slate-900 text-white hover:bg-black" data-testid="song-next">{next.say}</button> : <button type="button" onClick={() => { if (state === 'on') { stop(); setState('off'); } else play(state === 'over' ? 0 : m?.t ?? 0); }} className="deck-btn bg-slate-900 text-white hover:bg-black" data-testid="song-play">{state === 'on' ? T.hush0 : T.play}</button>}</div>
          {song.songs.length > 1 && <div className="flex flex-wrap justify-center gap-x-6">{song.songs.map((x, k) => (k === n ? null : <button key={k} type="button" onClick={() => setN(k)} className="word-link">{f(T.ourSong, { n: num(x.n) })}</button>)).slice(-4)}{state === 'over' && next && <button type="button" onClick={() => play(0)} className="word-link">{T.hear}</button>}</div>}
          {song.songs.length === 1 && state === 'over' && next && <button type="button" onClick={() => play(0)} className="word-link" data-testid="song-again">{T.hear}</button>}
        </div>
      </section>
    </div>
  );
};
export default Song;
