// A work as something to post (docs/draw-me.md): a picture the size of a story, and the ten seconds themselves as a clip. Drawn on this phone,
// nothing is uploaded, in the reader's own words.
import { wrap } from '../ticketImage.ts';
import { PAPER, type Drawing } from './ink.ts';
import { paint } from './paint.ts';
import { paint as paintKiss, seedOf, type Tone } from '../kiss/print.ts';
import type { Kiss } from '../kiss/kiss.ts';

export const W = 1080, H = 1920;
export interface Print { drawing: Drawing; color: { bg: string; paper: string; frame: string }; /** "Maya, according to Dan." */ head: string; title: string; by: string; how: string; note: string; sold: string | null; foot: string; cjk: boolean; serif: string }
const image = (src: string) => new Promise<HTMLImageElement | null>(done => { const i = new Image(); i.onload = () => done(i); i.onerror = () => done(null); i.src = src; });
const canvas = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
/** The frame in this color: what the page does with CSS, done once by hand */
async function framed(color: string, small = false): Promise<HTMLCanvasElement | null> {
  const n = small ? 'small' : 'frame', [m, is] = await Promise.all([image(`/frame/${n}.webp`), image(`/frame/${n}-is.webp`)]); if (!m || !is) return null; const w = is.width, h = is.height, cv = canvas(w, h), c = cv.getContext('2d')!;
  c.fillStyle = color; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'color-burn'; c.drawImage(m, 0, 0, w, h, 0, 0, w, h); c.globalCompositeOperation = 'screen'; c.drawImage(m, 0, h, w, h, 0, 0, w, h); c.globalCompositeOperation = 'destination-in'; c.drawImage(is, 0, 0); return cv;
}
const big = (c: CanvasRenderingContext2D, p: { cjk: boolean; serif: string }, px: number) => { c.font = `${p.cjk ? '700' : '400'} ${px}px ${p.serif}`; try { (c as any).letterSpacing = p.cjk ? '0px' : `${-0.024 * px}px`; } catch { /* older browsers: a little wider */ } };
const small = (c: CanvasRenderingContext2D, px: number, heavy = 500) => { c.font = `${heavy} ${px}px Inter, sans-serif`; try { (c as any).letterSpacing = '0px'; } catch { /* same */ } };
/** A headline on one line or two, the two as even as they get, as large as it may be */
function headline(c: CanvasRenderingContext2D, p: { cjk: boolean; serif: string }, text: string, room: number, most: number): { lines: string[]; px: number } {
  big(c, p, 100); const wide = (s: string) => c.measureText(s).width / 100, parts = /[\u3040-\u9fff]/.test(text) ? [...text] : text.split(/(?<= )/), one = wide(text); let best = [text], w = one;
  for (let i = 1; i < parts.length; i++) { const a = parts.slice(0, i).join('').trimEnd(), b = parts.slice(i).join(''); if (/^[、。，．！？!?,.」』）)]/.test(b)) continue; const m = Math.max(wide(a), wide(b)); if (m < w) { w = m; best = [a, b]; } }
  const lines = text.includes('\n') ? text.split('\n') : room / one >= most * .82 ? [text] : best; return { lines, px: Math.min(most, Math.floor(room / Math.max(...lines.map(wide)))) };
}
/** Everything but the drawing, once; then only the paper changes from frame to frame */
export async function stage(p: Print): Promise<{ draw: (c: CanvasRenderingContext2D, until: number, said: number) => void } | null> {
  const [wood, shade] = await Promise.all([framed(p.sold ? '#f3b92c' : p.color.frame), image('/frame/shadow.webp')]); if (!wood) return null;
  await Promise.all([document.fonts.load(`${p.cjk ? '700' : '400'} 100px ${p.serif}`, p.head + p.title), document.fonts.load('600 40px Inter', p.by), document.fonts.load('500 40px Inter', p.note)]).catch(() => {});
  const back = canvas(W, H), c = back.getContext('2d')!; c.fillStyle = p.color.bg; c.fillRect(0, 0, W, H); c.fillStyle = '#0f172a'; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  const { lines, px } = headline(c, p, p.head, W - 130, 128); big(c, p, px); lines.forEach((l, i) => c.fillText(l, W / 2, 196 + px * (.8 + i * 1.02)));
  // The plaque
  const card = canvas(W, H), k = card.getContext('2d')!, x0 = 130, w = W - 260, pad = 46; k.textAlign = 'left'; k.textBaseline = 'alphabetic'; let y = 0; const say: [() => void, string, number][] = [];
  if (p.title) { let s = 62, t: string[]; do { big(k, p, s); t = wrap(k, p.title, w - pad * 2); s -= 2; } while (t.length > 2 && s > 36); s += 2; for (const l of t) { y += s * 1.1; const at = y; say.push([() => { big(k, p, s); k.fillStyle = '#0f172a'; }, l, at]); } y += 8; }
  for (const [text, size, heavy, ink, gap] of [[p.by, 34, 600, '#0f172a', 16], [p.how, 29, 500, '#475569', 8], [p.note, 32, 500, '#1e293b', 22]] as const) { small(k, size, heavy); y += gap; for (const l of wrap(k, text, w - pad * 2)) { y += size * 1.34; const at = y; say.push([() => { small(k, size, heavy); k.fillStyle = ink; }, l, at]); } }
  let dot = 0; if (p.sold) { y += 24; small(k, 34, 600); y += 34 * 1.3; dot = y; const at = y, s = p.sold; say.push([() => { small(k, 34, 600); k.fillStyle = '#0f172a'; }, `\u2007\u2007${s}`, at]); }
  // The frame is as large as what's written leaves room for
  const h = y + pad * 1.05 + 20, fy = 196 + px * lines.length * 1.02 + 44, low = H - 190, fw = Math.min(840, (low - h - 24 - fy) * 1520 / 1844), fh = fw * 1844 / 1520, fx = (W - fw) / 2, top = fy + fh + 24 + Math.max(0, (low - (fy + fh + 24 + h)) * .35);
  if (shade) { c.globalAlpha = .62; c.drawImage(shade, fx - fw * .125, fy - fh * .095, fw * 1.25, fh * 1.25); c.globalAlpha = 1; } k.shadowColor = 'rgba(60,14,60,.24)'; k.shadowBlur = 50; k.shadowOffsetY = 26; k.fillStyle = '#fff'; k.beginPath(); k.roundRect(x0, top, w, h, 44); k.fill(); k.shadowColor = 'transparent';
  for (const [set, l, at] of say) { set(); k.fillText(l, x0 + pad, top + 20 + at); } if (dot) { k.fillStyle = '#e5304f'; k.beginPath(); k.arc(x0 + pad + 14, top + 20 + dot - 12, 15, 0, 7); k.fill(); }
  c.fillStyle = '#0f172a'; c.font = "400 62px 'Belluh Display', Georgia, serif"; try { (c as any).letterSpacing = '-1.5px'; } catch { /* same */ } c.fillText('Belluh', W / 2, 1812); small(c, 34, 600); c.fillText(p.foot, W / 2, 1868, W - 160);
  const sx = fx + fw * .17105, sy = fy + fh * .18818, sw = fw * .6579, sheetH = sw * PAPER.h / PAPER.w;
  return { draw: (d, until, said) => {
    d.drawImage(back, 0, 0); d.fillStyle = p.color.paper; d.fillRect(sx - 8, sy - 8, sw + 16, sheetH + 16); d.save(); d.beginPath(); d.rect(sx, sy, sw, sheetH); d.clip(); d.translate(sx, sy); d.scale(sw / PAPER.w, sw / PAPER.w); paint(d, p.drawing, until); d.restore();
    d.save(); d.beginPath(); d.rect(sx - 4, sy - 4, sw + 8, sheetH + 8); d.clip(); d.strokeStyle = 'rgba(40,14,48,.5)'; d.shadowColor = 'rgba(40,14,48,.42)'; d.shadowBlur = 26; d.shadowOffsetY = 9; d.lineWidth = 12; d.strokeRect(sx - 10, sy - 10, sw + 20, sheetH + 20); d.restore(); d.drawImage(wood, fx, fy, fw, fh);
    if (said > 0) { d.globalAlpha = said; d.drawImage(card, 0, (1 - said) * 40); d.globalAlpha = 1; }
  } };
}
export async function picture(p: Print): Promise<Blob | null> {
  try { const s = await stage(p); if (!s) return null; const cv = canvas(W, H), c = cv.getContext('2d')!; c.imageSmoothingQuality = 'high'; s.draw(c, Infinity, 1); return await new Promise(done => cv.toBlob(done, 'image/jpeg', .93)); } catch { return null; }
}

