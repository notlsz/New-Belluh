// The kiss (docs/kiss.md): the screen split between the two of them, a heart of two thumbs in the middle, and nothing to look at once their eyes are shut.
// Both thumbs down starts it, the first one up ends it. While it lasts they're playing a song (docs/kiss-song.md), and what it drew is what's left on the screen.
import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { useI18n, useUi } from '../../i18n';
import words from '../../i18n/ui/kiss';
import farWords from '../../i18n/ui/far';
import Phrased from '../Phrased';
import Heart from './Heart';
import { BIG, Said, useSaid } from './said';
import { ACTS, band, factsOf, LEAST, read, write, type Act, type Kiss, type Side } from '../../lib/kiss/kiss';
import { newId } from '../../lib/kiss/keep';
import type { Far } from './useFar';
import { Hold } from '../../lib/kiss/hold';
import { apartOf, paint, seedOf, type Tone } from '../../lib/kiss/print';
import { began, beat, drop, over } from '../../lib/kiss/beat';
import { awake, leave, stay, wake } from '../../lib/kiss/ear';
import { fetchBank, heard, nowHere, playAll, roomHere, type Playing } from '../../lib/kiss/sound';
import { chordOf, CHORD, scoreOf, SIX, tailOf, touchOf, type Score, type Tune } from '../../lib/kiss/song';
import { pulseAt, tonesAt } from '../../lib/kiss/light';
import { calm } from '../../lib/useSeen';

export type At = 'ready' | 'one' | 'on' | 'done';
/** What came of it, as it was played: for hearing it again, and for the clip */
export interface Played { tune: Tune; from: number }
/** Where the heart stands and how large it gets: it begins just as wide as the one that waited, which styles.css gives its size (--hw), and grows from there */
const AT = .51, ROOM = .64, FULL = .94, wide = (b: HTMLElement) => b.querySelector('.kiss-heart')?.getBoundingClientRect().width || b.clientWidth * ROOM, tallOf = (b: HTMLElement) => (wide(b) * (FULL / ROOM)) / (1.32 * (b.clientHeight || 1));
/** Asked for this long before it's heard */
const AHEAD = .24;
/** Between the picture and what's said about it */
const GAP = 8;
/** With less room than this for the picture, something gives way */
const SMALL = 168;
/** The other one's thumb, when it's on another phone (docs/afar.md): it's in the same hands as one that's here. This long for the phone that has the last word. */
const THERE = -99, WORD = 1200;

