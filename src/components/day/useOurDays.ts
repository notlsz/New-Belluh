// What Home knows about a day something waits for (docs/day.md): the letters between the two of them, which of a place's first hundred they are, and whether it's time to ask if they'd
// miss Belluh. All of it from the database, looked at again whenever somebody's back.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { miss, ourLetters, seats, type Miss, type Ours, type Seat } from '../../services/together';
import { until } from '../../lib/day/letter';
import { cameFrom, keepCame } from '../../lib/day/keep';
import { trackEvent } from '../../services/analytics';

const LOOKED = 'belluh_miss', day = 86_400_000;
const looked = (): number => { try { return Number(localStorage.getItem(LOOKED)) || 0; } catch { return Infinity; } }, keep = (v: number) => { try { localStorage.setItem(LOOKED, String(v)); } catch { /* storage off: it isn't asked for */ } };

export function useOurDays(me: string, both: boolean, tick: number, lang: string) {
  const [all, setAll] = useState<Ours[]>([]), [seat, setSeat] = useState<Seat | null>(null), [ask, setAsk] = useState(false), sat = useRef(false);
  const again = useCallback(() => { void ourLetters.all().then(r => { if (r) setAll(r); }); }, []);
  useEffect(() => { if (both) again(); else setAll([]); }, [me, both, tick, again]);
  // The first hundred couples of the place whose poster one of them came from. It's settled once both are in, and then it's the two of them's: the other one hears of it too.
  useEffect(() => {
    if (!both || sat.current) return; sat.current = true; const from = cameFrom();
    void (async () => { if (from) { const r = await seats.sit(from.code); if (r === null || r === 'alone') { sat.current = false; return; } keepCame(null); if (typeof r === 'object') { if (r.new) trackEvent('seat', { place: from.code, n: r.n }); setSeat(r); return; } } setSeat(await seats.mine()); })();
  }, [me, both, tick]);
  // Once a day this phone asks whether it's time
  useEffect(() => { if (!both || Date.now() - looked() < day) return; keep(Date.now()); void miss.due().then(setAsk); }, [me, both]);
  const said = useCallback((how: Miss, why: string | null = null) => { setAsk(false); trackEvent('miss', { how }); return miss.say(how, why, lang); }, [lang]);
  const letters = useMemo(() => ({ all, changed: again }), [all, again]), mine = all.filter(l => !l.mine && !l.read);
  return { letters, /** The one to open today */ opens: mine.find(l => until(l.on) <= 0) ?? null, /** The newest that has to wait */ sealed: mine.filter(l => until(l.on) > 0).sort((a, b) => b.at.localeCompare(a.at))[0] ?? null, seat, ask, said };
}
