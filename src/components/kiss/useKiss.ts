// The two of them's kisses on Home (docs/kiss.md): what there's been today, what's owed, and whether both phones have just said "now"
import { useCallback, useEffect, useRef, useState } from 'react';
import { keep, newId } from '../../lib/kiss/keep';
import { wake } from '../../lib/kiss/ear';
import { write, type Kiss } from '../../lib/kiss/kiss';
import { dayIn, endOf, zone } from '../../lib/word/day';
import { shown, keepShown } from '../../lib/word/keep';
import { kisses, type Hung, type KissDay } from '../../services/kiss';
import { trackEvent } from '../../services/analytics';

/** For this long after both phones have said so, it's still now */
export const NOW = 15 * 60_000;
export interface Kissing { day: string; known: boolean; x: KissDay | null; /** Both phones have just said so, and nobody has yet */ now: boolean; open: boolean; setOpen: (v: boolean) => void; /** The one that's just been: how many it paid for, once that's known */ last: { hung: Hung; paid: number | null; nth: number } | null; done: (k: Kiss) => void; down: (id: string) => Promise<boolean>; hush: () => void }
export function useKiss(me: string, them: string | null, tick: number): Kissing {
  const [day, setDay] = useState(() => dayIn(zone())), [x, setX] = useState<KissDay | null>(null), [of, setOf] = useState(''), [known, setKnown] = useState(false), [open, setOpen] = useState(false), [last, setLast] = useState<Kissing['last']>(null), skew = useRef(0), [, bump] = useState(0);
  useEffect(() => { const t = window.setTimeout(() => setDay(dayIn(zone())), Math.min(2 ** 31 - 1, Math.max(0, endOf(day, zone()) - Date.now()) + 60)); return () => clearTimeout(t); }, [day]);
  const put = (d: KissDay | undefined) => { if (!d) return; skew.current = d.now - Date.now(); setX(d); setOf(day); };
  const load = useCallback(async () => { if (!me) return; if (await kisses.bring(them)) window.dispatchEvent(new Event('belluh:hung')); put(await kisses.day(day, them)); setKnown(true); }, [me, day, them]);
  useEffect(() => { void load(); }, [load, tick]);
  // While Home is being looked at, "now" shouldn't wait for a reload
  useEffect(() => { if (!them) return; const t = window.setInterval(() => { if (!document.hidden) { void kisses.day(day, them).then(put); bump(n => n + 1); } }, 45_000); return () => clearInterval(t); }, [day, them]);
  const d = of === day ? x : null, now = !!d?.call && Date.now() + skew.current - d.call < NOW && !d.today.some(k => k.at >= d.call!) && !shown(`call:${day}`);
  const done = (k: Kiss) => {
    const at = Date.now(), it = { id: newId(), at, day, line: write(k) }, h: Hung = { ...it, kiss: k, late: now && d?.call ? Math.max(0, Math.round((at + skew.current - d.call) / 1000)) : null, paid: 0, owner: me }; keep(it); keepShown(`call:${day}`); trackEvent('kiss_done', { s: Math.floor(k.ms / 1000), act: k.act, from: 'app', called: now });
    setLast({ hung: h, paid: null, nth: (d?.n ?? 0) + 1 }); setX(o => (o && of === day ? { ...o, n: o.n + 1, best: Math.max(o.best, k.ms), today: [h, ...o.today] } : o));
    // It's on this phone already; the museum gets it now, or as soon as there's a connection
    void kisses.keep(it, them).then(async r => { if (!r) return; const { drop } = await import('../../lib/kiss/keep'); drop([it.id]); put(r); setLast(l => (l?.hung.id === it.id ? { hung: r.today.find(t => t.id === it.id) ?? l.hung, paid: r.paid, nth: r.n } : l)); window.dispatchEvent(new Event('belluh:hung')); if (r.paid) window.dispatchEvent(new Event('belluh:refresh')); });
  };
  /** Whatever opens it is a tap, and that's when a phone lets itself be heard (src/lib/kiss/ear.ts) */
  const show = (v: boolean) => { if (v) wake(); setOpen(v); };
  return { day, known, x: d, now, open, setOpen: show, last, done, down: async id => { const ok = await kisses.down(id); if (ok) { setLast(l => (l?.hung.id === id ? null : l)); put(await kisses.day(day, them)); window.dispatchEvent(new Event('belluh:hung')); } return ok; }, hush: () => { keepShown(`call:${day}`); if (them) void kisses.hush(day, them); bump(n => n + 1); } };
}
