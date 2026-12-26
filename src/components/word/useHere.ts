// One phone in the middle of the table (docs/dont-say-it.md): the whole game is in this browser, and nothing is sent anywhere.
import { useCallback, useState } from 'react';
import { dayIn } from '../../lib/word/day';
import { here, keepHere } from '../../lib/word/keep';
import { quoteFrom } from '../../lib/quote';
import { LINE, SEATS, type Table } from '../../lib/word/table';
import type { Store } from './useLink';

export function useHere(): Store {
  const [table, set] = useState<Table | null>(() => here()), put = useCallback((f: (t: Table) => Table) => set(o => { if (!o) return o; const t = f(o); keepHere(t); return t; }), []), slipOf = (k: string, f: (s: Table['slips'][number]) => Table['slips'][number]) => put(t => ({ ...t, slips: t.slips.map(s => (s.k === k ? f(s) : s)) }));
  return {
    id: 'here', table, state: table ? 'on' : 'gone', now: Date.now, again: () => set(here()),
    acts: {
      // Whoever is at the table sees the screen: when the curtain goes up it goes up for everybody
      look: async () => { put(t => ({ ...t, seats: t.seats.map(s => ({ ...s, looked: Date.now() })) })); return true; },
      slip: async who => { const k = String(Date.now()); put(t => ({ ...t, slips: [...t.slips, { k, day: dayIn(t.tz), who, by: who, quote: '', plea: null, at: Date.now() }] })); return k; },
      quote: async (k, line) => { slipOf(k, s => ({ ...s, quote: quoteFrom(line, LINE) })); return true; },
      plea: async (k, p) => { slipOf(k, s => ({ ...s, plea: p, quote: p === 'not' ? '' : s.quote })); return true; },
      rise: async n => { if (n === 1) { keepHere(null); set(null); } else put(t => ({ ...t, seats: t.seats.filter(s => s.n !== n), slips: t.slips.filter(s => s.who !== n) })); return true; },
      add: name => put(t => (t.seats.length >= SEATS ? t : { ...t, two: false, cost: t.two ? 0 : t.cost, seats: [...t.seats, { n: Math.max(...t.seats.map(s => s.n)) + 1, name, looked: Date.now() }] })),
    },
  };
}
