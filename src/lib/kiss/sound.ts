// Plays what a kiss sounds like (docs/kiss-song.md), out of the phone while it's happening or into a file for whoever posts it. The notes come from song.ts; what they're played on is
// recorded: an upright piano, a harp, cellos, violas, violins and bells from VSCO 2 Community Edition (CC0), cut and tuned by scripts/kiss-sounds.py. The drums and the twelve voices are made there too.
import { BANK, BANK_V } from './bank.ts';
import { awake, ears, wake } from './ear.ts';
import type { Inst, Note } from './song.ts';

const RATE = 44_100;
/** How loud each of them is in the room, and how much of the room is heard with them */
const LEVEL: Record<Inst, [number, number]> = { p: [1.2, .28], h: [1.0, .42], c: [.74, .34], a: [.55, .42], v: [.74, .44], g: [.66, .5], o: [.62, .7], t: [.9, .3], sub: [.5, 0], heart: [.6, .06], kick: [1.15, .04], clap: [1.0, .24], hat: [1.0, .05], open: [.95, .1], shak: [1.0, .08], crash: [1.0, .3], rise: [1.1, .3] };
const KEYED: Partial<Record<Inst, [string, number][]>> = {}; for (const k of Object.keys(BANK)) { const m = /^([phcavgot])(\d+)$/.exec(k); if (m) (KEYED[m[1] as Inst] ??= []).push([k, BANK[k][3]!]); }
/** The recording that's closest to a note, and how much faster it has to run */
const from = (i: Inst, m: number): [string, number] | null => { const all = KEYED[i]; if (!all) return i in BANK ? [i, 1] : null; let best = all[0]; for (const x of all) if (Math.abs(x[1] - m) < Math.abs(best[1] - m)) best = x; return [best[0], 2 ** ((m - best[1]) / 12)]; };

type Files = [AudioBuffer | null, AudioBuffer | null]; const files: Files = [null, null], skew = [0, 0]; let coming: Promise<boolean> | null = null;
/** Where the tick at the start of the file ended up: each browser leaves another bit of silence in front of what it unpacks */
const tick = (b: AudioBuffer): number => { const d = b.getChannelData(0); let most = 0; const n = Math.min(d.length, Math.round(b.sampleRate * .16)); for (let i = 0; i < n; i++) most = Math.max(most, Math.abs(d[i])); for (let i = 0; i < n; i++) if (Math.abs(d[i]) > most * .4) return i / b.sampleRate; return .03; };
/** The two files, once: the piano and the harp are the smaller one, and enough to begin with */
export function fetchBank(): Promise<boolean> {
  return (coming ??= (async () => { const C = (window as any).OfflineAudioContext ?? (window as any).webkitOfflineAudioContext, c: OfflineAudioContext = new C(1, 1, RATE); const get = async (i: 0 | 1) => { const r = await fetch(`/sounds/kiss-${i + 1}.mp3?${BANK_V}`); if (!r.ok) throw new Error(String(r.status)); const b = await c.decodeAudioData(await r.arrayBuffer()); skew[i] = tick(b); files[i] = b; }; await get(0); await get(1); return true; })().catch(() => { coming = null; return false; }));
}
export const ready = (): boolean => !!files[0];

