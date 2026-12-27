// The museum of the two of them (docs/draw-me.md): one wall, walked along from today back to the beginning. What they've drawn of each other hangs
// in frames, a pair a day; what they wrote and photographed hangs between. Every month is a room of its own.
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useI18n, useUi } from '../../i18n';
import words from '../../i18n/ui/draw';
import wordUi from '../../i18n/ui/word';
import { Quote } from '../word/Slips';
import Phrased from '../Phrased';
import { Framed } from './Framed';
import { Paper } from './Paper';
import { Plaque, usePlaque } from './Plaque';
import { HEAD } from './Unveil';
import { Look, useTitle } from './Daily';
import { Big, Emoji } from "../../lib/emoji3d";
import { calm } from '../../lib/useSeen';
import { monthColor } from '../../lib/colors';
import { lineOf, roundOf } from '../../lib/deck';
import { addressHere } from '../../lib/address';
import { post, wallPicture } from '../../lib/draw/print';
import { baysOf, type DrawDay, type Row } from '../../lib/draw/day';
import { roomsOf, wasUnveiled, type One } from '../../lib/draw/who';
import { inView, roomAt, walkOf, type Hung, type Stop } from '../../lib/draw/walk';
import { museum } from '../../services/museum';
import { belluhAgent } from '../../services/belluhAgent';
import { trackEvent } from '../../services/analytics';
import kissWords from '../../i18n/ui/kiss';
import Heart from '../kiss/Heart';
import Print from '../kiss/Print';
import KissLook from '../kiss/Look';
import { useSong } from '../kiss/useSong';
import { CHORD, minutes } from '../../lib/kiss/song';
import { wake } from '../../lib/kiss/ear';
import { useSaid } from '../kiss/said';
import { tonesOf, useAct } from '../kiss/Ours';
import { ACTS, factsOf } from '../../lib/kiss/kiss';
import { kisses, type Hung as OurKiss } from '../../services/kiss';
import { useTurn } from '../../lib/useTurn';
import farUi from '../../i18n/ui/far';
import { keepShown, shown as wasShown } from '../../lib/word/keep';

const Song = React.lazy(() => import('../kiss/Song'));
const SONG = 68, sizeNow = (sings: boolean) => Math.round(Math.min(window.innerWidth * .6, 272, Math.max(150, (window.innerHeight - 440 - (sings ? SONG : 0)) * .824)));
const wall = (room: string) => { const m = /^(\d{4})-(\d\d)$/.exec(room); return `var(--own, ${monthColor(m ? new Date(+m[1], +m[2] - 1, 1) : new Date()).bg})`; };