const Stage: React.FC<{
  nav?: React.ReactNode; onClose?: () => void; tones: readonly [Tone, Tone]; /** Whose thumb is left and whose is right, once it's known */ names: readonly [string, string] | null; /** Under each name: what they owe */ tags?: readonly [React.ReactNode, React.ReactNode]; act: Act; onAct?: (a: Act) => void;
  /** Where their song goes on */ score: Score; /** Nobody has tapped anything yet, so nothing may be heard: this is asked first */ first: { /** Right away, or only once it's clear that the phone won't be heard */ now: boolean; head: React.ReactNode; sub?: React.ReactNode; go: string; more?: React.ReactNode; /** Somebody else's, to be heard before their own */ sent?: { kiss: Kiss; played: Played } };
  /** In place of what it asks */ head?: string; sub?: string; /** Under the heart until it starts */ low?: React.ReactNode; onAt?: (at: At) => void; /** Long enough to be one */ onDone?: (k: Kiss, p: Played, id?: string) => void; /** The other thumb is on another phone: this one has the whole screen for its own */ far?: Far | null;
  /** Under what came of it */ children?: (k: Kiss, again: () => void, p: Played, hear: React.ReactNode) => React.ReactNode; /** Something that can only be said about this one, before anything else */ note?: string | null; /** The page's own heading, or a screen's */ h1?: boolean; className?: string;
}> = ({ nav, onClose, tones, names, tags, act, onAct, score, first, head, sub, low, onAt, onDone, children, note, far = null, h1 = true, className = '' }) => {
  const T = useUi(words), F = useUi(farWords), S = useSaid(), { f } = useI18n(), box = useRef<HTMLElement>(null), cv = useRef<HTMLCanvasElement>(null), count = useRef<HTMLParagraphElement>(null), hold = useRef(new Hold(act)), run = useRef(0), sec = useRef(0);
  const [at, setAt] = useState<At>('ready'), [there, setThere] = useState<Side | null>(null), [short, setShort] = useState(false), [res, setRes] = useState<Kiss | null>(null), tapped = useRef(false), look = useRef(tones); look.current = tones;
  const plays = useRef(score); plays.current = score; const [shy, setShy] = useState(first.now), [sent, setSent] = useState<'no' | 'on' | 'over'>('no'), music = useRef<{ T: Tune; from: number; t0: number; next: number } | null>(null), was = useRef<Played | null>(null), tape = useRef<Playing | null>(null), [playing, setPlaying] = useState(false), silent = useRef(false);
  const go = (a: At) => { setAt(a); onAt?.(a); };
  // What came from the other phone, and what's to be waited for before it's over
  const fr = useRef(far); fr.current = far; const word = useRef<{ kiss: Kiss; id: string } | null>(null), ends = useRef<((k: Kiss, id: string) => void) | null>(null), early = useRef(false), whole = (k: Kiss): Kiss => (fr.current && k.far === undefined ? { ...k, far: fr.current.days ?? 0 } : k);
  // What it's played on comes along while they're finding their thumbs. Without it there's still the heartbeat.
  useEffect(() => { stay(); const t = window.setTimeout(() => void fetchBank(), first.now ? 900 : 0), u = window.setTimeout(() => { if (!first.now && !awake() && hold.current.phase === 'none') setShy(true); }, 700); return () => { window.clearTimeout(t); window.clearTimeout(u); tape.current?.stop(); const r = roomHere(); if (r && music.current) r.hush(nowHere(), .2); leave(); }; }, []);
  /** The canvas is as large as the screen it's on, and as sharp as is worth it */
  const sheet = () => { const c = cv.current, b = box.current; if (!c || !b) return null; const w = b.clientWidth, h = b.clientHeight, k = Math.min(2.5, window.devicePixelRatio || 1); if (c.width !== Math.round(w * k) || c.height !== Math.round(h * k)) { c.width = Math.round(w * k); c.height = Math.round(h * k); } const x = c.getContext('2d')!; x.setTransform(k, 0, 0, k, 0, 0); return { x, w, h, tall: tallOf(b) }; };
  /** Where it's drawn once there's something said about it above and below: the picture gives way, never the words */
  const fit = useRef<{ at: number; tall: number } | null>(null);
  const fits = () => {
    const b = box.current, up = b?.querySelector<HTMLElement>('.kiss-top'), down = b?.querySelector<HTMLElement>('.kiss-low'); if (!b || !up || !down) return null; const w = b.clientWidth, h = b.clientHeight, top = up.offsetTop + Math.max(0, ...Array.from(up.children, c => (c as HTMLElement).offsetTop + (c as HTMLElement).offsetHeight)) + GAP, room = Math.max(96, down.offsetTop - GAP - top), tall = Math.min(tallOf(b), room / h), half = Math.min((w * FULL) / 1.32, h * tall) / 2;
    return { at: Math.max(top + half, Math.min(top + room - half, h * AT)) / h, tall };
  };
  const draw = useCallback((raw: Kiss, t: number, b = 0, lights = -1, down?: readonly [boolean, boolean]) => { const s = sheet(), k = whole(raw), seed = seedOf(k); if (s) paint(s.x, k, seed, { w: s.w, h: s.h, at: fit.current?.at ?? AT, room: ROOM, full: FULL, tall: fit.current?.tall ?? s.tall, tones: lights >= 0 && !calm() ? tonesAt(lights, look.current, seed) : look.current }, t, { beat: b, down }); }, []);
  /** The next chord or two of it, a moment before they're due */
  const feed = (s: number) => { const m = music.current, r = roomHere(); if (!m || !r) return; while (m.next * CHORD - AHEAD <= s) { const k = hold.current.sofar(performance.now()), i = m.next++; for (const n of chordOf(m.T, k, i, m.from)) r.play(n, Math.max(nowHere(), m.t0 + n.t)); if (i === SIX) window.setTimeout(() => { if (music.current === m) drop(); }, AHEAD * 1000); } };
  const frame = useCallback(() => {
    const h = hold.current, now = performance.now(), phase = h.tick(now), m = music.current;
    if (phase === 'both') { const k = h.sofar(now), s = k.ms / 1000, n = Math.floor(s); feed(s); if (n > sec.current) { const f = fr.current; if (f) for (let i = sec.current; i < n; i++) f.room.sec(i, h.moved(f.side, i)); sec.current = n; beat(!!m); } draw(k, s, calm() ? 0 : m ? pulseAt(s) : n < 1 ? 0 : Math.exp(-(s - n) * 7), m ? s : -1); if (count.current) count.current.textContent = s >= 1 ? S.count(s) : '\u00a0'; run.current = requestAnimationFrame(frame); return; }
    if (phase === 'done' && h.result) {
      const own = whole(h.result), r = roomHere(), f = fr.current; hold.current = new Hold(act); music.current = null; if (m && r) r.hush(nowHere(), .3); if (own.ms < LEAST) { setShort(true); setThere(null); go('ready'); return; }
      const finish = (k: Kiss, id?: string) => {
      const p: Played = m ? { tune: m.T, from: m.from } : { tune: plays.current.tune(k), from: plays.current.from }; was.current = p; if (m && r) { const i = Math.max(0, Math.ceil(k.ms / 1000 / CHORD) - 1), t = nowHere() + .02; for (const x of tailOf(p.tune, 0, p.from + i, i >= 8 ? 2 : 0, i >= SIX)) r.play(x, t + x.t); }
      silent.current = !m; draw(k, k.ms / 1000); over(!!m); setRes(k); go('done'); onDone?.(k, p, id);
      };
      // On two phones it's one picture: whoever asked says what it was, and the other one waits a moment for that word
      if (!f) finish(own); else if (f.side === 0) { const id = newId(); f.room.done(id, write(own)); finish(own, id); }
      else if (word.current) { const w = word.current; word.current = null; finish(w.kiss, w.id); }
      else { const t = window.setTimeout(() => { ends.current = null; finish(own, newId()); }, WORD); ends.current = (k, id) => { window.clearTimeout(t); ends.current = null; finish(k, id); }; }
    }
  }, [act, draw, onDone]);
  const ask = () => { cancelAnimationFrame(run.current); run.current = requestAnimationFrame(frame); };
  /** One that's been, from the start: heard and seen, the lights with it */
  const tell = (k: Kiss, p: Played, done?: () => void) => {
    tape.current?.stop(); const { notes, secs } = scoreOf(k, p.tune, p.from), tp = playAll(notes, secs, () => { tape.current = null; setPlaying(false); draw(k, k.ms / 1000); done?.(); }); if (!tp) { done?.(); return; } tape.current = tp; setPlaying(true); let ended = false;
    const show = () => { if (tape.current !== tp) return; const s = tp.at(), all = k.ms / 1000; if (s < all) { draw(k, Math.max(.02, s), calm() ? 0 : pulseAt(s), s); if (count.current) count.current.textContent = s >= 1 ? S.count(s) : '\u00a0'; } else if (!ended) { ended = true; draw(k, all); if (count.current) count.current.textContent = S.count(all); } run.current = requestAnimationFrame(show); }; cancelAnimationFrame(run.current); run.current = requestAnimationFrame(show);
  };
  const quiet = () => { if (!tape.current) return; tape.current.stop(); tape.current = null; setPlaying(false); cancelAnimationFrame(run.current); };
  const hear = () => { const k = res, p = was.current; if (!k || !p) return; if (playing) { quiet(); draw(k, k.ms / 1000); return; } tell(k, p); };
  // Nobody had tapped anything before it, so they've not heard it: letting go counts as a tap, and it's played to them now
  useEffect(() => { if (at !== 'done' || !silent.current || !res) return; silent.current = false; const t = window.setTimeout(() => { if (awake()) hear(); }, 700); return () => window.clearTimeout(t); }, [at, res]);
  /** What just came down or went up */
  const see = () => {
    const h = hold.current;
    if (h.phase === 'both' && at !== 'on') {
      sec.current = 0; setShort(false); quiet(); const s = plays.current; if (heard()) { const T = s.tune(h.sofar(performance.now())); music.current = { T, from: s.from, t0: nowHere() + .03 - (far ? Math.min(1, Math.max(0, (performance.now() - h.since) / 1000)) : 0), next: 0 }; feed(0); }
      began(!!music.current); try { void (navigator as any).wakeLock?.request('screen').catch(() => {}); } catch { /* it stays on while it's touched */ } go('on'); ask();
    } else if (h.phase === 'one') { setThere(h.alone); if (at !== 'one') { go('one'); const s = plays.current, r = roomHere(); if (heard() && r) { const t = nowHere() + .01; if (s.from > 0) for (const n of touchOf(s.tune(h.sofar(performance.now())), h.alone ?? 0, s.from)) r.play(n, t); r.play({ t: 0, d: 1, i: 'heart', m: 0, v: .8 }, t); r.play({ t: 0, d: 1, i: 'heart', m: 0, v: .5 }, t + .22); } } } else if (h.phase === 'none' && at === 'one') { setThere(null); go('ready'); }
  };
  const unit = () => { const b = box.current; return b ? wide(b) * .42 : 90; };
  /** Where a thumb is, from the middle of the one that's drawn there: how they lay is part of what's kept */
  const from = useRef(new Map<number, Side>()), spot = (e: React.PointerEvent, half: Side): [number, number] => { const b = box.current!, r = b.getBoundingClientRect(); return [e.clientX - r.left - r.width / 2 - (half ? 1 : -1) * wide(b) * .17, e.clientY - r.top - r.height * AT]; };
  const press = (e: React.PointerEvent) => { if (at === 'done' || sent === 'on' || (e.pointerType === 'mouse' && e.button !== 0) || (far && hold.current.thumb(far.side))) return; const r = box.current!.getBoundingClientRect(), half: Side = far ? far.side : e.clientX - r.left < r.width / 2 ? 0 : 1; e.preventDefault(); hold.current.act = act; hold.current.unit = unit(); from.current.set(e.pointerId, half); const [x, y] = spot(e, half); if (!hold.current.press(e.pointerId, half, x, y, performance.now())) return; far?.room.down(x / hold.current.unit, y / hold.current.unit); try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* gone already */ } see(); };
  const move = (e: React.PointerEvent) => { const half = from.current.get(e.pointerId); if (half !== undefined) hold.current.move(e.pointerId, ...spot(e, half), performance.now()); };
  const lift = (e: React.PointerEvent) => { wake(); if (far) { if (!from.current.delete(e.pointerId)) return; far.room.up(); } hold.current.lift(e.pointerId, performance.now()); if (at === 'on') ask(); see(); };
  // On a computer two fingers can't be on one mouse: a key each, F and J, the two that have a bump on them
  useEffect(() => {
    const b = box.current; if (!b) return; const key = (e: KeyboardEvent): Side | null => (far ? (['KeyF', 'KeyJ', 'Space'].includes(e.code) ? far.side : null) : e.code === 'KeyF' ? 0 : e.code === 'KeyJ' ? 1 : null), busy = (e: KeyboardEvent) => { const t = e.target as HTMLElement | null; return e.metaKey || e.ctrlKey || e.altKey || !!t?.closest?.('input, textarea, select, [contenteditable=true]') || Array.from(document.querySelectorAll('[role=dialog]')).some(d => !d.contains(b) && !b.contains(d)); };
    const down = (e: KeyboardEvent) => { const s = key(e); if (s === null || e.repeat || at === 'done' || sent === 'on' || busy(e)) return; const r = b.getBoundingClientRect(); if (r.bottom < innerHeight * .4 || r.top > innerHeight * .6) return; e.preventDefault(); wake(); hold.current.act = act; if (far && hold.current.thumb(s)) return; if (hold.current.press(-10 - s, s, 0, 0, performance.now())) { far?.room.down(0, 0); see(); } };
    const up = (e: KeyboardEvent) => { const s = key(e); if (s === null) return; if (far && hold.current.thumb(s)) far.room.up(); hold.current.lift(-10 - s, performance.now()); if (at === 'on') ask(); see(); };
    const stop = (e: Event) => e.preventDefault(); window.addEventListener('keydown', down); window.addEventListener('keyup', up); b.addEventListener('gesturestart', stop); return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); b.removeEventListener('gesturestart', stop); };
  });
  /** On a small phone something has to go: first the line that's only there for the fun of it, then what their song gets next, then the site's own bar. Never the picture, and never a button. */
  const [tight, setTight] = useState(0), asking = shy && at === 'ready', [size, resized] = useState(0); useLayoutEffect(() => { setTight(0); }, [at, asking, act, size]);
  useEffect(() => { const b = box.current; if (!b) return; let was = `${b.clientWidth}x${b.clientHeight}`; const ro = new ResizeObserver(() => { const now = `${b.clientWidth}x${b.clientHeight}`; if (now !== was) { was = now; resized(n => n + 1); } }); ro.observe(b); return () => ro.disconnect(); }, []);
  /** What it asks gets smaller, in a long language on a small phone, until it stands between the bar and the picture */
  useLayoutEffect(() => {
    const b = box.current, up = b?.querySelector<HTMLElement>('.kiss-top'); if (!b || !up) return; b.style.removeProperty('--ask'); if (at === 'on' || at === 'done') return;
    const c = getComputedStyle(up), room = up.clientHeight - parseFloat(c.paddingTop) - parseFloat(c.paddingBottom), tall = () => Array.from(up.children, x => (x as HTMLElement).offsetHeight + parseFloat(getComputedStyle(x).marginTop)).reduce((n, x) => n + x, 0);
    for (let s = .94; s > .6 && tall() > room + 1; s -= .06) b.style.setProperty('--ask', s.toFixed(2));
  });
  useLayoutEffect(() => {
    const b = box.current, up = b?.querySelector<HTMLElement>('.kiss-top'), low = b?.querySelector<HTMLElement>('.kiss-low'); if (!b || !up || !low || tight > 2) return;
    if (at === 'ready' && !asking && b.clientHeight * AT + wide(b) * .41 > low.offsetTop - GAP) { if (!tight) setTight(1); return; }
    if (at === 'done') { const top = up.offsetTop + Math.max(0, ...Array.from(up.children, c => (c as HTMLElement).offsetTop + (c as HTMLElement).offsetHeight)); if (low.offsetTop - top < (tight < 2 ? SMALL : SMALL * .75)) setTight(tight + 1); }
  }, [at, asking, act, tight, res, size, names?.[0], names?.[1]]);
  useLayoutEffect(() => {
    const b = box.current; if (!b || !res) { fit.current = null; return; } let id = 0; const still = () => { if (!tape.current) draw(res, res.ms / 1000); };
    const go = (soft: boolean) => { const to = fits(); if (!to) return; cancelAnimationFrame(id); const was = fit.current ?? { at: AT, tall: tallOf(b) }, t0 = performance.now(); if (!soft || calm() || (Math.abs(was.at - to.at) < .004 && Math.abs(was.tall - to.tall) < .004)) { fit.current = to; still(); return; } const step = () => { const p = Math.min(1, (performance.now() - t0) / 420), e = 1 - (1 - p) ** 3; fit.current = { at: was.at + (to.at - was.at) * e, tall: was.tall + (to.tall - was.tall) * e }; still(); if (p < 1) id = requestAnimationFrame(step); }; step(); };
    go(true); let first = true; const ro = new ResizeObserver(() => { if (first) { first = false; return; } go(false); }); for (const e of [b, b.querySelector('.kiss-low')]) if (e) ro.observe(e); return () => { cancelAnimationFrame(id); ro.disconnect(); };
  }, [res, draw, tight, tones[0].ink, tones[1].ink]);
  // Somebody rang, or switched to another app: it ended there
  useEffect(() => { const away = () => { if (!document.hidden) return; quiet(); const f = fr.current; if (f) { f.room.up(); hold.current.leave(f.side, performance.now()); ask(); seen.current(); } else if (hold.current.phase === 'both') { hold.current.stop(performance.now()); ask(); } }; document.addEventListener('visibilitychange', away); return () => { document.removeEventListener('visibilitychange', away); cancelAnimationFrame(run.current); }; }, []);
  const again = () => { quiet(); wake(); word.current = null; setRes(null); setThere(null); setShort(false); tapped.current = false; go('ready'); };
  // The other phone's thumb, as if it were here. What it does while this one still looks at the last picture waits for "Again".
  const seen = useRef(see); seen.current = see; const nowAt = useRef(at); nowAt.current = at;
  const theirs = (e: { x: number; y: number; t: number }) => { const h = hold.current, f = fr.current; if (!f) return; h.act = act; h.unit = unit(); if (h.press(THERE, f.side === 0 ? 1 : 0, e.x * h.unit, e.y * h.unit, e.t)) seen.current(); };
  useEffect(() => { if (!far) return; const side: Side = far.side === 0 ? 1 : 0; return far.sub(e => {
    const h = hold.current;
    if (e.k === 'down') { if (nowAt.current === 'done') early.current = true; else theirs(e); }
    else if (e.k === 'up') { early.current = false; h.lift(THERE, e.t); ask(); seen.current(); }
    else if (e.k === 'sec') h.told(side, e.i, e.m);
    else if (e.k === 'done') { const k = read(e.line); if (!k) return; if (ends.current) ends.current(k, e.id); else if (h.phase === 'both') word.current = { kiss: k, id: e.id }; }
  }); }, [far?.room]);
  useEffect(() => { if (far && at === 'ready' && early.current) { early.current = false; theirs({ x: 0, y: 0, t: performance.now() }); } }, [at]);
  // Two halves with the days between them, and a heartbeat while one of the thumbs is missing
  useEffect(() => { if (!far || at === 'on' || at === 'done') return; const k: Kiss = { ms: 1, act, first: null, wait: 0, let: null, at: [[0, 0], [0, 0]], shake: [[0], [0]] }, down = at === 'one' ? ([there === 0, there === 1] as const) : undefined; let id = 0, last = 0; const f = (t: number) => { if (t - last > 32) { last = t; const s = (t / 1150) % 1; draw(k, 0, calm() ? 0 : Math.exp(-s * 5) * .8, -1, down); } if (!calm()) id = requestAnimationFrame(f); }; id = requestAnimationFrame(f); const again = () => { last = 0; if (calm()) f(performance.now()); }; window.addEventListener('resize', again); return () => { cancelAnimationFrame(id); window.removeEventListener('resize', again); }; }, [!!far, far?.days, at, there, tones[0].ink, tones[1].ink]);
  const start = () => { wake(); tapped.current = true; hold.current.act = act; if (far) { if (hold.current.press(-20, far.side, 0, 0, performance.now())) { far.room.down(0, 0); see(); } return; } hold.current.start(performance.now()); see(); }, stop = () => { if (far) { far.room.up(); hold.current.leave(far.side, performance.now()); ask(); see(); return; } hold.current.stop(performance.now()); ask(); };
  /** The first tap, which is what a browser waits for. Somebody else's kiss is played with it, if that's what they came for. */
  const open = () => { wake(); void fetchBank(); if (first.sent && sent === 'no') { setSent('on'); tell(first.sent.kiss, first.sent.played, () => setSent('over')); return; } quiet(); setSent('no'); setShy(false); };
  const facts = res ? factsOf(res) : [], H = h1 ? 'h1' : 'h2', i = ACTS.indexOf(act), left = there === 0 ? 1 : 0, asks = shy && at === 'ready';
  /** Whose thumb is still missing, said to whoever is looking at this phone */
  const needs = far && there !== far.side ? (names?.[left ? 0 : 1] && F.yours ? f(F.yours, { name: names[left ? 0 : 1] }) : F.page.yours) : far && far.here === 'out' ? (names?.[left] && F.waits ? f(F.waits, { name: names[left] }) : F.page.stay) : names?.[left] ? f(T.waits, { name: names[left] }) : T.next;
  const hearIt = <button type="button" onClick={hear} className="word-link" data-testid="hear" aria-pressed={playing}>{playing ? T.hush0 : T.hear}</button>;
  return (
    <section ref={box} className={`kiss ${far ? 'is-far' : ''} ${className}`} data-testid="kiss" data-at={at} data-shy={asks || undefined} data-tight={tight || undefined} data-sent={sent === 'no' ? undefined : sent} style={{ ['--a' as any]: tones[0].ground, ['--b' as any]: tones[1].ground, ...(far ? { ['--g' as any]: apartOf(res?.far ?? far.days ?? 0).toFixed(3) } : {}) }} onContextMenu={e => { if (!(e.target as HTMLElement).closest('input')) e.preventDefault(); }}>
      <Heart tones={tones} there={there} />
      <canvas ref={cv} className="kiss-paper" aria-hidden="true" />
      <div className="kiss-zone" onPointerDown={press} onPointerMove={move} onPointerUp={lift} onPointerCancel={lift} data-testid="kiss-zone" />
      {nav && <div className="kiss-nav">{nav}</div>}{onClose && at !== 'on' && <button type="button" onClick={onClose} aria-label={T.close} className="word-close" data-testid="kiss-close"><X size={23} /></button>}
      <div className="kiss-top" aria-live="polite">
        {at === 'done' && res ? <><H className={`${BIG} kiss-secs`} data-testid="kiss-secs">{S.secs(res.ms)}</H>{facts[0] && <p className={`${BIG} kiss-fact`} data-testid="kiss-fact"><Phrased text={S.fact(facts[0], names)} whole={names ? [...names] : []} /></p>}<p className={note ? 'kiss-long' : 'kiss-long is-fun'} data-testid="kiss-long">{note ?? (facts[1] && names?.every(Boolean) ? S.fact(facts[1], names) : T.long[band(res.ms) - 1])}</p></>
          : at === 'on' ? <><p className={`${BIG} kiss-go`}>{far ? F.page.on : T.go[i]}</p><p ref={count} className="kiss-count font-display" aria-hidden="true" data-testid="kiss-count">{'\u00a0'}</p></>
          : asks && sent !== 'no' ? <><p ref={count} className="kiss-count font-display is-alone" aria-hidden="true">{'\u00a0'}</p>{sent === 'over' && <p className={`${BIG} kiss-fact`}>{T.yours}</p>}</>
          : asks ? <><H className={`${BIG} kiss-ask`}>{first.head}</H>{first.sub && <p className="kiss-sub">{first.sub}</p>}</>
          : <><H className={`${BIG} kiss-ask`}><Said text={at === 'one' ? needs : head ?? T.ask[i]} whole={names ? [...names] : []} /></H><p className="kiss-sub">{short ? T.tap : sub ?? T.askB}</p></>}
      </div>
      {names && !asks && <div className="kiss-names" dir="ltr">{([0, 1] as const).map(s => <div key={s}><p className="font-display">{names[s]}</p>{tags?.[s]}</div>)}</div>}
      <div className="kiss-low">
        {at === 'done' && res ? children?.(res, again, was.current!, hearIt)
          : at === 'on' ? <><p className="kiss-shut">{far ? F.page.shut : T.shut}</p>{tapped.current && <button type="button" onClick={stop} className="deck-btn w-full bg-slate-900 text-white" data-testid="kiss-stop">{T.stop}</button>}</>
          : asks ? <><button type="button" onClick={open} className="deck-btn w-full bg-slate-900 text-white hover:bg-black" data-testid="kiss-open">{first.sent ? (sent === 'no' ? first.go : sent === 'on' ? T.skip : T.turn) : first.go}</button>{sent === 'no' && first.more}</>
          : <>{low}{onAct && <div className="kiss-acts" role="radiogroup" aria-label={T.act}>{ACTS.map((a, j) => <button key={a} type="button" role="radio" aria-checked={a === act} onClick={() => onAct(a)} data-testid={`act-${a}`}>{T.acts[j]}</button>)}</div>}<p className="kiss-keys">{far ? F.page.keys : T.keys}</p>{far && at === 'one' && tapped.current ? <button type="button" onClick={stop} className="word-link" data-testid="kiss-stop">{T.stop}</button> : <button type="button" onClick={start} className="word-link" data-testid="kiss-start">{T.start}</button>}</>}
      </div>
    </section>
  );
};
export default Stage;
