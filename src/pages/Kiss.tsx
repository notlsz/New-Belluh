// belluh.com/kiss: what does your kiss sound like? (docs/kiss.md, docs/kiss-song.md) One thumb each on the same phone, kiss, let go. No account, no camera and no server:
// all of it happens on the phone it's on, so it can be passed around the world without anybody waiting. Behind a link with a kiss in it, that one is heard first.
import React, { useEffect, useMemo, useState } from 'react';
import { useI18n, useUi } from '../i18n';
import words from '../i18n/ui/kiss';
import farWords from '../i18n/ui/far';
import { useFar } from '../components/kiss/useFar';
import { farIn, farLink, newRoom } from '../lib/far/link';
import { wake } from '../lib/kiss/ear';
import SiteFooter from '../components/SiteFooter';
import SiteNav from '../components/SiteNav';
import OwnFoot from '../components/OwnFoot';
import Title, { Lead } from '../components/front/Title';
import Phrased from '../components/Phrased';
import Stage, { type At } from '../components/kiss/Stage';
import { usePost } from '../components/kiss/usePost';
import { TwoLines, useSongLine } from '../components/kiss/SongLine';
import { useKept } from '../components/kiss/useKept';
import { chordsIn, LONG } from '../lib/kiss/song';
import { kissIn, type Sent } from '../lib/kiss/link';
import { ACTS, yearsOf, write, type Act, type Kiss as One } from '../lib/kiss/kiss';
import { actAt } from '../lib/kiss/where';
import { keep, keepAct, kept, keptAct, newId } from '../lib/kiss/keep';
import { toneOf } from '../lib/kiss/print';
import { keptColor, keptTheirs } from '../lib/colors';
import { roomOf } from '../lib/draw/day';
import { nameFrom } from '../lib/invite';
import { dayIn, zone } from '../lib/word/day';
import { passOn } from '../lib/passOn';
import { openTwo, setTwo, twoLink } from '../lib/two';
import { webOrigin } from '../lib/address';
import { rememberCta, trackEvent } from '../services/analytics';
import { go } from '../lib/go';
import { hasSession } from '../site/routes';

const PLAIN = [toneOf(roomOf(null, true).frame), toneOf(roomOf(null, false).frame)] as const;
/** Where it's said, so whoever doubts it can read it */
const SIX = 'https://www.gottman.com/blog/the-six-second-kiss/', STUDY = 'https://scholarcommons.scu.edu/comm/9';