const Museum: React.FC<{
  me: One; them: One | null; /** What they're called before they're here */ theirName: string; entries: Hung[]; day: string; now: DrawDay | null; tick: number;
  /** Today's, or the one of a day that hasn't been unveiled */ onDraw: (day?: string) => void; onEntry?: (id: string) => void; /** Today's kiss, which hangs by the door (docs/kiss.md) */ onKiss?: () => void; /** Only once there's something in it */ quiet?: boolean; 
}> = ({ me, them, theirName, entries, day, now, tick, onDraw, onEntry, onKiss, quiet }) => {
  const T = useUi(words), V = useUi(wordUi), { f, num, date, lang, at: pathOf } = useI18n(), titleOf = useTitle(), P = usePlaque(), rooms = roomsOf(me, them), names = useMemo(() => ({ me: me.name, them: them?.name ?? theirName }), [me.name, them?.name, theirName]);
  const [rows, setRows] = useState<Row[] | null>(null), [done, setDone] = useState(false), [win, setWin] = useState(0), sings = entries.some(e => e.kiss), fw = useMemo(() => sizeNow(sings), [win, sings]), [view, setView] = useState({ at: 0, wide: window.innerWidth }), [look, setLook] = useState<Row | null>(null), [note, setNote] = useState<string | null>(null), [making, setMaking] = useState(false), walk = useRef<HTMLDivElement>(null), loading = useRef(false);
  const PAGE = 30, load = async (before: string | null) => {
    if (loading.current) return; loading.current = true; const r = await museum.wall(them?.id ?? null, before, names, PAGE); loading.current = false; if (!r) { if (!before) setRows(o => o ?? []); setDone(true); return; }
    setRows(o => (before ? [...(o ?? []), ...r] : r)); setDone(new Set(r.map(x => x.day)).size < PAGE);
  };
  useEffect(() => { void load(null); }, [them?.id, names, tick]);
  const shown = !quiet || !!rows?.length || !!entries.length;
  useLayoutEffect(() => {
    const el = walk.current; if (!el) return; let id = 0, w = window.innerWidth, h = window.innerHeight; const see = () => { cancelAnimationFrame(id); id = requestAnimationFrame(() => setView(v => (Math.abs(v.at - el.scrollLeft) < 24 && v.wide === el.clientWidth ? v : { at: el.scrollLeft, wide: el.clientWidth }))); };
    // The bar of a phone's browser coming and going isn't another size
    const size = () => { if (window.innerWidth !== w || Math.abs(window.innerHeight - h) > 160) { w = window.innerWidth; h = window.innerHeight; setWin(n => n + 1); } see(); };
    see(); el.addEventListener('scroll', see, { passive: true }); window.addEventListener('resize', size); return () => { cancelAnimationFrame(id); el.removeEventListener('scroll', see); window.removeEventListener('resize', size); };
  }, [shown]);

  // Today's hangs by the door, the way it stands right now; everything before it follows. On the day the two came in through a link, those two are first.
  const margin = Math.max(20, Math.round((view.wide - 1176) / 2)), near = Math.round(fw * .1), step = Math.round(fw * .34), today = (rows ?? []).filter(r => r.day === day && !r.link), mine = now?.mine ?? today.find(r => r.mine) ?? null;
  const came = useMemo(() => (them && now && !mine && !now.played ? baysOf((rows ?? []).filter(r => r.day === day && !!r.link), day)[0]?.works ?? [] : []), [rows, day, them?.id, now, mine]), born = came.length > 0 && (rows ?? []).every(r => r.day === day) && !entries.some(e => e.day < day), door = margin + (came.length ? came.length * (fw + near) - near + step : 0);
  // First today's kiss, or the frame that waits for it. The two drawings are there on the day that's theirs (roundOf in src/lib/deck.ts), and on any day one of them has drawn.
  const kissed = them ? entries.find(e => e.kiss && e.day === day) ?? null : null, forKiss = !!them && (!!onKiss || !!kissed), forDraw = !!them && (roundOf(new Date(`${day}T12:00:00`)) === 'draw' || !!mine || !!now?.played || !!now?.theirs), pads = door + (forKiss ? fw + near : 0);
  const doorway = them ? (forKiss || forDraw || came.length ? pads + (forDraw ? (fw + near) * 2 : 0) - near : margin - step) : !rows?.length && !entries.length ? margin + fw : margin - step;
  const oldest = rows?.length ? rows[rows.length - 1].day : '', hung = useMemo(() => (done || !oldest ? entries : entries.filter(e => e.day >= oldest)), [entries, done, oldest]);
  const { stops, wide } = useMemo(() => walkOf((rows ?? []).filter(r => (r.day !== day || !!r.link) && !came.includes(r)), rows ? hung.filter(h => h !== kissed) : [], day, fw, doorway, done), [rows, came, hung, kissed, day, fw, doorway, done]), some = inView(stops, view.at, view.wide), room = roomAt(stops, view.at, view.wide) || day.slice(0, 7);
  useEffect(() => { if (!done && rows?.length && view.at + view.wide * 2.5 > wide) void load(oldest); }, [view.at, wide, done]);
  const theirs = now?.theirs ?? null, sealed = !!mine && !!theirs && theirs.price === null && !wasUnveiled(me.id, day), all = new Set((rows ?? []).map(r => `${r.day}${r.link ?? ''}${r.ofMe}`)).size;
  /** What they said hangs here as well */
  const works = all + entries.filter(e => e.said || e.kiss).length;
  // A kiss hangs the way it was made: whoever held the phone is on the left
  const FA = useUi(farUi), KW = useUi(kissWords), KS = useSaid(), tones = tonesOf(me, them), [kiss, setKiss] = useState<OurKiss | null>(null), song = useSong(me.id, them?.id ?? null, tick), [singing, setSinging] = useState(false), [wantSong, setWantSong] = useState(false), sides = (k: OurKiss) => { const own = k.owner === me.id, n: [string, string] | null = names.them ? (own ? [names.me, names.them] : [names.them, names.me]) : null; return { tones: own ? tones : ([tones[1], tones[0]] as const), names: n }; };
  /** The next thing to do here today. Nothing left but to look, once there's been a kiss and the drawing is done or isn't today's. */
  const [act] = useAct(), kissThem = f(KW.cta[ACTS.indexOf(act)], { name: names.them }), next = sealed ? { say: T.unveil, run: () => onDraw(), what: 'unveil' } : them && onKiss && (!kissed || typeof kissed.kiss?.far === 'number') ? { say: kissThem, run: onKiss, what: 'kiss' } : !them ? { say: names.them ? f(T.solo, { name: names.them }) : T.first, run: () => onDraw(), what: 'draw' } : forDraw && !mine ? { say: f(T.drawName, { name: names.them }), run: () => onDraw(), what: 'draw' } : null;
  // "Play our song": Bella's button brought them here (src/lib/open.ts), and it opens as soon as it's known which one it is
  useTurn(['song'], () => setWantSong(true));
  useEffect(() => { if (wantSong && song.now) { setWantSong(false); setSinging(true); } }, [wantSong, !!song.now]);
  const roomFor = (r: Row) => (r.ofMe ? rooms.theirs : rooms.mine), when = (d: string) => date(new Date(`${d}T12:00:00`), { weekday: 'long', month: 'long', day: 'numeric' }), long = (d: string) => date(new Date(`${d}T12:00:00`), { month: 'long', day: 'numeric', year: 'numeric' });
  const buy = async (i: number) => { const r = look; if (!r) return; setLook({ ...r, price: i }); setRows(o => (o ?? []).map(x => (x === r ? { ...x, price: i } : x))); if (await museum.buy(r, me.id, them?.id ?? '', i) && them && !r.link) void belluhAgent.drew(r.day, 'bought').catch(() => {}); };
  const drop = async () => { const r = look; if (!r) return; setLook(null); setRows(o => (o ?? []).filter(x => x !== r)); if (await museum.drop(r, me.id, them?.id ?? '')) { trackEvent('drawing_down'); window.dispatchEvent(new Event('belluh:refresh')); } else void load(null); };
  const go = (way: 1 | -1) => walk.current?.scrollBy({ left: way * Math.max(fw * 1.6, view.wide * .7), behavior: calm() ? 'auto' : 'smooth' });
  const title = names.them ? f(T.title, { a: me.name, b: names.them }) : f(T.titleOne, { a: me.name });
  const send = async () => {
    // Whatever hangs in a frame, newest first: the kisses with their seconds, the drawings with their names
    const kissed = entries.filter(e => e.kiss), all = [...kissed.map(e => ({ day: e.day, frame: rooms[e.kiss!.owner === me.id ? 'mine' : 'theirs'].frame, paper: sides(e.kiss!).tones[0].ground, name: KS.secs(e.kiss!.kiss.ms), kiss: { kiss: e.kiss!.kiss, tones: sides(e.kiss!).tones } })), ...(rows ?? []).filter(r => !(sealed && r.day === day)).map(r => ({ day: r.day, drawing: r.work.drawing, frame: r.price !== null ? '#f3b92c' : roomFor(r).frame, paper: roomFor(r).paper, name: titleOf(r) || r.work.muse }))].sort((a, b) => (a.day < b.day ? 1 : a.day > b.day ? -1 : 0)).slice(0, 12);
    if (making || !all.length) return; setMaking(true); setNote(null); const probe = document.createElement('span'); probe.className = 'font-display'; document.body.appendChild(probe); const serif = getComputedStyle(probe).fontFamily; probe.remove();
    const b = await wallPicture({ head: title, foot: addressHere(pathOf(kissed.length * 2 >= all.length ? '/kiss' : '/draw')), bg: monthColor().bg, cjk: ['ja', 'zh', 'ko'].includes(lang), serif, works: all });
    setMaking(false); if (!b) return; trackEvent('museum_posted', { n: all.length, kisses: kissed.length }); if (await post(new File([b], 'belluh.jpg', { type: 'image/jpeg' }), T.postText) === 'saved') setNote(T.saved);
  };

  const spot = (key: string, x: number, w: number, label: React.ReactNode, body: React.ReactNode) => <div key={key} className="museum-stop" style={{ left: x, width: w }}><p className="museum-day">{label}</p>{body}</div>;
  const work = (r: Row, small = true) => { const c = roomFor(r), cloth = r.ofMe && !r.link && r.price === null && r.day !== day && Date.parse(day) - Date.parse(r.day) < 3 * 86_400_000 && !wasUnveiled(me.id, r.day); return <button type="button" onClick={() => (cloth ? onDraw(r.day) : setLook(r))} className="museum-work" data-testid="museum-work" data-day={r.day} aria-label={P.by(r.work)}><Framed small={small} color={c.frame} paper={c.paper} gold={r.price !== null} cloth={cloth ? c.cloth : null}>{!cloth && <Paper drawing={r.work.drawing} />}</Framed>{cloth ? <span className="museum-under">{T.ready}</span> : <Plaque small wall work={r.work} as={titleOf(r) || undefined} or={r.work.muse} price={r.price} className={`museum-plaque ${r.link ? '' : 'is-day'}`} />}</button>; };
  const bare = (c: typeof rooms.mine, inside: React.ReactNode, say: string, cloth: string | null, run?: () => void, id?: string) => { const body = <><Framed small color={c.frame} paper={c.paper} cloth={cloth}>{inside}</Framed><span className="museum-under">{say}</span></>; return run ? <button type="button" onClick={run} className="museum-work" data-testid={id}>{body}</button> : <div className="museum-work" data-testid={id}>{body}</div>; };
  const kissOf = (h: Hung) => { const k = h.kiss!, x = sides(k), fact = factsOf(k.kiss)[0]; return <button type="button" onClick={() => { wake(); setKiss(k); }} className="museum-work" data-testid="museum-kiss" data-day={k.day} aria-label={`${KW.name}: ${KS.secs(k.kiss.ms)}`}><Framed small color={rooms[k.owner === me.id ? 'mine' : 'theirs'].frame} paper={x.tones[0].ground}><Print kiss={k.kiss} tones={x.tones} room={.93} was={k.closed && typeof k.far === 'number' && !wasShown(`shut:${k.id}`) ? k.far : undefined} onShut={() => keepShown(`shut:${k.id}`)} className="absolute inset-0" /></Framed><span className="museum-under">{KS.secs(k.kiss.ms)}{(h.times ?? 1) > 1 ? ` ×${num(h.times!)}` : ''}{typeof k.far === 'number' && <span className="block font-medium text-slate-700" data-testid="museum-far">{FA.page.go}</span>}{fact && <span className="block font-medium text-slate-700">{KS.fact(fact, x.names)}</span>}</span></button>; };
  const pen = <span className="absolute inset-0 flex items-center justify-center"><Big e="✏️" size="46%" className="easel-hint" /></span>, ask = <span className="absolute inset-0 flex items-center justify-center font-display text-[4.2rem] text-slate-900/60">?</span>;
  const first = (s: Stop & { day?: string | null }) => (s.day ? when(s.day) : '\u00a0');
  const oneOf = (s: Stop) => {
    if (s.kind === 'room') { const d = new Date(`${s.key}-15T12:00:00`); return <div key={s.key} className="museum-stop museum-door" style={{ left: s.x, width: s.w }}><h2 className={`${HEAD} text-[calc(var(--fw)*.24)]`}>{date(d, { month: 'long' })}</h2><p className="mt-2 text-[17px] font-semibold text-slate-800">{date(d, { year: 'numeric' })}</p></div>; }
    if (s.kind === 'work') return spot(s.key, s.x, s.w, first(s), work(s.row));
    if (s.kind === 'empty') return spot(s.key, s.x, s.w, '\u00a0', <div className="museum-work" data-testid="museum-empty"><Framed small color="#d6dbe2" paper="#ffffff" /><span className="museum-under">{T.missed}<span className="block font-medium text-slate-700">{s.who === 'me' ? T.missedMe : f(T.missedB, { name: names.them })}</span></span></div>);
    if (s.kind === 'kiss') return spot(s.key, s.x, s.w, first(s), kissOf(s.hung));
    if (s.kind === 'photo') return spot(s.key, s.x, s.w, first(s), <button type="button" onClick={() => onEntry?.(s.hung.id)} className="museum-photo" data-testid="museum-photo"><span><img src={s.hung.photo!} alt="" loading="lazy" decoding="async" draggable={false} /></span>{s.hung.text && <span className="museum-under line-clamp-3">{lineOf(s.hung.text, 90)}</span>}</button>);
    if (s.kind === 'line' && s.hung.said) return spot(s.key, s.x, s.w, first(s), <button type="button" onClick={() => onEntry?.(s.hung.id)} className="museum-said" data-testid="museum-said"><span className="font-display"><Quote text={s.hung.text} word={s.hung.said} /></span><span className="museum-said-by">{s.hung.who}<span className="block font-medium">{V.medium}{(s.hung.times ?? 1) > 1 ? ` ×${num(s.hung.times!)}` : ''}</span></span></button>);
    if (s.kind === 'line') return spot(s.key, s.x, s.w, first(s), <button type="button" onClick={() => onEntry?.(s.hung.id)} className="museum-line" data-testid="museum-line"><span className="font-display">{f(T.quote, { q: lineOf(s.hung.text, 120) })}</span><span className="mt-3 block text-[15.5px] font-semibold">{s.hung.who}</span></button>);
    return <div key="end" className="museum-stop museum-door" style={{ left: s.x, width: s.w }}><h2 className={`${HEAD} text-[calc(var(--fw)*.16)] [html:lang(ja)_&]:text-[calc(var(--fw)*.142)]`}><Phrased text={T.began} /></h2><p className="mt-2 text-[17px] font-semibold text-slate-800">{long(s.kind === 'end' ? s.day : day)}</p></div>;
  };
  if (!shown) return null;
  return (
    <section className="museum" style={{ ['--room' as any]: wall(room), ['--fw' as any]: `${fw}px` }} data-testid="museum" data-room={room} data-n={rows ? all : -1}>
      <header className="museum-head"><div className="flex items-start justify-between gap-3"><h1 className={`${HEAD} text-[clamp(2.3rem,10vw,4.6rem)] !leading-[.98]`}><Phrased text={title} whole={[me.name, names.them]} /></h1><span className="hidden md:flex shrink-0 -mr-3 lg:mt-2">{([-1, 1] as const).map(w => <button key={w} type="button" onClick={() => go(w)} disabled={w < 0 ? view.at < 8 : view.at + view.wide > wide - 8} aria-label={w < 0 ? T.prev : T.further} className="w-12 h-12 flex items-center justify-center hover:opacity-65 disabled:opacity-25">{w < 0 ? <ChevronLeft size={30} /> : <ChevronRight size={30} />}</button>)}</span></div>
        <div className="mt-2.5 min-h-[1.6rem] text-[16.5px] font-medium text-slate-800">{rows ? (works ? f(T.open, { n: num(works) }) : T.openNone) : '\u00a0'}</div>
        {/* Its place is kept as soon as there's been a kiss, so nothing moves when the song is in */}{sings && <div className="museum-sings">{song.now && <button type="button" onClick={() => { wake(); setSinging(true); }} className="museum-song" data-testid="museum-song"><Emoji e="🎧" size="1.6em" now /><span>{KW.playOurs}</span><b>{minutes(song.now.chords * CHORD)}</b></button>}</div>}</header>
      <div ref={walk} className="museum-walk" tabIndex={0} role="region" aria-label={title} onKeyDown={e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); go(e.key === 'ArrowRight' ? 1 : -1); } }}>
        <div className="museum-wall" style={{ width: Math.max(wide, view.wide) }}>
          {them && now !== undefined && <>
            {came.map((r, i) => spot(`came-${r.slot}`, margin + i * (fw + near), fw, i ? '\u00a0' : born ? T.began : T.today, work(r)))}
            {forKiss && spot('door-kiss', door, fw, came.length && !born ? '\u00a0' : T.today, kissed ? kissOf(kissed) : <button type="button" onClick={() => { wake(); onKiss?.(); }} className="museum-work" data-testid="museum-kiss-go"><Framed small color={rooms.mine.frame} paper={tones[0].ground}><span className="kiss-wait absolute inset-0" style={{ ['--a' as any]: tones[0].ground, ['--b' as any]: tones[1].ground }}><Heart tones={tones} /></span></Framed><span className="museum-under">{kissThem}</span></button>)}
            {forDraw && spot('door-a', pads, fw, (came.length && !born) || forKiss ? '\u00a0' : T.today, mine && !sealed ? work(mine) : sealed ? bare(rooms.theirs, null, T.readyB, rooms.theirs.cloth, () => onDraw(), 'museum-unveil') : bare(rooms.mine, pen, f(T.drawName, { name: names.them }), null, () => onDraw(), 'museum-draw'))}
            {forDraw && spot('door-b', pads + fw + near, fw, '\u00a0', theirs && !sealed ? work(theirs) : sealed ? bare(rooms.mine, null, '\u00a0', rooms.mine.cloth, () => onDraw()) : bare(rooms.theirs, now?.played ? null : ask, now?.played ? f(T.drewYou, { name: names.them }) : f(T.notYet, { name: names.them }), now?.played ? rooms.theirs.cloth : null, () => onDraw(), 'museum-theirs'))}
          </>}
          {!them && !!rows && !rows.length && !entries.length && spot('door', margin, fw, '\u00a0', bare(rooms.mine, pen, names.them ? f(T.solo, { name: names.them }) : T.first, null, () => onDraw(), 'museum-draw'))}
          {some.map(oneOf)}
        </div>
      </div>
      <div className="museum-floor"><div className="museum-foot">
        {next && <button type="button" onClick={() => { if (next.what === 'kiss') wake(); next.run(); }} className="deck-btn px-6 bg-slate-900 text-white hover:bg-black" data-testid="museum-go" data-do={next.what}>{next.say}</button>}
        {(all > 0 || entries.some(e => e.kiss)) && <button type="button" onClick={() => void send()} disabled={making} className={!next ? 'deck-btn px-6 bg-slate-900 text-white hover:bg-black' : 'min-h-[3rem] px-3 text-left text-[16px] leading-tight font-semibold hover:opacity-65 disabled:opacity-60'} data-testid="museum-post">{making ? T.posting : note ?? T.postM}</button>}
      </div></div>
      {singing && song.now && <React.Suspense fallback={null}><Song song={song} title={names.them ? `${names.me} & ${names.them}` : names.me} sides={id => (song.mine(id) ? tones : [tones[1], tones[0]])} next={them && onKiss ? { say: kissThem, run: () => { wake(); setSinging(false); onKiss(); } } : undefined} onClose={() => setSinging(false)} /></React.Suspense>}
      {kiss && <KissLook hung={kiss} played={song.of(kiss)} {...sides(kiss)} onClose={() => setKiss(null)} onDown={() => { const k = kiss; setKiss(null); void kisses.down(k.id).then(ok => { if (ok) { trackEvent('kiss_down'); window.dispatchEvent(new Event('belluh:hung')); window.dispatchEvent(new Event('belluh:refresh')); } }); }} />}
      {look && <Look row={look} room={roomFor(look)} when={look.link ? long(look.day) : when(look.day)} onClose={() => setLook(null)} onBuy={i => void buy(i)} onDrop={() => void drop()} />}
    </section>
  );
};
export default Museum;
