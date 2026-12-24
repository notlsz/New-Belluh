// The eye behind Other Half (native/half/half.c), in a thread of its own so the camera never stutters. A picture comes in
// and a cut-out goes back; nothing is sent anywhere, and nothing about a face is kept once it's drawn.
interface Eye { memory: WebAssembly.Memory; wake: (at: number) => number; room: (n: number) => number; photo: (w: number, h: number) => number; find: () => number; face: (i: number) => number; cut: (w: number, steady: number) => number; said: () => number }
let eye: Promise<Eye> | null = null;

/** A module of one vector instruction: a browser that takes it gets the build that's three times as fast */
const vectors = () => WebAssembly.validate(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11]));

async function open(base: string): Promise<Eye> {
  const get = async (f: string) => { const r = await fetch(base + f); if (!r.ok) throw new Error(`${f} ${r.status}`); return r.arrayBuffer(); };
  const [code, nets] = await Promise.all([get(vectors() ? 'half.wasm' : 'half-plain.wasm'), get('half.bin')]);
  const x = (await WebAssembly.instantiate(code, {})).instance.exports as unknown as Eye, at = x.room(nets.byteLength);
  new Uint8Array(x.memory.buffer, at, nets.byteLength).set(new Uint8Array(nets));
  if (!x.wake(at)) throw new Error('half.bin');
  return x;
}

self.onmessage = async (e: MessageEvent<{ id: number; base: string; rgba?: ArrayBuffer; w?: number; h?: number; width?: number; steady?: number; again?: boolean }>) => {
  const { id, base, rgba, w = 0, h = 0, width = 1240, steady = 0, again } = e.data, say = (m: object, move: Transferable[] = []) => (self as unknown as Worker).postMessage({ id, ...m }, move);
  try {
    const x = await (eye ??= open(base));
    if (!rgba) { say({ ok: true }); return; }
    const at = x.photo(w, h);
    new Uint8Array(x.memory.buffer, at, w * h * 4).set(new Uint8Array(rgba));
    // A camera looks where the face just was, and only searches again once it's lost
    if (!(again && x.face(-1) > 0.5) && !(x.find() > 0 && x.face(0) > 0.5)) { say({ ok: true, look: null, rgba }, [rgba]); return; }
    const p = x.cut(width, steady), H = Math.floor(width * 75 / 62), n = width * H, grey = new Uint8Array(n), solid = new Uint8Array(n);
    grey.set(new Uint8Array(x.memory.buffer, p, n)); solid.set(new Uint8Array(x.memory.buffer, p + n, n));
    const [sure, turned, size, light, ends, open_] = new Float32Array(x.memory.buffer, x.said(), 6);
    say({ ok: true, look: { w: width, h: H, grey, solid, sure, turned, size: size / Math.min(w, h), light, ends, open: open_ }, rgba }, [grey.buffer, solid.buffer, rgba]);
  } catch (err) { eye = null; say({ ok: false, error: String((err as Error)?.message ?? err).slice(0, 80) }); }
};
