// belluh.com/kiss: what does your kiss look like? (docs/kiss.md) One thumb each on the same phone, kiss, let go. No account, no camera and no server: all
// of it happens on the phone it's on, so it can be passed around the world without anybody waiting.
import React, { useEffect, useMemo, useState } from 'react';
import { useI18n, useUi } from '../i18n';
import words from '../i18n/ui/kiss';
import SiteFooter from '../components/SiteFooter';
import SiteNav from '../components/SiteNav';
import OwnFoot from '../components/OwnFoot';
import Title, { Lead } from '../components/front/Title';
import Stage, { type At } from '../components/kiss/Stage';
import { usePost } from '../components/kiss/usePost';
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
  const T = useUi(words), { f, num, own, place, at: pathOf } = useI18n(), post = usePost();
  // The page arrives in two colors and with nobody's name on it; whose it is comes in once it's up
  const [act, setAct] = useState<Act>(actAt(null, own)), [tones, setTones] = useState<typeof PLAIN>(PLAIN), [names, setNames] = useState<[string, string]>(['', '']), [asked, setAsked] = useState<string | null>(null), [at, setAt] = useState<At>('ready'), [day, setDay] = useState(''), [nth, setNth] = useState(0), [years, setYears] = useState<[number, number] | null>(null), [eve, setEve] = useState(false), [note, setNote] = useState<string | null>(null);
  useEffect(() => { const x = keptAct(); setAct(ACTS.includes(x as Act) ? x as Act : actAt(place, own)); }, [place, own]);
  useEffect(() => { const t = openTwo(); if (t) { setNames([t.me, t.them]); if (t.by) setAsked(t.them); } const a = keptColor(), b = keptTheirs(); if (a || b) setTones([toneOf(roomOf(a, true).frame), toneOf(roomOf(b, false).frame)]); const d = dayIn(zone()); setDay(d); setEve(/-12-(?:29|30|31)$/.test(d)); }, []);
  const known = useMemo(() => (names.some(Boolean) ? names : null), [names]), i = ACTS.indexOf(act), be = own === 'th' ? 543 : 0, year = String(+day.slice(0, 4) + be), span = years && f(T.span, { a: String(years[0] + be), b: String(years[1] + be) });
  const start = () => { rememberCta('kiss'); if (hasSession()) window.location.assign('/'); else onGetStarted(); };
  const done = (k: One) => { const d = dayIn(zone()); setDay(d); setNote(null); setYears(yearsOf(Date.now(), k.ms)); setNth(keep({ id: newId(), at: Date.now(), day: d, line: write(k) })); trackEvent('kiss_done', { s: Math.floor(k.ms / 1000), act: k.act, from: 'page' }); };
  const name = (s: 0 | 1, v: string) => setNames(n => { const x: [string, string] = s ? [n[0], v] : [v, n[1]], a = nameFrom(x[0]), b = nameFrom(x[1]); if (a && b) setTwo({ me: a, them: b }); return x; });
  const tonight = async () => { trackEvent('kiss_tonight'); const [a, b] = names.map(nameFrom), url = a && b ? twoLink(webOrigin(), pathOf('/kiss'), { me: a, them: b }) : `${webOrigin()}${pathOf('/kiss')}`, r = await passOn(T.tonightText, url); if (r && r !== 'shared') setNote(r === 'copied' ? T.copied : r); };
  /** New Year's Day has a first of everything */
  const over = span ? span : day.slice(5) === '01-01' && kept().filter(k => k.day === day).length === 1 ? f(T.first[i], { y: year }) : nth > 1 ? f(T.nth[i], { n: num(nth) }) : undefined;
  return (
    <main className="font-sans text-slate-900 bg-white [word-break:auto-phrase]" data-testid="kiss-page">
      <Stage tones={tones} names={known} act={act} onAct={a => { setAct(a); keepAct(a); }} onAt={setAt} onDone={done} head={asked ? f(T.asked, { name: asked }) : undefined} sub={asked ? T.ask[i] : eve ? T.eve : undefined} note={span}
        nav={own ? <a href="/" className="word-mark" aria-label="Belluh"><span className="font-display">Belluh</span></a> : <SiteNav clear onHome={() => go('/')} onLogin={onLogin} onGetStarted={onGetStarted} />}
        low={<><p className="kiss-long">{T.apart}</p><button type="button" onClick={() => void tonight()} className="deck-btn px-8 bg-slate-900 text-white hover:bg-black" data-testid="tonight">{note ?? T.tonight}</button></>}>
        {(k, again) => <>
          <div className="w-full"><p className="mb-1.5 text-[1rem] font-medium">{T.whose}</p><div className="grid grid-cols-2 gap-2.5" dir="ltr">{([0, 1] as const).map(s => <input key={s} value={names[s]} onChange={e => name(s, e.target.value)} maxLength={24} placeholder={T.ph[s]} aria-label={T.sides[s]} autoComplete="off" enterKeyHint="done" onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); }} className="kiss-field font-display" data-testid={`name-${s}`} />)}</div></div>
          <div className="grid w-full grid-cols-2 gap-2.5"><button type="button" onClick={again} className="deck-btn bg-white text-slate-900 hover:bg-slate-50" data-testid="again">{T.again}</button><button type="button" disabled={post.busy} onClick={() => void post.go({ kiss: k, tones, names: known, day, over })} className="deck-btn bg-slate-900 text-white hover:bg-black" data-testid="post">{post.busy ? T.posting : post.note ?? T.post}</button></div>
          <div className="flex flex-wrap justify-center gap-x-6"><button type="button" disabled={post.busy} onClick={() => void post.go({ kiss: k, tones, names: known, day, over, clip: true })} className="word-link" data-testid="clip">{T.clip}</button><button type="button" onClick={start} className="word-link" data-testid="keep-all">{T.keepAll}</button></div>
        </>}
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