/** The clip: the finished thing first (that's what a feed shows), then an empty paper, the ten seconds in five, and the plaque. */
const FIRST = .7, DRAWN = 5.2, REST = 2.4;
export async function film(p: Print, fps = 30): Promise<Blob | null> {
  const E = (window as any).VideoEncoder, F = (window as any).VideoFrame; if (!E || !F) return null;
  try {
    const w = 720, h = 1280, config = { codec: 'avc1.64001f', width: w, height: h, bitrate: 3_000_000, framerate: fps, avc: { format: 'avc' } }; if (!(await E.isConfigSupported(config).catch(() => null))?.supported) return null;
    const [{ Muxer, ArrayBufferTarget }, s] = await Promise.all([import('mp4-muxer'), stage(p)]); if (!s) return null; const cv = canvas(w, h), c = cv.getContext('2d')!; c.imageSmoothingQuality = 'high'; c.scale(w / W, h / H);
    const muxer = new Muxer({ target: new ArrayBufferTarget(), video: { codec: 'avc', width: w, height: h, frameRate: fps }, fastStart: 'in-memory' }); let wrong: unknown = null; const enc = new E({ output: (chunk: any, meta: any) => muxer.addVideoChunk(chunk, meta), error: (e: unknown) => { wrong = e; } }); enc.configure(config);
    const pts = p.drawing.lines[p.drawing.lines.length - 1].pts, end = pts[pts.length - 1][2], all = Math.round((FIRST + DRAWN + REST) * fps), began = performance.now(); let was = '';
    for (let i = 0; i < all && !wrong; i++) {
      const t = i / fps, u = t - FIRST, until = u < 0 ? Infinity : (u / DRAWN) * end, said = u < 0 ? 1 : Math.max(0, Math.min(1, (u - DRAWN - .12) / .4)), now = `${until > end ? 'all' : until}${said}`; if (now !== was) { s.draw(c, until, 1 - (1 - said) ** 3); was = now; }
      const f = new F(cv, { timestamp: Math.round(i * 1e6 / fps), duration: Math.round(1e6 / fps) }); enc.encode(f, { keyFrame: i % 60 === 0 }); f.close(); if (enc.encodeQueueSize > 6 || i % 6 === 0) await new Promise(r => setTimeout(r, 0)); while (enc.encodeQueueSize > 12) await new Promise(r => setTimeout(r, 8));
      if (performance.now() - began > 40_000) { enc.close(); return null; }
    }
    await enc.flush(); enc.close(); if (wrong) return null; muxer.finalize(); return new Blob([muxer.target.buffer], { type: 'video/mp4' });
  } catch { return null; }
}
/** Out through the phone's own share sheet; on a computer it's saved. Null: they closed it again. */
export async function post(file: File, text: string): Promise<'shared' | 'saved' | null> {
  try { if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], text }); return 'shared'; } } catch (e) { if ((e as Error)?.name === 'AbortError') return null; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 8000); return 'saved';
}

