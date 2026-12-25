// Asks the eye (eye.worker.ts) to look at a picture. The first question downloads it: half a megabyte, kept by the browser.

/** A person cut out and laid on the sheet every face is laid on: shades of grey, and how solid each place is */
export interface Look {
  w: number; h: number; grey: Uint8Array; solid: Uint8Array;
  /** How far the face is turned (0 is straight at it, 1 is a profile) */
  turned: number;
  /** From the eyes to the mouth, as a part of the picture's short side */
  size: number;
  /** How bright the person was, 0 to 1, and where on the sheet the photo ended */
  light: number; ends: number;
  sure: number; open: number;
}
type Answer = { ok: boolean; look?: Look | null; rgba?: ArrayBuffer; error?: string };

let worker: Worker | null = null, asked = 0;
const waiting = new Map<number, (a: Answer) => void>();
const base = () => new URL('/half/', window.location.origin).href;

function ask(m: object, move: Transferable[] = []): Promise<Answer> {
  if (!worker) {
    worker = new Worker(new URL('./eye.worker.ts', import.meta.url), { type: 'module', name: 'belluh-half' });
    worker.onmessage = (e: MessageEvent<Answer & { id: number }>) => { waiting.get(e.data.id)?.(e.data); waiting.delete(e.data.id); };
    worker.onerror = () => { waiting.forEach(done => done({ ok: false, error: 'worker' })); waiting.clear(); worker = null; };
  }
  const id = ++asked;
  return new Promise(done => { waiting.set(id, done); worker!.postMessage({ id, base: base(), ...m }, move); });
}
/** Fetches it ahead, while someone is still reading. False when it can't be had. */
export const wakeEye = async (): Promise<boolean> => { try { return (await ask({})).ok; } catch { return false; } };
export const closeEye = () => { worker?.terminate(); worker = null; waiting.forEach(done => done({ ok: false })); waiting.clear(); };

/** Null when there's no face in it; an error when the eye couldn't be opened. `steady` and `again` are for a camera. */
export async function lookAt(img: ImageData, o: { width?: number; steady?: number; again?: boolean } = {}): Promise<Look | null> {
  const a = await ask({ rgba: img.data.buffer, w: img.width, h: img.height, ...o }, [img.data.buffer]);
  if (!a.ok) throw new Error(a.error ?? 'eye');
  return a.look ?? null;
}
