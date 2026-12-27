// A kiss as something to post (docs/kiss.md): the picture the size of a story, and the kiss itself as a clip, ring by ring with the seconds running.
// In the clip it's heard as well (docs/kiss-song.md). Drawn and played on this phone, nothing is uploaded, in the reader's own words.
import { paint, seedOf, type Tone } from './print.ts';
import type { Kiss } from './kiss.ts';
import { phrases } from '../phrases.ts';
import { beatOf, lit, pulseAt, tonesAt } from './light.ts';
import { CHORD, clipOf, partAt, touchOf, type Note, type Tune, type wholeOf } from './song.ts';

export const W = 1080, H = 1920;
export interface Post { kiss: Kiss; tones: readonly [Tone, Tone]; /** "6.4 seconds", and how it's said while it's running */ secs: string; count: (s: number) => string; /** "Sam let go first." */ fact: string; /** "Maya & Sam, December 26, 2026" */ who: string; /** "First kiss of 2027" */ over?: string; yours: string; foot: string; serif: string; tag: string; /** Their song, and how many chords into it this one began */ song?: { tune: Tune; from: number } }
const INK = '#0f172a', SQUARE = /[\u3040-\u9fff\uac00-\ud7af]/, TIED = /[\u0600-\u06ff\u0900-\u0eff]/, RTL = /[\u0590-\u06ff]/;
const face = (c: CanvasRenderingContext2D, p: Post, text: string, px: number) => { const sq = SQUARE.test(text), tied = TIED.test(text) || RTL.test(text); c.font = `${sq ? '700' : '400'} ${px}px ${p.serif}`; try { (c as any).letterSpacing = sq || tied ? '0px' : `${-.024 * px}px`; } catch { /* a little wider */ } };
const small = (c: CanvasRenderingContext2D, px: number, heavy = 600) => { c.font = `${heavy} ${px}px Inter, sans-serif`; try { (c as any).letterSpacing = '0px'; } catch { /* same */ } };
/** As large as it goes on one line, or on two that are about as long */
function fit(c: CanvasRenderingContext2D, p: Post, text: string, most: number, room: number, two: boolean): { px: number; lines: string[] } {
  face(c, p, text, 100); const wide = (s: string) => c.measureText(s.trim()).width / 100, one = Math.min(most, room / wide(text)); if (!two || one >= most * .8) return { px: one, lines: [text] };
  const parts = phrases(text); let best = [text], w = wide(text); for (let i = 1; i < parts.length; i++) { const a = parts.slice(0, i).join(''), b = parts.slice(i).join(''), m = Math.max(wide(a), wide(b)); if (m < w) { w = m; best = [a.trim(), b.trim()]; } } return { px: Math.min(most, room / w), lines: best };
}
async function ready(p: Post): Promise<void> { const all = p.secs + p.fact + p.yours + (p.over ?? ''); await Promise.all([document.fonts.load(`${SQUARE.test(all) ? '700' : '400'} 100px ${p.serif}`, all), document.fonts.load('600 40px Inter', p.who), document.fonts.load("400 60px 'Belluh Display'", 'Belluh')]).catch(() => {}); }
/** Whose it is, under all of them */
function sign(c: CanvasRenderingContext2D, p: Post, foot: string): void { c.direction = 'ltr'; c.font = "400 62px 'Belluh Display', Georgia, serif"; try { (c as any).letterSpacing = '-1.5px'; } catch { /* same */ } c.fillText('Belluh', W / 2, 1774); small(c, 34); c.direction = RTL.test(p.yours) ? 'rtl' : 'ltr'; c.fillText(p.yours, W / 2, 1826, W - 140); c.direction = 'ltr'; c.fillText(foot, W / 2, 1874, W - 160); }
/** One frame: `t` seconds into it; `said`, 0 to 1, how far what's written about it has come in */
function frame(c: CanvasRenderingContext2D, p: Post, t: number, said: number, seed: number, light?: number): void {
  const secs = p.kiss.ms / 1000, on = t < secs, heard = on && p.song ? light ?? t : -1, beat = !on ? 0 : heard >= 0 ? pulseAt(heard) : t >= 1 ? Math.exp(-(t % 1) * 7) : 0; paint(c, p.kiss, seed, { w: W, h: H, at: .56, room: .74, full: .95, tall: .7, tones: heard >= 0 ? tonesAt(heard, p.tones, seed) : p.tones }, t, { beat });
  c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.direction = RTL.test(p.fact) ? 'rtl' : 'ltr';
  const head = on ? p.count(t) : p.secs, h = fit(c, p, p.secs, 210, W - 130, false); let y = 200 + h.px * .8; face(c, p, head, h.px); c.fillText(head, W / 2, y);
  if (said > 0) {
    c.globalAlpha = said; const f = p.fact ? fit(c, p, p.fact, 92, W - 170, true) : null; y += h.px * .3; if (f) { face(c, p, p.fact, f.px); for (const l of f.lines) { y += f.px * (TIED.test(l) ? 1.4 : 1.12); c.fillText(l, W / 2, y); } }
    small(c, 38); if (p.over) c.fillText(p.over, W / 2, 1586, W - 160); c.fillText(p.who, W / 2, 1640, W - 160); c.globalAlpha = 1;
  }
  sign(c, p, p.foot);
}
export async function picture(p: Post): Promise<Blob | null> {
  try { await ready(p); const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d')!; c.imageSmoothingQuality = 'high'; frame(c, p, Infinity, 1, seedOf(p.kiss)); return await new Promise(done => cv.toBlob(done, 'image/jpeg', .93)); } catch { return null; }
}
const FIRST = .5, REST = 3.2;
export const canFilm = (): boolean => typeof (globalThis as any).VideoEncoder === 'function';
type Codec = 'avc' | 'vp9';
/** Pictures and what's heard with them, into one file: `draw` paints the one `s` seconds in */
async function roll(all: number, draw: (c: CanvasRenderingContext2D, s: number) => void, notes: readonly Note[] | null, far?: (part: number) => void, codec: Codec = 'avc', fps = 30): Promise<Blob | null> {
  if (!canFilm()) return null;
  try {
    const w = 720, h = 1280, M = await import('mediabunny'); if (!(await M.canEncodeVideo(codec, { width: w, height: h, bitrate: 4_500_000 }))) return null;
    // A phone that can't write sound into a file by itself borrows something that can; if that fails too, it's a clip without
    let sound: AudioBuffer | null = null; if (notes) { const S = await import('./sound.ts'); sound = await S.record(notes, all).catch(() => null); if (sound && !(await M.canEncodeAudio('aac', { numberOfChannels: 2, sampleRate: 48_000, bitrate: 160_000 }))) { const ok = await import('@mediabunny/aac-encoder').then(m => { m.registerAacEncoder(); return true; }, () => false); if (!ok) sound = null; } }
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d')!; c.imageSmoothingQuality = 'high'; c.scale(w / W, h / H);
    const to = new M.BufferTarget(), out = new M.Output({ format: new M.Mp4OutputFormat({ fastStart: 'in-memory' }), target: to }), pics = new M.CanvasSource(cv, { codec, bitrate: 4_500_000, keyFrameInterval: 2 }), ears = sound ? new M.AudioBufferSource({ codec: 'aac', bitrate: 160_000 }) : null; out.addVideoTrack(pics, { frameRate: fps }); if (ears) out.addAudioTrack(ears);
    await out.start(); const heard = ears && sound ? ears.add(sound).then(() => ears.close()) : null;
    for (let i = 0, n = Math.round(all * fps); i < n; i++) { draw(c, i / fps); await pics.add(i / fps, 1 / fps); if (i % 6 === 0) { far?.(i / n); await new Promise(r => setTimeout(r, 0)); } }
    pics.close(); await heard; await out.finalize(); return to.buffer ? new Blob([to.buffer], { type: 'video/mp4' }) : null;
  } catch (e) { console.warn('clip', e); return null; }
}
/** The clip: the finished picture for a moment (that's what a feed shows), then all of it from the first ring, heard, and what came of it. */
export async function film(p: Post, far?: (part: number) => void, codec?: Codec): Promise<Blob | null> {
  if (!canFilm()) return null; await ready(p); const secs = p.kiss.ms / 1000, seed = seedOf(p.kiss), cut = p.song ? clipOf(p.kiss, p.song.tune, p.song.from) : { notes: [], run: Math.min(9, secs), at: (s: number) => (s / Math.min(9, secs)) * secs };
  const notes = p.song && [...touchOf(p.song.tune, p.kiss.first === 1 ? 1 : 0, p.song.from).map(n => ({ ...n, t: .1 })), ...cut.notes.map(n => ({ ...n, t: n.t + FIRST }))];
  return roll(FIRST + cut.run + REST, (c, s) => { const x = s - FIRST; frame(c, p, x < 0 || x >= cut.run ? Infinity : cut.at(x), x < 0 ? 1 : Math.max(0, Math.min(1, (x - cut.run - .1) / .35)), seed, Math.min(x, cut.run)); }, notes ?? null, far, codec);
}

// ---------- Their song ----------
export interface SongPost { whole: ReturnType<typeof wholeOf>; sides: (id: string | undefined) => readonly [Tone, Tone]; /** "Maya & Dan" */ title: string; /** "We wrote this song by kissing." */ by: string; /** "1:12" */ long: string; day: (at: number) => string; yours: string; foot: string; serif: string; tag: string }
/** As much of it as anybody listens to: the last thirty seconds there are, from the beginning of a chord */
const SONG = 30;
export async function filmSong(p: SongPost, far?: (part: number) => void, codec?: Codec): Promise<Blob | null> {
  if (!canFilm() || !p.whole.marks.length) return null; const marks = p.whole.marks, last = marks[marks.length - 1], end = last.t + last.secs, off = Math.max(0, Math.ceil((end - SONG) / CHORD) * CHORD), run = end - off, like = { serif: p.serif, yours: p.yours } as Post;
  await ready({ ...like, secs: p.long, fact: p.by, who: p.title } as Post); const notes = p.whole.notes.filter(n => n.t >= off - .01).map(n => ({ ...n, t: Math.max(0, n.t - off) + FIRST }));
  return roll(FIRST + run + REST, (c, s) => {
    const x = s - FIRST, on = x >= 0 && x < run, t = off + Math.max(0, Math.min(run - .01, x)), m = on ? marks.find(y => t < y.t + y.secs) ?? last : last, own = p.sides(m.sung.id), seed = seedOf(m.sung.kiss), { stage, first } = partAt(Math.floor(t / CHORD)), part = on ? (t - m.t) / m.secs : 1;
    paint(c, m.sung.kiss, seed, { w: W, h: H, at: .56, room: .74, full: .95, tall: .7, tones: on ? lit(stage, t, own, seed) : own }, Math.max(.05, part * (m.sung.kiss.ms / 1000)), { beat: on ? beatOf(stage, t, first) : 0 });
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.direction = RTL.test(p.by) ? 'rtl' : 'ltr'; const h = fit(c, like, p.by, 118, W - 130, true); let y = 190; face(c, like, p.by, h.px); for (const l of h.lines) { y += h.px * (TIED.test(l) ? 1.4 : 1.1); c.fillText(l, W / 2, y); }
    small(c, 42); c.fillText(on ? p.day(m.sung.at) : p.long, W / 2, 1586, W - 160); c.fillText(p.title, W / 2, 1644, W - 160); sign(c, like, p.foot);
  }, notes, far, codec);
}
