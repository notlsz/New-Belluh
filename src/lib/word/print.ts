// The day as something to post (docs/dont-say-it.md): a picture the size of a story on the day's color, the word blacked out, and what's owed in a heap.
// Drawn on this phone, nothing is uploaded, and the word isn't in it anywhere, not even in the file's name.
import { emojiKey } from '../emoji3d';
import { phrases } from '../phrases.ts';
import { linesIn, type Greeting } from './greetings.ts';
import { Heap } from './heap.ts';
import { SQUARE } from './say.ts';

export const W = 1080, H = 1920;
export interface Print { /** With {x} where the word would be */ head: string; /** Only for how long the black is */ word: string; under?: string; pic: string; n: number; bg: string; foot: string; serif: string }
const image = (src: string) => new Promise<HTMLImageElement | null>(done => { const i = new Image(); i.onload = () => done(i); i.onerror = () => done(null); i.src = src; });
type Bit = { t: string; bar: boolean; glue: boolean };
/** Pieces that stay whole: words where there are spaces, phrases where there are none, and the black bar with whatever leans on it */
function bits(head: string, words: string[]): Bit[] {
  const out: Bit[] = [], put = (t: string, bar = false) => { if (!t) return; out.push({ t, bar, glue: out.length > 0 && (/\d\s?$/.test(out[out.length - 1].t) && !bar /* a number and what it counts */ || !/\s$/.test(out[out.length - 1].t) && !/^\s/.test(t) && !(SQUARE.test(t) && !/^[、。，！？」』”’.!?,»)]/.test(t) && !out[out.length - 1].bar && !bar)) }); };
  head.split('{x}').forEach((part, i) => { if (i) put(words[0], true); for (const p of SQUARE.test(part) && !/[\uac00-\ud7af]/.test(part) ? phrases(part) : part.split(/(?<=\s)/)) put(p); }); return out;
}
export async function picture(p: Print): Promise<Blob | null> {
  try {
    // Characters fill their square, letters that hold on to each other can't be set tighter, and some are read from the right
    const cjk = SQUARE.test(p.head), tied = /[\u0600-\u06ff\u0900-\u0eff]/.test(p.head), rtl = /[\u0590-\u06ff]/.test(p.head);
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d')!; c.imageSmoothingQuality = 'high'; c.fillStyle = p.bg; c.fillRect(0, 0, W, H);
    const face = `${cjk ? '700' : '400'} 100px ${p.serif}`; const [pic] = await Promise.all([image(`/emoji/big/${emojiKey(p.pic)}.webp`), document.fonts.load(face, p.head).catch(() => {}), document.fonts.load("400 60px 'Belluh Display'", 'Belluh').catch(() => {}), document.fonts.load('600 40px Inter', p.foot).catch(() => {})]);
    const all = bits(p.head, ['█']), long = Math.max(2.1, Math.min(5.4, [...p.word].length * (SQUARE.test(p.word) ? .98 : .56))), set = (px: number) => { c.font = `${cjk ? '700' : '400'} ${px}px ${p.serif}`; try { (c as any).letterSpacing = cjk || tied || rtl ? '0px' : `${-.026 * px}px`; } catch { /* an older browser: a little wider */ } };
    const wide = (b: Bit, px: number) => (b.bar ? long * px * .92 : c.measureText(b.t).width), room = W - 150, tall = cjk ? 1.24 : tied ? 1.4 : rtl ? 1.14 : 1.04;
    // As large as five lines and a little more than a third of the picture allow
    let px = 190, lines: Bit[][] = []; for (; px > 60; px -= 4) {
      set(px); lines = [[]]; let x = 0, over = false; for (let i = 0; i < all.length; i++) { let w = 0, j = i; do { w += wide(all[j], px); j++; } while (j < all.length && all[j].glue); if (w > room + px * .3) over = true; if (x && x + w > room + px * .1) { lines.push([]); x = 0; } for (; i < j; i++) { lines[lines.length - 1].push(all[i]); } i--; x += w; }
      if (!over && lines.length <= 5 && lines.length * px * tall < H * .4) break;
    }
    set(px); c.textBaseline = 'alphabetic'; c.fillStyle = '#0f172a'; let y = 210 + px * (tied ? 1 : .8); if (rtl) c.direction = 'rtl'; c.textAlign = rtl ? 'right' : 'left';
    for (const l of lines) { let x = 75; for (const b of l) { const w = wide(b, px); if (b.bar) { c.fillStyle = '#0b0b0c'; c.beginPath(); c.roundRect(rtl ? W - x - w : x, y - px * .74, w, px * .92, px * .07); c.fill(); c.fillStyle = '#0f172a'; } else c.fillText(b.t, rtl ? W - x : x, y); x += w + (b.bar ? px * .04 : 0); } y += px * tall; }
    if (p.under) { c.font = '600 44px Inter, sans-serif'; try { (c as any).letterSpacing = '0px'; } catch { /* same */ } c.fillText(p.under, rtl ? W - 79 : 79, y + 18, room); y += 60; }
    const top = Math.max(y + 20, H * .44), low = 1716, h = new Heap(W - 60, low - top); let s = 20261226; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; h.put(Array.from({ length: Math.min(60, p.n) }, (_, i) => String(i)), rnd); h.settle(900);
    if (pic) for (const b of h.balls) { const d = b.r * 2.16; c.save(); c.translate(30 + b.x, top + b.y); c.rotate(b.a); c.drawImage(pic, -d / 2, -d / 2, d, d); c.restore(); }
    c.fillStyle = '#0f172a'; c.direction = 'ltr'; c.textAlign = 'center'; c.font = "400 62px 'Belluh Display', Georgia, serif"; try { (c as any).letterSpacing = '-1.5px'; } catch { /* same */ } c.fillText('Belluh', W / 2, 1812); c.font = '600 34px Inter, sans-serif'; try { (c as any).letterSpacing = '0px'; } catch { /* same */ } c.fillText(p.foot, W / 2, 1868, W - 160);
    return await new Promise(done => cv.toBlob(done, 'image/jpeg', .93));
  } catch { return null; }
}
/** "Happy New ████!", the size of a story: the greeting as large as it goes, the word under its bar, and when it may be said */
export async function hello(p: { g: Greeting; free: boolean; under: string; bg: string; foot: string; face: string; serif: string }): Promise<Blob | null> {
  try {
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d')!; c.imageSmoothingQuality = 'high'; c.fillStyle = p.bg; c.fillRect(0, 0, W, H);
    const rtl = /^(ar|he)/.test(p.g.tag), square = SQUARE.test(p.g.text.join('')), all = p.g.text.join(''), weight = square ? 700 : 400, dry = /^(ar|id|ms|bn|tr)/.test(p.g.tag), pics = p.free ? ['🎉', dry ? '🌟' : '🥂', '✨', dry ? '🎉' : '💋'] : ['🤐', dry ? '✨' : '🥂', '🎉', '🤐'];
    const [drawn] = await Promise.all([Promise.all(pics.map(e => image(`/emoji/big/${emojiKey(e)}.webp`))), document.fonts.load(`${weight} 100px ${p.face}`, all).catch(() => {}), document.fonts.load(`${weight} 60px ${p.serif}`, p.under + 'Belluh').catch(() => {}), document.fonts.load('600 40px Inter', p.foot).catch(() => {})]);
    const lines = linesIn(p.g).map(l => ({ ...l, text: l.bits.map(b => b[0]).join('') })), tied = /[\u0600-\u06ff\u0900-\u0eff]/.test(all), face = (px: number, f = p.face) => { c.font = `${weight} ${px}px ${f}`; try { (c as any).letterSpacing = square || tied || rtl ? '0px' : `${-.026 * px}px`; } catch { /* a little wider */ } };
    face(100); const px = Math.min(square ? 270 : tied ? 250 : 330, (W - 150) / Math.max(...lines.map(l => c.measureText(l.text).width + 6)) * 100), tall = square ? 1.22 : tied ? 1.42 : 1.09; c.textBaseline = 'alphabetic'; if (rtl) c.direction = 'rtl'; c.textAlign = 'left';
    // A piece at a time, from the side it's read from
    const put = (t: string, x: number, y: number) => { const long = c.measureText(t).width; c.textAlign = rtl ? 'right' : 'left'; c.fillText(t, rtl ? W - x : x, y); return long; };
    face(px); let y = 215 + px * (square ? .96 : tied ? 1.05 : .8);
    for (const l of lines) {
      c.fillStyle = '#0b0b0c'; if (p.free) put(l.text, 75, y); else { let x = 75; for (const [t, word] of l.bits) { const m = c.measureText(t); if (!word) { x += put(t, x, y); continue; } const up = m.actualBoundingBoxAscent + px * .035, down = Math.max(px * .03, m.actualBoundingBoxDescent + px * .05); c.beginPath(); c.roundRect(rtl ? W - x - m.width : x, y - up, m.width, up + down, px * .06); c.fill(); x += m.width + px * .045; } }
      y += px * tall;
    }
    // When it may be said, on as many lines as it needs
    const small = 74, room = W - 150, parts = phrases(p.under); face(small, p.serif); c.fillStyle = '#0f172a'; let line = '', rows: string[] = []; for (const x of parts) { if (line && c.measureText((line + x).trim()).width > room) { rows.push(line.trim()); line = x; } else line += x; } rows.push(line.trim()); y += px * (square ? .2 : tied ? .42 : .24) - px * tall + small * 1.35; if (!p.free) for (const r of rows) { put(r, 79, y); y += small * (square || tied ? 1.36 : 1.12); }
    const top = Math.max(y + 10, H * .44), low = 1716, h = new Heap(W - 60, low - top); let s = 20261231; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; h.put(Array.from({ length: 26 }, (_, i) => String(i)), rnd); h.settle(900);
    h.balls.forEach((b, i) => { const im = drawn[i % drawn.length]; if (!im) return; const d = b.r * 2.16; c.save(); c.translate(30 + b.x, top + b.y); c.rotate(b.a); c.drawImage(im, -d / 2, -d / 2, d, d); c.restore(); });
    c.fillStyle = '#0f172a'; c.direction = 'ltr'; c.textAlign = 'center'; c.font = "400 62px 'Belluh Display', Georgia, serif"; try { (c as any).letterSpacing = '-1.5px'; } catch { /* same */ } c.fillText('Belluh', W / 2, 1812); c.font = '600 34px Inter, sans-serif'; try { (c as any).letterSpacing = '0px'; } catch { /* same */ } c.fillText(p.foot, W / 2, 1868, W - 160);
    return await new Promise(done => cv.toBlob(done, 'image/jpeg', .93));
  } catch { return null; }
}
/** Out through the phone's own share sheet; on a computer the picture is saved and the words are on the clipboard. Null: they closed it again. */
export async function post(file: File, text: string): Promise<'shared' | 'saved' | null> {
  try { if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], text }); return 'shared'; } } catch (e) { if ((e as Error)?.name === 'AbortError') return null; }
  try { await navigator.clipboard.writeText(text); } catch { /* the picture is what counts */ } const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 8000); return 'saved';
}
