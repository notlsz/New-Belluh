// A kiss as something to post (docs/kiss.md): the picture the size of a story, and the kiss itself as a clip, ring by ring with the seconds running.
// Drawn on this phone, nothing is uploaded, in the reader's own words.
import { paint, seedOf, type Tone } from './print.ts';
import type { Kiss } from './kiss.ts';
import { phrases } from '../phrases.ts';

export const W = 1080, H = 1920;
export interface Post { kiss: Kiss; tones: readonly [Tone, Tone]; /** "6.4 seconds", and how it's said while it's running */ secs: string; count: (s: number) => string; /** "Sam let go first." */ fact: string; /** "Maya & Sam, December 26, 2026" */ who: string; /** "First kiss of 2027" */ over?: string; yours: string; foot: string; serif: string; tag: string }
const INK = '#0f172a', SQUARE = /[\u3040-\u9fff\uac00-\ud7af]/, TIED = /[\u0600-\u06ff\u0900-\u0eff]/, RTL = /[\u0590-\u06ff]/;
const face = (c: CanvasRenderingContext2D, p: Post, text: string, px: number) => { const sq = SQUARE.test(text), tied = TIED.test(text) || RTL.test(text); c.font = `${sq ? '700' : '400'} ${px}px ${p.serif}`; try { (c as any).letterSpacing = sq || tied ? '0px' : `${-.024 * px}px`; } catch { /* a little wider */ } };
const small = (c: CanvasRenderingContext2D, px: number, heavy = 600) => { c.font = `${heavy} ${px}px Inter, sans-serif`; try { (c as any).letterSpacing = '0px'; } catch { /* same */ } };
/** As large as it goes on one line, or on two that are about as long */
function fit(c: CanvasRenderingContext2D, p: Post, text: string, most: number, room: number, two: boolean): { px: number; lines: string[] } {
  face(c, p, text, 100); const wide = (s: string) => c.measureText(s.trim()).width / 100, one = Math.min(most, room / wide(text)); if (!two || one >= most * .8) return { px: one, lines: [text] };
  const parts = phrases(text); let best = [text], w = wide(text); for (let i = 1; i < parts.length; i++) { const a = parts.slice(0, i).join(''), b = parts.slice(i).join(''), m = Math.max(wide(a), wide(b)); if (m < w) { w = m; best = [a.trim(), b.trim()]; } } return { px: Math.min(most, room / w), lines: best };
}
async function ready(p: Post): Promise<void> { const all = p.secs + p.fact + p.yours + (p.over ?? ''); await Promise.all([document.fonts.load(`${SQUARE.test(all) ? '700' : '400'} 100px ${p.serif}`, all), document.fonts.load('600 40px Inter', p.who), document.fonts.load("400 60px 'Belluh Display'", 'Belluh')]).catch(() => {}); }
/** One frame: `t` seconds into it; `said`, 0 to 1, how far what's written about it has come in */
function frame(c: CanvasRenderingContext2D, p: Post, t: number, said: number, seed: number): void {
  const secs = p.kiss.ms / 1000, on = t < secs, beat = on && t >= 1 ? Math.exp(-(t % 1) * 7) : 0; paint(c, p.kiss, seed, { w: W, h: H, at: .56, room: .74, full: .95, tall: .7, tones: p.tones }, t, { beat });
  c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.direction = RTL.test(p.fact) ? 'rtl' : 'ltr';
  const head = on ? p.count(t) : p.secs, h = fit(c, p, p.secs, 210, W - 130, false); let y = 200 + h.px * .8; face(c, p, head, h.px); c.fillText(head, W / 2, y);
  if (said > 0) {
    c.globalAlpha = said; const f = p.fact ? fit(c, p, p.fact, 92, W - 170, true) : null; y += h.px * .3; if (f) { face(c, p, p.fact, f.px); for (const l of f.lines) { y += f.px * (TIED.test(l) ? 1.4 : 1.12); c.fillText(l, W / 2, y); } }
    small(c, 38); if (p.over) c.fillText(p.over, W / 2, 1586, W - 160); c.fillText(p.who, W / 2, 1640, W - 160); c.globalAlpha = 1;
  }
  c.direction = 'ltr'; c.font = "400 62px 'Belluh Display', Georgia, serif"; try { (c as any).letterSpacing = '-1.5px'; } catch { /* same */ } c.fillText('Belluh', W / 2, 1774); small(c, 34); c.direction = RTL.test(p.yours) ? 'rtl' : 'ltr'; c.fillText(p.yours, W / 2, 1826, W - 140); c.direction = 'ltr'; c.fillText(p.foot, W / 2, 1874, W - 160);
}
export async function picture(p: Post): Promise<Blob | null> {
  try { await ready(p); const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d')!; c.imageSmoothingQuality = 'high'; frame(c, p, Infinity, 1, seedOf(p.kiss)); return await new Promise(done => cv.toBlob(done, 'image/jpeg', .93)); } catch { return null; }
}
/** The clip: the finished picture for a moment (that's what a feed shows), then all of it from the first ring, a long one faster, and what came of it. */
const FIRST = .6, REST = 2.8, LONGEST = 9;
export const canFilm = (): boolean => typeof (globalThis as any).VideoEncoder === 'function';
export async function film(p: Post, fps = 30): Promise<Blob | null> {
  const E = (window as any).VideoEncoder, F = (window as any).VideoFrame; if (!E || !F) return null;
  try {
    const w = 720, h = 1280, config = { codec: 'avc1.64001f', width: w, height: h, bitrate: 4_000_000, framerate: fps, avc: { format: 'avc' } }; if (!(await E.isConfigSupported(config).catch(() => null))?.supported) return null;
    const [{ Muxer, ArrayBufferTarget }] = await Promise.all([import('mp4-muxer'), ready(p)]), cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d')!; c.imageSmoothingQuality = 'high'; c.scale(w / W, h / H);
    const muxer = new Muxer({ target: new ArrayBufferTarget(), video: { codec: 'avc', width: w, height: h, frameRate: fps }, fastStart: 'in-memory' }); let wrong: unknown = null; const enc = new E({ output: (chunk: any, meta: any) => muxer.addVideoChunk(chunk, meta), error: (e: unknown) => { wrong = e; } }); enc.configure(config);
    const secs = p.kiss.ms / 1000, run = Math.min(LONGEST, secs), seed = seedOf(p.kiss), all = Math.round((FIRST + run + REST) * fps);
    for (let i = 0; i < all && !wrong; i++) {
      const s = i / fps, t = s < FIRST ? Infinity : ((s - FIRST) / run) * secs; frame(c, p, t, s < FIRST ? 1 : Math.max(0, Math.min(1, (s - FIRST - run - .1) / .35)), seed);
      const f = new F(cv, { timestamp: Math.round((i * 1e6) / fps), duration: Math.round(1e6 / fps) }); enc.encode(f, { keyFrame: i % (fps * 2) === 0 }); f.close(); if (enc.encodeQueueSize > 6 || i % 6 === 0) await new Promise(r => setTimeout(r, 0));
    }
    await enc.flush(); enc.close(); if (wrong) return null; muxer.finalize(); return new Blob([muxer.target.buffer], { type: 'video/mp4' });
  } catch { return null; }
}
