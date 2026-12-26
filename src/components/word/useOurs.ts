// Today's word between the two of a couple (docs/dont-say-it.md): what the database says, kept fresh while somebody's looking, and shaped like any other
// game so the same screen plays it. Each of them has the word of their own day and language.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useI18n } from '../../i18n';
import { listFor } from '../../lib/word/where';
import { dayIn, endOf, plus, START, wordOf, zone, type Entry } from '../../lib/word/day';
import { useList } from '../../lib/word/list';
import { shown } from '../../lib/word/keep';
import type { Plea, Slip, Table } from '../../lib/word/table';
import type { One } from '../../lib/draw/who';
import { ours, type OurSlip, type Today } from '../../services/word';
import { belluhAgent } from '../../services/belluhAgent';
import type { Store } from './useLink';

export interface Ours { day: string; known: boolean; today: Today | null; entry: Entry | null; /** What the other one can't say, where that's something else */ theirs: string | null; store: Store; open: boolean; setOpen: (v: boolean) => void; ban: (word: string) => Promise<boolean>; veto: () => Promise<boolean> }
/** They heard one of mine and this phone hasn't said so yet */
const news = (x: Today | null, day: string) => !!x?.slips.some(s => s.me && !s.owned && s.plea === null && s.day === day && !shown(`caught:ours:${s.id}`));

