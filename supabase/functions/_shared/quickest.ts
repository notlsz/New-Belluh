// For something small that a person is standing there waiting for: one is asked, the next as well if the first hasn't answered in a
// few seconds or says it can't, and whoever speaks first is the answer. If nobody could, everybody is asked once more.
// No imports: tested in Node (tests/half.test.ts).

export async function quickest<T>(asks: ((signal: AbortSignal) => Promise<T | null>)[], { hedge = 4000, patience = 18_000, rounds = 2, rest = 900 } = {}): Promise<T | null> {
  for (let i = 0; i < rounds; i++) {
    if (i) await new Promise(ok => setTimeout(ok, rest));
    const got = await once(asks, hedge, patience);
    if (got != null) return got;
  }
  return null;
}

function once<T>(asks: ((signal: AbortSignal) => Promise<T | null>)[], hedge: number, patience: number): Promise<T | null> {
  return new Promise(resolve => {
    const stop = new AbortController();
    let left = asks.length, next = 0, over = false, soon: ReturnType<typeof setTimeout> | undefined;
    const end = (v: T | null) => { if (over) return; over = true; clearTimeout(soon); clearTimeout(enough); stop.abort(); resolve(v); };
    const no = () => { if (--left <= 0) end(null); else start(); };
    const start = () => {
      clearTimeout(soon); if (over || next >= asks.length) return;
      const ask = asks[next++]; if (next < asks.length) soon = setTimeout(start, hedge);
      ask(stop.signal).then(v => (v == null ? no() : end(v)), no);
    };
    const enough = setTimeout(() => end(null), patience);
    start();
  });
}
