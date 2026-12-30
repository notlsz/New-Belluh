// What Home knows about a day something waits for (docs/day.md): the letters between the two of them, which of a place's first hundred they are, and whether it's time to ask if they'd
// miss Belluh. All of it from the database, looked at again whenever somebody's back.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { miss, ourBooks, ourLetters, seats, talk, type Kept, type Miss, type Ours, type Said, type Seat } from '../../services/together';
import { until } from '../../lib/day/letter';
import { cameFrom, keepCame, ourBook } from '../../lib/day/keep';
import { book as server } from '../../lib/day/api';
import { isOpen, openWho, daysOf, road, type Entry } from '../../lib/day/book';
import { trackEvent } from '../../services/analytics';

const LOOKED = 'belluh_miss', THERE = 'belluh_book', day = 86_400_000;
/** Whether there was a book the last time: then Home waits for what opens in it today before it deals anything */
const wasBook = (): boolean => { try { return localStorage.getItem(THERE) === '1' || !!ourBook(); } catch { return false; } }, isBook = (yes: boolean) => { try { if (yes) localStorage.setItem(THERE, '1'); else localStorage.removeItem(THERE); } catch { /* storage off: it comes as the second card */ } };
const looked = (): number => { try { return Number(localStorage.getItem(LOOKED)) || 0; } catch { return Infinity; } }, keep = (v: number) => { try { localStorage.setItem(LOOKED, String(v)); } catch { /* storage off: it isn't asked for */ } };

export function useOurDays(me: string, both: boolean, tick: number, lang: string) {
  const [all, setAll] = useState<Ours[]>([]), [seat, setSeat] = useState<Seat | null>(null), [ask, setAsk] = useState(false), sat = useRef(false), [book, setBook] = useState<Kept | null>(null), [lines, setLines] = useState<Entry[]>([]), [known, setKnown] = useState(() => !wasBook()), [back, setBack] = useState<Said | null>(null);
  const again = useCallback(() => { void ourLetters.all().then(r => { if (r) setAll(r); }); }, []);
  useEffect(() => { if (both) again(); else setAll([]); }, [me, both, tick, again]);
  // The book everybody has written them a line in. One that was begun on this phone before there was an account comes along by itself.
  const bookAgain = useCallback(async () => {
    let all = await ourBooks.all(); if (!all) return; const here = ourBook(); if (here && !all.some(x => x.id === here.id) && await ourBooks.keep(here)) all = await ourBooks.all() ?? all;
    const x = all[0] ?? null; setBook(b => (b?.id === x?.id ? b : x)); isBook(!!x); if (!x) { setLines([]); return; } const r = (await server.all(x.id, null)).data; if (!r?.lines) return; const broken = !!r.breaks && Date.parse(r.breaks) <= Date.now();
    const got = await Promise.all(r.lines.map(async l => { const who = await openWho(l.who, x.key); return who ? { n: l.n, who, on: l.on, read: l.read, days: daysOf(who) } : null; })); setLines(road(got.filter((l): l is Entry => !!l), broken).filter(l => !l.read && isOpen(l, broken)));
  }, []);
  useEffect(() => { void bookAgain().finally(() => setKnown(true)); }, [me, both, tick, bookAgain]);
  // The first hundred couples of the place whose poster one of them came from. It's settled once both are in, and then it's the two of them's: the other one hears of it too.
  useEffect(() => {
    if (!both || sat.current) return; sat.current = true; const from = cameFrom();
    void (async () => { if (from) { const r = await seats.sit(from.code); if (r === null || r === 'alone') { sat.current = false; return; } keepCame(null); if (typeof r === 'object') { if (r.new) trackEvent('seat', { place: from.code, n: r.n }); setSeat(r); return; } } setSeat(await seats.mine()); })();
  }, [me, both, tick]);
  // An answer to what they wrote
  useEffect(() => { void talk.mine().then(setBack); }, [me, tick]);
  // Once a day this phone asks whether it's time
  useEffect(() => { if (!both || Date.now() - looked() < day) return; keep(Date.now()); void miss.due().then(setAsk); }, [me, both]);
  const said = useCallback((how: Miss, why: string | null = null) => { if (!why) trackEvent('miss', { how }); return miss.say(how, why, lang); }, [lang]);
  const letters = useMemo(() => ({ all, changed: again }), [all, again]), mine = all.filter(l => !l.mine && !l.read);
  return { known, /** The people who make Belluh wrote back, and it hasn't been read */ back: back?.new ? back : null, answered: useCallback(async (text: string | null) => { if (text === null) { setBack(b => b && { ...b, new: false }); void talk.read(); return true; } trackEvent('talk', {}); return talk.say(text); }, []), /** The book, and the lines in it that have opened and nobody has read */ book, lines, bookAgain, keepBook: useCallback(async (b: Kept) => { setBook(b); await ourBooks.keep(b); }, []), letters, /** The one to open today */ opens: mine.find(l => until(l.on) <= 0) ?? null, /** The newest that has to wait */ sealed: mine.filter(l => until(l.on) > 0).sort((a, b) => b.at.localeCompare(a.at))[0] ?? null, seat, ask, said };
}