export function useOurs(me: One, them: One | null, tick: number): Ours {
  const [day, setDay] = useState(() => dayIn(zone())), { lang, country, place, mine: tongue } = useI18n(), id = listFor({ lang, country, place, mine: tongue }), partner = them?.id ?? null;
  const [x, setX] = useState<Today | null>(null), [of, setOf] = useState<string | null>(null), [known, setKnown] = useState(!them), [open, setOpen] = useState(false), skew = useRef(0), local = useRef<{ s: Slip; real: Promise<string | 'early' | null> }[]>([]), [n, bump] = useState(0);
  // Nobody has to reload at midnight: that's when it's over
  useEffect(() => { const x = window.setTimeout(() => setDay(dayIn(zone())), Math.min(2 ** 31 - 1, Math.max(0, endOf(day, zone()) - Date.now()) + 40)), back = () => setDay(dayIn(zone())); document.addEventListener('visibilitychange', back); return () => { clearTimeout(x); document.removeEventListener('visibilitychange', back); }; }, [day]);
  const put = useCallback((t: Today | null) => { if (!t) return false; skew.current = t.now - Date.now(); setX(t); setOf(day); return true; }, [day]);
  const load = useCallback(async () => { if (!partner) return; put(await ours.today(day, partner)); setKnown(true); }, [day, partner, put]);
  useEffect(() => { if (!partner) { setX(null); setKnown(true); return; } void load(); }, [partner, day, tick]);
  // Every few seconds while it's open, and now and then while Home is: being caught shouldn't wait for a reload
  useEffect(() => { if (!partner) return; let t = 0, off = false; const again = () => { t = window.setTimeout(async () => { if (!document.hidden) await load(); if (!off) again(); }, open ? 4000 : 25_000); }; again(); return () => { off = true; clearTimeout(t); }; }, [partner, open, load]);
  // The first moment of a new day has yesterday in it already, before the server has said so
  const today = useMemo<Today | null>(() => (of === day ? x : x && of === plus(day, -1) ? { ...x, mine: null, theirs: null, ban: null, banned: null, won: false } : null), [x, of, day]); useEffect(() => { if (news(today, day)) setOpen(true); }, [today]);
  const mineIn = today?.mine?.lang ?? id, theirsIn = today?.theirs?.lang ?? null, list = useList(partner ? mineIn : undefined), other = useList(theirsIn && theirsIn !== mineIn ? theirsIn : undefined), entry = list ? wordOf(list, day) : null;
  const theirs = today?.theirs ? (theirsIn === mineIn ? list && wordOf(list, today.theirs.day)[0] : other && wordOf(other, today.theirs.day)[0]) || null : null;
  const slipFrom = (s: OurSlip): Slip => ({ k: s.id, day: s.day, who: s.me ? 1 : 2, by: s.owned ? (s.me ? 1 : 2) : s.me ? 2 : 1, quote: s.quote, plea: s.plea, at: s.at, word: s.word });
  const table = useMemo<Table | null>(() => {
    if (!them || !today) return null; const got = new Set(today.slips.map(s => s.id)); local.current = local.current.filter(l => !got.has(l.s.k)); const before = today.slips.filter(s => s.me && s.day < day).pop()?.at ?? today.slips.filter(s => s.day < day).pop()?.at ?? null;
    return { two: true, list: mineIn, tz: zone(), from: START < day ? START : day, cost: 0, me: 1, own: true, seats: [{ n: 1, name: me.name, looked: today.mine?.looked ?? before, on: !!today.mine }, { n: 2, name: them.name, looked: today.theirs?.looked ?? before, on: !!today.theirs }], slips: [...today.slips.map(slipFrom), ...local.current.map(l => l.s)] };
  }, [today, n, me.name, them?.name, mineIn, day]);
  const real = async (k: string): Promise<string | null> => { const l = local.current.find(l => l.s.k === k), r = l ? await l.real : k; return r && r !== 'early' && !r.startsWith('~') ? r : null; };
  const change = (k: string, f: (s: OurSlip) => OurSlip) => setX(o => (o ? { ...o, slips: o.slips.map(s => (s.id === k ? f(s) : s)) } : o));
  const store: Store = {
    id: 'ours', table, state: table ? 'on' : known ? 'broken' : 'opening', now: () => Date.now() + skew.current, again: () => void load(), fresh: () => void load(),
    acts: {
      look: async () => { if (!partner) return false; const ok = put(await ours.seen(day, id, zone(), partner)); if (ok) void belluhAgent.word('looked', day).catch(() => {}); return ok; },
      slip: async (who, banned) => {
        if (!partner || !today) return null; const word = banned ?? (who === 1 ? entry?.[0] : theirs ?? entry?.[0]) ?? ''; if (!word) return null; const at = Date.now() + skew.current, s: Slip = { k: `~${Date.now()}`, day: who === 1 ? day : today.theirs?.day ?? day, who, by: 1, quote: '', plea: null, at, word };
        const went = (async () => { for (let i = 0; i < 3; i++) { const r = await ours.add(day, who === 1, word, partner); if (r === 'early') return 'early' as const; if (r) { change(r.id, y => y); setX(o => (o && !o.slips.some(y => y.id === r.id) ? { ...o, slips: [...o.slips, r] } : o)); return r.id; } await new Promise(q => setTimeout(q, 900)); } return null; })(), mine = { s, real: went };
        local.current = [...local.current, mine]; bump(v => v + 1); const r = await went; if (r && r !== 'early') { mine.s = { ...s, k: r }; if (who === 2) void belluhAgent.word('caught', r).catch(() => {}); } else local.current = local.current.filter(l => l !== mine); bump(v => v + 1); return r;
      },
      quote: async (k, line) => { const l = local.current.find(l => l.s.k === k); if (l) { l.s = { ...l.s, quote: line }; bump(v => v + 1); } const n = await real(k); if (!n) return false; change(n, s => ({ ...s, quote: line })); return ours.line(n, line); },
      plea: async (k, p: Plea) => { const n = await real(k); if (!n) return false; change(n, s => ({ ...s, plea: p, quote: p === 'not' ? '' : s.quote })); const ok = await ours.plea(n, p); void load(); return ok; },
    },
  };
  return { day, known, today, entry, theirs, store, open, setOpen, ban: async word => !!partner && put(await ours.ban(day, word, partner)), veto: async () => { const ok = await ours.veto(day); void load(); return ok; } };
}
