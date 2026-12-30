// Everybody who's in a book (src/lib/day/book.ts), kept up to date while somebody's looking at it. Null until it's been read.
import { useCallback, useEffect, useRef, useState } from 'react';
import { nextLook } from '../../lib/word/api';
import { book } from '../../lib/day/api';
import { daysOf, openWho, type Entry, type Who } from '../../lib/day/book';
import type { Book } from '../../lib/day/link';

export function useBook(b: Book | null, big = false): { all: Entry[] | null; /** When every seal breaks, if they've asked for it */ breaks: Date | null; broken: boolean; again: () => void } {
  const [all, setAll] = useState<Entry[] | null>(null), [breaks, setBreaks] = useState<Date | null>(null), poke = useRef(() => {}), known = useRef(new Map<string, Who | null>());
  useEffect(() => {
    setAll(null); setBreaks(null); if (!b) return; let off = false, t = 0, rev: number | null = null, quiet = Date.now();
    const look = async () => {
      clearTimeout(t); if (off || document.hidden) return; const r = await book.all(b.id, rev); if (off) return;
      if (r.data?.lines) {
        const list = await Promise.all(r.data.lines.map(async x => { if (!known.current.has(x.who)) known.current.set(x.who, await openWho(x.who, b.key)); const who = known.current.get(x.who); return who ? { n: x.n, who, on: x.on, read: x.read, days: daysOf(who) } : null; })); if (off) return;
        rev = r.data.rev; quiet = Date.now(); setAll(list.filter((x): x is Entry => !!x)); setBreaks(r.data.breaks ? new Date(r.data.breaks) : null);
      } else if (r.status === 0) setAll(x => x ?? []);
      t = window.setTimeout(look, nextLook(Date.now() - quiet, big));
    };
    poke.current = () => { quiet = Date.now(); void look(); }; void look(); const back = () => { if (!document.hidden) poke.current(); }; document.addEventListener('visibilitychange', back); return () => { off = true; clearTimeout(t); document.removeEventListener('visibilitychange', back); };
  }, [b?.id, b?.key, big]);
  return { all, breaks, broken: !!breaks && +breaks <= Date.now(), again: useCallback(() => poke.current(), []) };
}
