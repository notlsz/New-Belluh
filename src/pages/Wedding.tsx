// belluh.com/wedding: the guest book that opens over a lifetime (docs/day.md, "The book"). One solid color a screen: what it is, when theirs opens, the room until two are left standing,
// a line a morning, and what people ask. "Make yours" opens /day at the book.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import SiteFooter from '../components/SiteFooter';
import SiteNav from '../components/SiteNav';
import OwnFoot from '../components/OwnFoot';
import Title, { Lead } from '../components/front/Title';
import { RoomView } from '../components/day/Room';
import { useSay } from '../components/day/useSay';
import { Big } from '../lib/emoji3d';
import { useUi } from '../i18n';
import words from '../i18n/ui/wedding';
import bookUi from '../i18n/ui/dayBook';
import { dayOn } from '../lib/day/count';
import { dateKey, TONES } from '../lib/deck';
import { OLDER, type Entry } from '../lib/day/book';
import { trackEvent } from '../services/analytics';
import { go } from '../lib/go';

/** About how long people in one room have been together */
const DAYS = [20_723, 15_402, 11_204, 7_310, 4_018, 2_804, 1_460, 611, 96];
const Wedding: React.FC<{ onGetStarted: () => void; onLogin: () => void }> = ({ onGetStarted, onLogin }) => {
  const say = useSay(), { own, at } = say, T = useUi(words), B = useUi(bookUi), [now, setNow] = useState<Date | null>(null), tv = useRef<HTMLDivElement>(null), [on, setOn] = useState(false);
  // The page was written days or weeks ago: what year it is comes in once it's up
  useEffect(() => { setNow(new Date()); }, []);
  // The room only goes round while somebody can see it
  useEffect(() => { const el = tv.current; if (!el || typeof IntersectionObserver === 'undefined') return; const io = new IntersectionObserver(([e]) => setOn(e.isIntersecting), { threshold: .3 }); io.observe(el); return () => io.disconnect(); }, []);
  const make = (from: string) => { trackEvent('wedding_cta', { from }); window.location.assign(`${at('/day')}?book`); }, room = useMemo<Entry[]>(() => { const pairs = T.pairs.split('|').map(p => p.split(' & ')), t = now ?? new Date(2027, 0, 1); return pairs.map(([a, b], i) => { const d = new Date(t.getFullYear(), t.getMonth(), t.getDate() - DAYS[i % DAYS.length] + 1); return { n: ((i * 5) % 9) + 1, who: { a, b, d: dateKey(d) }, on: null, read: false, days: DAYS[i % DAYS.length] }; }); }, [T, now]);
  const button = (from: string) => <button type="button" onClick={() => make(from)} className="deck-btn px-10 bg-slate-900 text-white hover:bg-black" data-testid={`wedding-${from}`}>{T.go}</button>;
  return <main className="font-sans text-slate-900 bg-white [word-break:auto-phrase]" data-testid="wedding">
    <section className="wed is-first" style={{ background: TONES.butter.bg }}><div className="day-nav">{own ? <a href="/" className="word-mark" aria-label="Belluh"><span className="font-display">Belluh</span></a> : <SiteNav clear onHome={() => go('/')} onLogin={onLogin} onGetStarted={onGetStarted} />}</div>
      <div className="wed-in"><div><Title first>{T.h1}</Title><Lead className="mt-5 max-w-xl">{T.sub}</Lead><div className="wed-do">{button('hero')}<p>{T.easy}</p></div></div>
        <ul className="book-ahead">{[...OLDER.map(([k, n]) => [B[k], now ? say.year(dayOn(now, n)) : '']), [B.brother, say.tomorrow]].map(([who, when], i) => <li key={who} style={{ ['--i' as any]: i }}><Big e="💌" size={64} /><b>{who}</b><span className="font-display">{when || '\u00a0'}</span></li>)}</ul></div></section>
    <section className="wed" style={{ background: TONES.rose.bg }}><div className="wed-in"><div><Title>{T.old}</Title><Lead className="mt-5 max-w-xl">{T.oldB}</Lead></div><figure className="wed-paper"><p className="font-display">{T.oldLine}</p><figcaption>{B.grand}, {say.day(DAYS[0])}</figcaption></figure></div></section>
    <section className="wed is-room" style={{ background: TONES.mint.bg }}><div className="wed-head"><Title>{T.room}</Title><Lead className="mt-5 max-w-2xl mx-auto">{T.roomB}</Lead></div><div ref={tv} className="wed-tv">{on ? <RoomView say={say} B={B} b={{ id: '', key: '', a: '', b: '', d: '2027-01-01' }} all={room} show /> : <div className="room" style={{ background: TONES.butter.bg }}><div className="room-up"><h3 className="font-display">{B.up}</h3><p>{B.down}</p></div></div>}</div></section>
    <section className="wed" style={{ background: TONES.sky.bg }}><div className="wed-in"><div><Title>{T.day}</Title><Lead className="mt-5 max-w-xl">{T.dayB}</Lead></div><ul className="wed-days">{[1, 2, 3, 4].map(i => <li key={i} data-open={i === 1 ? '' : undefined}><Big e={i === 1 ? '📖' : '💌'} size={i === 1 ? 64 : 48} />{i === 1 ? <span><b className="font-display">{T.dayLine}</b><small>{B.brother}</small></span> : <span className="font-display">{now ? say.week(dayOn(now, i + 1)) : '\u00a0'}</span>}</li>)}</ul></div></section>
    <section className="wed is-asks" style={{ background: TONES.peach.bg }}><div className="wed-in"><Title>{T.asks}</Title><dl>{T.q.map(([q, a]) => <div key={q}><dt className="font-display">{q}</dt><dd>{a}</dd></div>)}</dl></div><div className="wed-do is-last">{button('end')}</div></section>
    {own ? <OwnFoot own={own} page="/wedding" /> : <div className="far"><SiteFooter onTop={() => go('/')} onSection={id => go(['pricing', 'faq'].includes(id) ? `/#${id}` : `/inside#${id}`)} onGetStarted={onGetStarted} onLogin={onLogin} /></div>}
  </main>;
};
export default Wedding;