/** A whole wall as one picture: everybody's, in as many rows as it takes */
export interface WallPrint { head: string; foot: string; bg: string; works: { drawing?: Drawing; /** Or a kiss, in the colors of its two halves (docs/kiss.md) */ kiss?: { kiss: Kiss; tones: readonly [Tone, Tone] }; frame: string; paper: string; name: string }[]; cjk: boolean; serif: string }
export async function wallPicture(p: WallPrint): Promise<Blob | null> {
  try {
    const works = p.works.slice(0, 20), n = works.length, colors = [...new Set(works.map(w => w.frame))], [woods, shade] = await Promise.all([Promise.all(colors.map(x => framed(x, n > 2))), image('/frame/shadow.webp')]); await Promise.all([document.fonts.load(`${p.cjk ? '700' : '400'} 100px ${p.serif}`, p.head), document.fonts.load('600 40px Inter', works.map(w => w.name).join(''))]).catch(() => {});
    const cv = canvas(W, H), c = cv.getContext('2d')!; c.imageSmoothingQuality = 'high'; c.fillStyle = p.bg; c.fillRect(0, 0, W, H); c.fillStyle = '#0f172a'; c.textAlign = 'center';
    const { lines, px } = headline(c, p, p.head, W - 130, 128); big(c, p, px); lines.forEach((l, i) => c.fillText(l, W / 2, 196 + px * (.8 + i * 1.02)));
    const from = 196 + px * lines.length * 1.02 + 56, to = 1734, name = n > 12 ? 25 : 31, widthIn = (k: number) => Math.min((W - 110) / k - 34, ((to - from) / Math.ceil(n / k) - name * 2.1) * 1520 / 1844);
    // Nobody yet: one empty frame, and in the middle of it room for the link
    if (!n) { const wood = await framed('#ffcf5e'), fw = 880, fh = fw * 1844 / 1520, x = (W - fw) / 2, y = from + (to - from - fh) / 2; if (shade) { c.globalAlpha = .55; c.drawImage(shade, x - fw * .125, y - fh * .095, fw * 1.25, fh * 1.25); c.globalAlpha = 1; } c.fillStyle = '#fffbef'; c.fillRect(x + fw * .168, y + fh * .186, fw * .664, fh * .682); if (wood) c.drawImage(wood, x, y, fw, fh); c.fillStyle = '#0f172a'; }
    const cols = [1, 2, 3, 4, 5].reduce((a, k) => (widthIn(k) > widthIn(a) + 6 ? k : a), 1), rows = Math.ceil(n / cols), fw = Math.min(820, widthIn(cols)), fh = fw * 1844 / 1520, step = n ? Math.min((to - from) / rows, fh + name * 2.6) : 0, y0 = from + (to - from - step * rows) / 2;
    works.forEach((w, i) => {
      const r = Math.floor(i / cols), inRow = r === rows - 1 ? n - r * cols : cols, x = W / 2 + ((i % cols) - (inRow - 1) / 2) * (fw + 34) - fw / 2, y = y0 + r * step; if (shade) { c.globalAlpha = .55; c.drawImage(shade, x - fw * .125, y - fh * .095, fw * 1.25, fh * 1.25); c.globalAlpha = 1; }
      const sx = x + fw * .17105, sy = y + fh * .18818, sw = fw * .6579; c.fillStyle = w.paper; c.fillRect(sx - 4, sy - 4, sw + 8, sw * 1.25 + 8); c.save(); c.beginPath(); c.rect(sx, sy, sw, sw * 1.25); c.clip(); c.translate(sx, sy); if (w.kiss) paintKiss(c, w.kiss.kiss, seedOf(w.kiss.kiss), { w: sw, h: sw * 1.25, at: .5, room: .9, tall: .86, tones: w.kiss.tones }, w.kiss.kiss.ms / 1000); else if (w.drawing) { c.scale(sw / PAPER.w, sw / PAPER.w); paint(c, w.drawing); } c.restore(); const wood = woods[colors.indexOf(w.frame)]; if (wood) c.drawImage(wood, x, y, fw, fh);
      small(c, name, 600); c.fillStyle = '#0f172a'; c.fillText(w.name, x + fw / 2, y + fh + name * 1.25, fw);
    });
    c.fillStyle = '#0f172a'; c.font = "400 62px 'Belluh Display', Georgia, serif"; try { (c as any).letterSpacing = '-1.5px'; } catch { /* same */ } c.fillText('Belluh', W / 2, 1812); small(c, 34, 600); c.fillText(p.foot, W / 2, 1868, W - 160);
    return await new Promise(done => cv.toBlob(done, 'image/jpeg', .93));
  } catch { return null; }
}