/** The room: a small hall, two and a half seconds long. The same one every time. */
function hall(c: BaseAudioContext): AudioBuffer {
  const secs = 2.6, n = Math.round(secs * c.sampleRate), b = c.createBuffer(2, n, c.sampleRate); let a = 20261226; const r = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 2147483648 - 1; };
  for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let low = 0, lower = 0; for (let i = 0; i < n; i++) { const t = i / c.sampleRate, k = Math.max(.045, .5 * Math.exp(-t * 1.9)); low += k * (r() - low); lower += .012 * (low - lower); d[i] = (low - lower) * Math.exp(-t * 2.5) * Math.min(1, t / .012) * (1 / Math.sqrt(k)) * .5; } }
  return b;
}
/** Straight up to four fifths, and rounded from there: nothing ever gets past the top */
const SOFT = (() => { const n = 2049, c = new Float32Array(n), k = .72; for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1, a = Math.abs(x) * 1.5; c[i] = Math.sign(x) * (a <= k ? a : k + (.985 - k) * Math.tanh((a - k) / (.985 - k))); } return c; })();
/** Everything between the instruments and the ear */
export class Room {
  readonly c: BaseAudioContext; private dry: GainNode; private wet: GainNode; readonly out: GainNode; private live = new Set<{ stop: (at: number, over: number) => void; end: number }>();
  constructor(c: BaseAudioContext, to: AudioNode = c.destination, loud = 1) {
    this.c = c; this.dry = c.createGain(); this.wet = c.createGain(); this.out = c.createGain(); this.out.gain.value = loud;
    const room = c.createConvolver(); room.normalize = false; room.buffer = hall(c); const back = c.createGain(); back.gain.value = .5; const late = c.createDelay(.1); late.delayTime.value = .016; const thin = c.createBiquadFilter(); thin.type = 'highpass'; thin.frequency.value = 260; this.wet.connect(late).connect(room).connect(thin).connect(back);
    const air = c.createBiquadFilter(); air.type = 'highshelf'; air.frequency.value = 3800; air.gain.value = 6; const mud = c.createBiquadFilter(); mud.type = 'peaking'; mud.frequency.value = 330; mud.Q.value = .7; mud.gain.value = -3.5;
    // Loud where it's loud: only the very top is held down, and by hand, because a browser's own turns everything up again behind it
    const into = c.createGain(), glue = c.createDynamicsCompressor(), after = c.createGain(), lid = c.createWaveShaper(); into.gain.value = .33; glue.threshold.value = -15; glue.knee.value = 12; glue.ratio.value = 2.2; glue.attack.value = .02; glue.release.value = .2; after.gain.value = .66;
    lid.curve = SOFT; lid.oversample = '2x'; this.dry.connect(mud); back.connect(mud); mud.connect(air).connect(into).connect(glue).connect(after).connect(lid).connect(this.out).connect(to);
  }
  /** One note, `at` on this clock */
  play(n: Note, at: number): void {
    const { c } = this, [level, room] = LEVEL[n.i], g = c.createGain(), v = level * n.v ** 1.35, stops: AudioScheduledSourceNode[] = []; let tail = .12, end = at + n.d;
    if (n.i === 'sub' || n.i === 'heart') {
      const f = 440 * 2 ** ((n.m - 69) / 12), o = c.createOscillator(), low = c.createGain(); o.type = 'sine';
      if (n.i === 'heart') { o.frequency.setValueAtTime(150, at); o.frequency.exponentialRampToValueAtTime(62, at + .11); g.gain.setValueAtTime(.0001, at); g.gain.exponentialRampToValueAtTime(v, at + .01); g.gain.exponentialRampToValueAtTime(.0001, at + .2); end = at + .22; o.connect(g); stops.push(o); }
      else { // A telephone can't play what's down there, so it gets the two notes above it as well
        o.frequency.value = f; low.gain.value = 1; o.connect(low).connect(g); for (const [k, x] of [[2, .34], [3, .12]] as const) { const h = c.createOscillator(), w = c.createGain(); h.type = 'triangle'; h.frequency.value = f * k; w.gain.value = x; h.connect(w).connect(g); stops.push(h); } stops.push(o);
        g.gain.setValueAtTime(.0001, at); g.gain.exponentialRampToValueAtTime(v, at + .014); g.gain.setTargetAtTime(v * .55, at + .05, .35); tail = .05; g.gain.setTargetAtTime(.0001, end - .02, .018); end += .12; }
    } else {
      const got = from(n.i, n.m); if (!got) return; const [file, start, long] = BANK[got[0]], b = files[file - 1]; if (!b) return; const s = c.createBufferSource(); s.buffer = b; s.playbackRate.value = got[1]; const most = long / got[1], a = n.a ?? 0;
      tail = n.i === 'p' ? .22 : n.i === 'h' ? .3 : n.i === 'c' || n.i === 'v' || n.i === 'a' || n.i === 'o' ? .2 : .06; if (a > .02) { g.gain.setValueAtTime(.0001, at); g.gain.linearRampToValueAtTime(v, at + a); } else g.gain.setValueAtTime(v, at);
      const held = Math.min(n.d, most); end = at + held; g.gain.setTargetAtTime(.0001, Math.max(at + a, end - .01), tail / 3); s.connect(g); s.start(at, Math.max(0, start + skew[file - 1]), long); s.stop(end + tail * 1.6); end += tail * 1.6;
    }
    let to: AudioNode = g; if (n.pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, n.pan)); g.connect(p); to = p; } to.connect(this.dry); if (room) { const w = c.createGain(); w.gain.value = room; to.connect(w).connect(this.wet); }
    if (n.i === 'sub' || n.i === 'heart') for (const o of stops) { o.start(at); o.stop(end + .02); }
    const it = { end, stop: (t: number, over: number) => { if (t >= end) return; try { g.gain.cancelScheduledValues(Math.max(t, at)); g.gain.setTargetAtTime(.0001, Math.max(t, at), over / 3); } catch { /* it's over already */ } } }; this.live.add(it); if (this.live.size > 90) for (const x of this.live) if (x.end < c.currentTime) this.live.delete(x);
  }
  /** Everybody lets go: what's still to come doesn't, and what's sounding fades */
  hush(at: number, over = .28): void { for (const x of this.live) x.stop(at, over); this.live.clear(); }
}