const Kiss: React.FC<{ onGetStarted: () => void; onLogin: () => void }> = ({ onGetStarted, onLogin }) => {
  const T = useUi(words), F = useUi(farWords), { f, num, own, place, at: pathOf } = useI18n(), post = usePost(), line = useSongLine(), { songs, score, add } = useKept(), [sent, setSent] = useState<Sent | null>(null);
  // The page arrives in two colors and with nobody's name on it; whose it is comes in once it's up
  const [act, setAct] = useState<Act>(actAt(null, own)), [tones, setTones] = useState<typeof PLAIN>(PLAIN), [names, setNames] = useState<[string, string]>(['', '']), [asked, setAsked] = useState<string | null>(null), [at, setAt] = useState<At>('ready'), [day, setDay] = useState(''), [nth, setNth] = useState(0), [years, setYears] = useState<[number, number] | null>(null), [eve, setEve] = useState(false), [note, setNote] = useState<string | null>(null);
  useEffect(() => { const x = keptAct(); setAct(ACTS.includes(x as Act) ? x as Act : actAt(place, own)); }, [place, own]);
  // Somebody far away (docs/afar.md): whoever asks has the left thumb and sends a link, whoever opens it has the right one. Nothing is kept anywhere but on the two phones.
  const [away, setAway] = useState<{ room: string; side: 0 | 1; name: string } | null>(null), [mine, setMine] = useState<string | null>(null), side = away?.side ?? 0, far = useFar(away?.room ?? null, { side, me: { name: names[side], color: mine } });
  useEffect(() => { if (far) far.room.iAm({ name: nameFrom(names[side]), color: mine }); }, [!!far, names[side], mine]);
  const theirs = far?.them.name ?? '', color = far?.them.color ?? null; useEffect(() => { if (theirs) setNames(n => (n[side ? 0 : 1] === theirs ? n : side ? [theirs, n[1]] : [n[0], theirs])); }, [theirs, side]);
  useEffect(() => { if (color) setTones(t => (side ? [toneOf(roomOf(color, true).frame), t[1]] : [t[0], toneOf(roomOf(color, false).frame)])); }, [color, side]);
  const met = React.useRef(false); useEffect(() => { if (far && far.here !== 'out' && !met.current) { met.current = true; trackEvent('far_met', { side, page: true }); } }, [far?.here]);
  const goFar = () => { wake(); trackEvent('far_opened', { page: true }); setNote(null); setAct('hands'); setAway({ room: newRoom(), side: 0, name: '' }); }, goBack = () => { wake(); setAway(null); setNote(null); setAct(ACTS.includes(keptAct() as Act) ? keptAct() as Act : actAt(place, own)); };
  const sendFar = async () => { if (!away) return; const r = await passOn(F.page.tellText, farLink(webOrigin(), pathOf('/kiss'), { room: away.room, name: names[side], color: mine })); trackEvent('far_told', { page: true }); if (r && r !== 'shared') setNote(r === 'copied' ? T.copied : r); };
  useEffect(() => { const x = farIn(window.location.hash); if (!x) return; window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search); trackEvent('far_came'); setAct('hands'); setAway({ room: x.room, side: 1, name: x.name }); if (x.name) setNames(n => [x.name, n[1]]); setTones(t => [x.color ? toneOf(roomOf(x.color, true).frame) : PLAIN[0], keptColor() ? toneOf(roomOf(keptColor(), false).frame) : t[1]]); }, []);
  useEffect(() => { const heard = kissIn(window.location.hash); if (heard) { setSent(heard); setAct(heard.kiss.act); window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search); trackEvent('kiss_opened', { s: Math.floor(heard.kiss.ms / 1000) }); }
    const t = openTwo(); if (t) { setNames([t.me, t.them]); if (t.by) setAsked(t.them); } const a = keptColor(), b = keptTheirs(); setMine(a ?? null); if ((a || b) && !farIn(window.location.hash)) setTones([toneOf(roomOf(a, true).frame), toneOf(roomOf(b, false).frame)]); const d = dayIn(zone()); setDay(d); setEve(/-12-(?:29|30|31)$/.test(d)); }, []);
  const known = useMemo(() => (names.some(Boolean) ? names : null), [names]), i = ACTS.indexOf(act), be = own === 'th' ? 543 : 0, year = String(+day.slice(0, 4) + be), span = years && f(T.span, { a: String(years[0] + be), b: String(years[1] + be) });
  const start = () => { rememberCta('kiss'); if (hasSession()) window.location.assign('/'); else onGetStarted(); };
  const done = (k: One, _p?: unknown, id?: string) => { add(k); const d = dayIn(zone()); setDay(d); setNote(null); setYears(yearsOf(Date.now(), k.ms)); setNth(keep({ id: id ?? newId(), at: Date.now(), day: d, line: write(k) })); trackEvent('kiss_done', { s: Math.floor(k.ms / 1000), act: k.act, from: 'page', far: k.far ?? null }); };
  const name = (s: 0 | 1, v: string) => setNames(n => { const x: [string, string] = s ? [n[0], v] : [v, n[1]], a = nameFrom(x[0]), b = nameFrom(x[1]); if (a && b) setTwo({ me: a, them: b }); return x; });
  const tonight = async () => { trackEvent('kiss_tonight'); const [a, b] = names.map(nameFrom), url = a && b ? twoLink(webOrigin(), pathOf('/kiss'), { me: a, them: b }) : `${webOrigin()}${pathOf('/kiss')}`, r = await passOn(T.tonightText, url); if (r && r !== 'shared') setNote(r === 'copied' ? T.copied : r); };
  /** New Year's Day has a first of everything */
  const over = away ? F.page.go : span ? span : day.slice(5) === '01-01' && kept().filter(k => k.day === day).length === 1 ? f(T.first[i], { y: year }) : nth > 1 ? f(T.nth[i], { n: num(nth) }) : undefined;
  /** Not in the same room right now: a link for tonight */
  const lowDo = <div className="flex flex-wrap justify-center gap-x-5"><button type="button" onClick={goFar} className="word-link" data-testid="far-go">{T.apart} {F.page.go}</button><button type="button" onClick={() => void tonight()} className="word-link" data-testid="tonight">{note ?? T.tonight}</button></div>;
  const farHead = !far ? '' : far.full ? F.page.full : !far.on ? F.page.off : far.here !== 'out' ? F.page.both : F.page.ask, sendIt = <button type="button" onClick={() => void sendFar()} className="deck-btn w-full bg-slate-900 text-white hover:bg-black" data-testid="far-send">{note ?? F.page.tell}</button>;
  return (
    <main className="font-sans text-slate-900 bg-white [word-break:auto-phrase]" data-testid="kiss-page">
      <Stage key={away ? `far-${!!far}` : sent ? 'sent' : 'own'} far={far} score={score} first={away ? { now: away.side === 1, head: <Phrased text={away.name ? f(F.page.link, { name: away.name }) : F.page.linkOne} whole={[away.name]} />, sub: F.page.askB, go: T.openGo } : { now: true, head: sent ? <Phrased text={sent.names ? f(T.sent, { a: sent.names[0], b: sent.names[1] }) : T.sentOne[ACTS.indexOf(sent.kiss.act)]} whole={sent.names ?? []} /> : asked ? <Phrased text={f(T.asked, { name: asked })} whole={[asked]} /> : T.open[i], sub: sent ? undefined : T.openB, go: sent ? T.play : T.openGo, more: sent ? undefined : <>{lowDo}</>, sent: sent ? { kiss: sent.kiss, played: sent } : undefined }} tones={tones} names={known} act={away ? 'hands' : act} onAct={away ? undefined : a => { setAct(a); keepAct(a); }} onAt={setAt} onDone={done} note={away ? F.page.gap : span} head={away ? farHead : undefined} sub={away ? F.page.askB : undefined}
        nav={own ? <a href="/" className="word-mark" aria-label="Belluh"><span className="font-display">Belluh</span></a> : <SiteNav clear onHome={() => go('/')} onLogin={onLogin} onGetStarted={onGetStarted} />}
        low={away ? <>{far?.here === 'out' && !far.full && <><p className="kiss-long">{F.page.stay}</p>{sendIt}</>}<button type="button" onClick={goBack} className="word-link" data-testid="far-back">{F.page.back}</button></> : <p className="kiss-long">{eve ? T.eve : T.rules[0]}</p>}>
        {(k, again, played, hear) => { const c = played.from + chordsIn(k.ms), out = { kiss: k, played, tones, names: known, day, over }; return <>
          <p className="text-[1.0625rem] font-medium leading-snug [text-wrap:balance]" data-testid="kiss-song">{c >= LONG ? line.whole(songs.length || 1) : <TwoLines long={line.long(c)} next={line.more(c)} />}</p>
          <div className="grid w-full grid-cols-2 gap-2.5" dir="ltr" role="group" aria-label={T.whose}>{([0, 1] as const).map(s => <input key={s} value={names[s]} onChange={e => name(s, e.target.value)} maxLength={24} placeholder={T.sides[s]} aria-label={T.sides[s]} autoComplete="off" enterKeyHint="done" onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); }} className="kiss-field font-display" data-testid={`name-${s}`} />)}</div>
          <div className="grid w-full grid-cols-2 gap-2.5"><button type="button" onClick={again} className="deck-btn bg-white text-slate-900 hover:bg-slate-50" data-testid="again">{T.again}</button><button type="button" disabled={!!post.busy} onClick={() => void post.go(out)} className="deck-btn bg-slate-900 text-white hover:bg-black" data-testid="post">{post.label}</button></div>
          <div className="flex flex-wrap justify-center gap-x-5">{hear}<button type="button" disabled={!!post.busy} onClick={() => void post.go(out, 'link')} className="word-link" data-testid="kiss-send">{T.send}</button><button type="button" onClick={start} className="word-link" data-testid="keep-all">{T.keepAll}</button></div>
        </>; }}
      </Stage>
      {at !== 'on' && <>
        <section className="page-x py-20 md:py-28" style={{ background: '#fde9a9' }}><div className="grid gap-10 lg:grid-cols-2 lg:gap-20"><div><Title>{T.every}</Title><Lead className="mt-5 max-w-xl text-slate-800">{T.everyB}</Lead><button type="button" onClick={start} className="deck-btn mt-8 px-10 bg-slate-900 text-white hover:bg-black" data-testid="kiss-join">{T.keep}</button></div>
          <div><h2 className="font-display text-[1.9rem] leading-none">{T.rulesT}</h2><ul className="word-rules mt-5">{T.rules.map(r => <li key={r}>{r}</li>)}</ul></div></div></section>
        {!own && act === 'kiss' && <section className="page-x py-20 md:py-28 bg-white"><Title>{T.six}</Title><Lead className="mt-5 max-w-2xl text-slate-700">{T.study}</Lead><p className="mt-4 flex flex-wrap gap-x-7"><a href={SIX} target="_blank" rel="noopener noreferrer" className="word-link inline-flex items-center">Gottman Institute</a><a href={STUDY} target="_blank" rel="noopener noreferrer" className="word-link inline-flex items-center">Floyd et al., 2009</a></p></section>}
        {own ? <OwnFoot own={own} page="/kiss" /> : <div className="far"><SiteFooter onTop={() => go('/')} onSection={id => go(['pricing', 'faq'].includes(id) ? `/#${id}` : `/inside#${id}`)} onGetStarted={onGetStarted} onLogin={onLogin} /></div>}
      </>}
    </main>
  );
};
export default Kiss;
