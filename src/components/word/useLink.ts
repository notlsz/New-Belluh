// A table behind a link, kept up to date (docs/dont-say-it.md): asked for every few seconds while somebody's looking, opened with the key that only the
// link has, and changed on this phone at once, before the server has answered.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { unseal, seal } from '../../lib/ask/quiz';
import { nextLook, words } from '../../lib/word/api';
import { dropSat } from '../../lib/word/keep';
import { cardFrom, lineFrom, pleaFrom, PLEAS, seatFrom, type Card, type Plea, type Raw, type Table } from '../../lib/word/table';

export interface Acts {
  look: () => Promise<boolean>; /** The number it was given, 'early' when they haven't seen the word, null when it didn't get through */ slip: (who: number, banned?: string) => Promise<string | 'early' | null>;
  quote: (k: string, line: string) => Promise<boolean>; plea: (k: string, p: Plea) => Promise<boolean>; /** Out of the game, or out with somebody */ rise?: (n: number) => Promise<boolean>; /** On one phone: somebody else sits down */ add?: (name: string) => void;
}
export interface Store { /** Tells one game's memory from another's */ id: string; table: Table | null; state: 'opening' | 'on' | 'gone' | 'broken'; now: () => number; acts: Acts; again: () => void; /** Ask now, not in a few seconds */ fresh?: () => void; card?: Card | null; invite?: string | null; /** Seats that somebody sits in: whoever was asked has one before they come */ taken?: number }

export function useLink(id: string, key: string, mine: string | null, seat: number | null, own: boolean, big = false): Store {
  const raw = useRef<Raw | null>(null), skew = useRef(0), opened = useRef(new Map<string, any>()), local = useRef<{ k: string; day: string; who: number; quote: string; at: number; real: Promise<string | 'early' | null> }[]>([]), quiet = useRef(Date.now()), [state, setState] = useState<Store['state']>('opening'), [n, bump] = useState(0), poke = useRef<() => void>(() => {});
  const now = useCallback(() => Date.now() + skew.current, []), open = async (s: string | null, what: string) => { if (!s) return null; const m = opened.current; if (!m.has(s)) m.set(s, await unseal(s, key, what)); return m.get(s); };
  useEffect(() => {
    let off = false, t = 0, busy = false; raw.current = null; opened.current.clear(); local.current = []; setState('opening');
    const look = async () => {
      clearTimeout(t); if (off || document.hidden || busy) return; busy = true; const at = Date.now(), r = await words.see(id, raw.current?.rev ?? null); busy = false; if (off) return;
      if (r.status === 200 && !r.data) { setState('gone'); return; }
      if (r.data) {
        const trip = Date.now() - at; if (trip < 3000) skew.current = r.data.now + trip / 2 - Date.now();
        if (r.data.table) {
          const x = r.data.table; await Promise.all([open(x.card, 'card'), ...x.seats.map(s => open(s.name, 'seat')), ...x.slips.map(s => open(s.quote, 'line'))]); if (off) return;
          if (!cardFrom(opened.current.get(x.card))) { setState('gone'); return; } raw.current = x; quiet.current = Date.now(); setState('on'); bump(v => v + 1);
        }
      } else if (!raw.current) setState('broken');
      t = window.setTimeout(look, r.data || raw.current ? nextLook(Date.now() - quiet.current, big) : 6000);
    };
    poke.current = () => { quiet.current = Date.now(); busy = false; void look(); }; void look();
    const back = () => { if (!document.hidden) { quiet.current = Date.now(); void look(); } }; document.addEventListener('visibilitychange', back); window.addEventListener('online', back); return () => { off = true; clearTimeout(t); document.removeEventListener('visibilitychange', back); window.removeEventListener('online', back); };
  }, [id, key, big]);
  const me = own ? 1 : seat ?? 0;
  const table = useMemo<Table | null>(() => {
    const x = raw.current; if (!x) return null; const m = opened.current, card = cardFrom(m.get(x.card)); if (!card) return null; const got = new Set(x.slips.map(s => String(s.k)));
    const seats = x.seats.map(s => ({ n: s.n, name: seatFrom(m.get(s.name)) || '?', looked: s.looked })); if (x.two && seats.length < 2 && card.m) seats.push({ n: 2, name: card.m, looked: null }); local.current = local.current.filter(l => !got.has(l.k));
    return { two: x.two, list: x.lang, tz: x.tz, from: x.day, cost: card.c, price: card.p ?? null, seats, me, own, slips: [...x.slips.map(s => ({ k: String(s.k), day: s.day, who: s.who, by: s.by, quote: lineFrom(m.get(s.quote ?? '')), plea: pleaFrom(s.plea), at: s.at })), ...local.current.map(l => ({ k: l.k, day: l.day, who: l.who, by: me, quote: l.quote, plea: null, at: l.at }))] };
  }, [n, me, own]);
  /** A slip that's still on its way has a made-up number; whoever writes on it waits for the real one */
  const real = async (k: string): Promise<number | null> => { const l = local.current.find(x => x.k === k), r = l ? await l.real : k; return r && /^\d+$/.test(r) ? Number(r) : null; };
  const change = (k: string, f: (s: Raw['slips'][number]) => void) => { const s = raw.current?.slips.find(x => String(x.k) === k); if (s) { f(s); bump(v => v + 1); } };
  const acts: Acts = {
    look: async () => { const x = raw.current?.seats.find(s => s.n === me); if (x) { x.looked = now(); bump(v => v + 1); } const r = mine ? await words.look(id, mine) : null; poke.current(); return r?.data === true; },
    slip: async who => {
      if (!mine || !table) return null; const k = `~${Date.now()}`, day = new Intl.DateTimeFormat('en-CA', { timeZone: table.tz }).format(now()); quiet.current = Date.now();
      const went = (async () => { for (let i = 0; i < 3; i++) { const r = await words.slip(id, mine, who); if (r.data?.k) return String(r.data.k); if (r.data?.early) return 'early' as const; if (r.status) return null; await new Promise(q => setTimeout(q, 900)); } return null; })(), mineOne = { k, day, who, quote: '', at: now(), real: went }; local.current = [...local.current, mineOne]; bump(v => v + 1);
      const r = await went; if (r && r !== 'early') mineOne.k = r; else local.current = local.current.filter(l => l !== mineOne); bump(v => v + 1); poke.current(); return r;
    },
    quote: async (k, line) => { const l = local.current.find(x => x.k === k); if (l) { l.quote = line; bump(v => v + 1); } const n = await real(k); if (!n || !mine) return false; const s = await seal({ q: line }, key, 'line'); opened.current.set(s, { q: line }); change(String(n), x => { x.quote = s; }); const ok = (await words.quote(id, mine, n, s)).data === true; poke.current(); return ok; },
    plea: async (k, p) => { const n = await real(k); if (!n || !mine) return false; change(String(n), x => { x.plea = PLEAS.indexOf(p); if (p === 'not') x.quote = null; }); const ok = (await words.plea(id, mine, n, PLEAS.indexOf(p))).data === true; poke.current(); return ok; },
    rise: async who => { if (!mine) return false; const ok = (await words.rise(id, mine, who)).data === true; if (ok && who === me) dropSat(id); poke.current(); return ok; },
  };
  return { id, table, state, now, acts, again: () => { setState('opening'); poke.current(); }, fresh: () => poke.current(), taken: raw.current?.seats.length ?? 0, card: raw.current ? cardFrom(opened.current.get(raw.current.card)) : null, invite: raw.current?.invite ?? null };
}