// ---------- Out loud ----------
let room: Room | null = null;
export const roomHere = (): Room | null => { const c = ears(); return c ? (room?.c === c ? room : (room = new Room(c))) : null; };
export const nowHere = (): number => ears()?.currentTime ?? 0;
/** Both files are here and the phone is awake: what's asked for now is heard now */
export const heard = (): boolean => awake() && ready();
/** A score, from its beginning. Call it from a tap. Gives back how to stop it and how far it's got. One thing is heard at a time: whatever was playing stops, and so does this once nobody's
 *  looking at the page. `over` is told whether it got to its end. */
export interface Playing { stop: () => void; /** Seconds into it, 0 until it's really begun */ at: () => number }
let other: (() => void) | null = null;
export function playAll(notes: readonly Note[], secs: number, over?: (ended: boolean) => void): Playing | null {
  const c = wake(); if (!c) return null; other?.(); void fetchBank(); const r = roomHere()!, all = [...notes].sort((a, b) => a.t - b.t); let i = 0, t0 = 0, id = 0, off = false;
  const stop = () => { if (off) return; off = true; clearTimeout(id); r.hush(c.currentTime, .35); document.removeEventListener('visibilitychange', away); if (other === give) other = null; }, give = () => { if (off) return; stop(); over?.(false); }, away = () => { if (document.hidden) give(); }; other = give; document.addEventListener('visibilitychange', away);
  const go = () => { if (off) return; if (!files[0] || !files[1] || c.state !== 'running') { id = window.setTimeout(go, 50); return; } if (!t0) t0 = c.currentTime + .08; const till = c.currentTime + .55; while (i < all.length && t0 + all[i].t < till) { r.play(all[i], Math.max(c.currentTime, t0 + all[i].t)); i++; } if (c.currentTime - t0 >= secs) { stop(); over?.(true); return; } id = window.setTimeout(go, 90); }; go();
  return { stop, at: () => (t0 ? Math.max(0, c.currentTime - t0) : 0) };
}
/** The same, into memory, faster than it's played */
export async function record(notes: readonly Note[], secs: number, rate = 48_000): Promise<AudioBuffer | null> {
  if (!(await fetchBank())) return null; const C = (window as any).OfflineAudioContext ?? (window as any).webkitOfflineAudioContext; const c: OfflineAudioContext = new C(2, Math.ceil(secs * rate), rate), r = new Room(c); for (const n of notes) if (n.t >= 0 && n.t < secs) r.play(n, n.t + .002); return c.startRendering();
}
