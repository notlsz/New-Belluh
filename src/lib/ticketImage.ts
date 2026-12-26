// A ticket as a picture to send: the size of a story, drawn on this device (nothing is uploaded), in the reader's own words.
import { emojiKey } from './emoji3d';

export interface TicketPicture { itsOn: string; when: string; title: string; admit: string; two: string; no: string | null; icons: string[]; cjk: boolean; serif: string; /** Under the name, where somebody can find one of these */ foot?: string }
const W = 1080, H = 1920;

const load = (src: string) => new Promise<HTMLImageElement | null>(done => { const i = new Image(); i.onload = () => done(i); i.onerror = () => done(null); i.src = src; });
/** Breaks a line where it no longer fits: between words, or between characters where a language has no spaces */
export function wrap(c: CanvasRenderingContext2D, text: string, width: number): string[] {
  const parts = /[\u3040-\u9fff]/.test(text) ? [...text] : text.split(/(?<= )/), out: string[] = [];
  let line = '';
  for (const p of parts) { if (line && c.measureText(line + p.trimEnd()).width > width) { out.push(line.trimEnd()); line = p; } else line += p; }
  if (line.trim()) out.push(line.trimEnd());
  return out;
}

export async function ticketImage(t: TicketPicture): Promise<Blob | null> {
  try {
    const face = `${t.cjk ? '700' : '400'} 100px ${t.serif}`;
    await Promise.all([document.fonts.load(face, `${t.itsOn}${t.title}${t.admit}`), document.fonts.load('600 40px Inter', t.when)]).catch(() => {});
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const c = cv.getContext('2d'); if (!c) return null;
    const big = (px: number) => { c.font = `${t.cjk ? '700' : '400'} ${px}px ${t.serif}`; try { (c as any).letterSpacing = t.cjk ? '0px' : `${-0.026 * px}px`; } catch { /* older browsers: a little wider */ } };
    const small = (px: number) => { c.font = `600 ${px}px Inter, sans-serif`; try { (c as any).letterSpacing = '0px'; } catch { /* same */ } };
    c.fillStyle = '#f7a8d3'; c.fillRect(0, 0, W, H);

    // "It's on.", as large as the width allows; a sentence goes on two lines, below what a story's own buttons cover
    c.fillStyle = '#0f172a'; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    const long = [...t.itsOn].length > (t.cjk ? 9 : 15); let px = long ? 204 : 270, head = [t.itsOn]; big(px);
    const over = () => { head = long ? wrap(c, t.itsOn, W - 150) : [t.itsOn]; return head.length > 2 || head.some(l => c.measureText(l).width > W - 150); };
    while (over() && px > 90) { px -= 6; big(px); }
    head.forEach((l, i) => c.fillText(l, W / 2, long ? 222 + px * (0.8 + i * 1.04) : 470));
    // What the evening is
    const pics = (await Promise.all(t.icons.slice(0, 2).map(e => load(`/emoji/big/${emojiKey(e)}.webp`)))).filter((x): x is HTMLImageElement => !!x);
    const at = pics.length > 1 ? (long ? [[350, 850, 346, -8], [700, 884, 260, 9]] : [[330, 740, 400, -8], [690, 790, 300, 9]]) : [[540, 760, 420, -6]];
    pics.forEach((im, i) => { const [x, y, s, r] = at[i]; c.save(); c.translate(x, y); c.rotate((r * Math.PI) / 180); c.shadowColor = 'rgba(80,16,60,.22)'; c.shadowBlur = 40; c.shadowOffsetY = 26; c.drawImage(im, -s / 2, -s / 2, s, s); c.restore(); });

    // The ticket: white stock, two bites, a dotted line
    const x0 = 80, y0 = 1080, w = W - 160, h = 420, r = 62, cut = x0 + w - 262, bite = 34;
    c.save(); c.shadowColor = 'rgba(120,20,90,.24)'; c.shadowBlur = 80; c.shadowOffsetY = 50; c.fillStyle = '#fff'; c.beginPath();
    c.moveTo(x0 + r, y0); c.lineTo(cut - bite, y0); c.arc(cut, y0, bite, Math.PI, 0, true); c.lineTo(x0 + w - r, y0); c.arcTo(x0 + w, y0, x0 + w, y0 + r, r); c.lineTo(x0 + w, y0 + h - r); c.arcTo(x0 + w, y0 + h, x0 + w - r, y0 + h, r);
    c.lineTo(cut + bite, y0 + h); c.arc(cut, y0 + h, bite, 0, Math.PI, true); c.lineTo(x0 + r, y0 + h); c.arcTo(x0, y0 + h, x0, y0 + h - r, r); c.lineTo(x0, y0 + r); c.arcTo(x0, y0, x0 + r, y0, r); c.closePath(); c.fill(); c.restore();
    c.fillStyle = '#f3b6d8'; for (let y = y0 + 62; y < y0 + h - 50; y += 22) { c.beginPath(); c.arc(cut, y, 4.5, 0, 7); c.fill(); }
    c.textAlign = 'left'; const room = cut - x0 - 62 - 40; let s = 82, lines: string[];
    do { big(s); lines = wrap(c, t.title, room); s -= 4; } while (lines.length > 3 && s > 40);
    s += 4; const lh = s * 1.06, top = y0 + (h - (46 + 26 + lines.length * lh)) / 2;
    small(38); c.fillStyle = '#b03a86'; c.fillText(t.when, x0 + 62, top + 38, room + 30);
    big(s); c.fillStyle = '#0f172a'; lines.forEach((l, i) => c.fillText(l, x0 + 62, top + 46 + 26 + lh * i + s * 0.8));
    const mid = (cut + x0 + w) / 2; c.textAlign = 'center'; big(74); c.fillText(t.admit, mid, y0 + h / 2 - (t.no ? 22 : 0), 220); c.fillText(t.two, mid, y0 + h / 2 + (t.no ? 54 : 76), 220);
    if (t.no) { small(34); c.fillStyle = '#b03a86'; c.fillText(t.no, mid, y0 + h / 2 + 122); }
    // Who printed it
    c.fillStyle = '#0f172a'; c.font = `400 68px 'Belluh Display', Georgia, serif`; try { (c as any).letterSpacing = '-1.6px'; } catch { /* same */ } c.fillText('Belluh', W / 2, t.foot ? 1716 : 1744);
    if (t.foot) { small(36); c.fillText(t.foot, W / 2, 1786, W - 160); }
    return await new Promise(done => cv.toBlob(done, 'image/png'));
  } catch { return null; }
}

/** Sends the ticket as a picture where the phone can, and as words everywhere else. 'copied' means they still have to paste it. */
export async function shareTicket(text: string, picture: () => Promise<Blob | null>): Promise<'shared' | 'copied' | null> {
  const blob = await picture(), file = blob ? new File([blob], 'ticket.png', { type: 'image/png' }) : null;
  try {
    if (file && navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], text }); return 'shared'; }
    if (navigator.share) { await navigator.share({ text }); return 'shared'; }
  } catch (e) { if ((e as Error)?.name === 'AbortError') return null; }
  try { await navigator.clipboard.writeText(text); return 'copied'; } catch { return null; }
}
