// The first screen: one line, and a stack you already know how to use. Day 1, day 9, then Belluh turns up on day 412 with
// an evening to say yes to, and the days after that run to thirty years. The last card asks what day it is for you, and
// takes that along to signing up. Everything on it is an example; the photos are the page's own (public/milestones).
import React, { useEffect, useRef, useState } from 'react';
import { useI18n, useUi } from '../../i18n';
import hero from '../../i18n/ui/hero';
import dates from '../../i18n/ui/datesLanding';
import card from '../../i18n/ui/dateCard';
import deckUi from '../../i18n/ui/deck';
import Deck, { DeckButtons, type DeckHandle, type DeckItem, type Way } from '../deck/Deck';
import Ticket from '../deck/Ticket';
import Fit from '../deck/Fit';
import { Art } from '../deck/faces';
import FirstPhoto from '../FirstPhoto';
import { sentences } from '../Lines';
import { leadingApp } from '../MetOnApp';
import { dateKey, dayNumber, localDate, TONES } from '../../lib/deck';
import { widest } from '../../lib/ems';
import { keepDayOne } from '../../lib/dayOne';
import { trackEvent } from '../../services/analytics';

const LIFE = [{ src: 'first-date', day: 1, bg: TONES.rose.bg }, { src: 'first-kiss', day: 9, bg: TONES.peach.bg }, { src: 'just-married', day: 1096, bg: TONES.butter.bg }, { src: '78th-trip', day: 9131, bg: TONES.mint.bg }, { src: '30th-anniversary', day: 10957, bg: TONES.lilac.bg }];
const ON = '#f7a8d3';

const HeroDeck: React.FC<{ onStart: () => void; onLogin: () => void }> = ({ onStart, onLogin }) => {
  const T = useUi(hero), L = useUi(dates), C = useUi(card), K = useUi(deckUi);
  const { d, f, num, country, lang } = useI18n();
  const [at, setAt] = useState(0);
  const [ev, setEv] = useState(0);
  const [one, setOne] = useState('');
  const [rest, setRest] = useState(false);
  const top = useRef<HTMLElement>(null), deck = useRef<DeckHandle>(null), app = leadingApp(country, lang), lines = sentences(app ? f(T.brand, { app }) : T.generic);
  // The first photo and the letters come first. The photo under it is fetched once the page is up and drawn at the first
  // touch: only its edge shows until then, and drawn sooner it would count as the page still loading.
  useEffect(() => {
    const fetch = () => setTimeout(() => { const first = top.current?.querySelector('img')?.currentSrc; if (first) new Image().src = first.replace(LIFE[0].src, LIFE[1].src); }, 300), draw = () => setRest(true), TOUCH = ['pointerdown', 'touchstart', 'keydown', 'wheel', 'scroll'] as const;
    if (document.readyState === 'complete') fetch(); else window.addEventListener('load', fetch, { once: true });
    TOUCH.forEach(x => window.addEventListener(x, draw, { once: true, passive: true, capture: true }));
    return () => { window.removeEventListener('load', fetch); TOUCH.forEach(x => window.removeEventListener(x, draw, { capture: true })); };
  }, []);

  const him = '/milestones/him.webp', e = L.evenings[ev], day = dayNumber(localDate(one)), icons = e.stops.length ? e.stops.map(s => s.e) : [['🥟'], ['🥟'], ['🌇']][ev];
  const next = (n: number) => () => { setAt(n); trackEvent('hero_card', { n }); };
  const photo = (i: number, n: number): DeckItem => ({
    id: LIFE[i].src, label: `${f(K.day, { n: num(LIFE[i].day) })}. ${T.days[i]}`, left: { label: T.next, run: next(n) }, right: { label: T.keep, run: next(n) },
    face: (
      <div className="absolute inset-0 bg-[#1a1210]">
        {i === 0 ? <FirstPhoto className="object-[center_30%] bg-[position:center_30%]" /> : rest && (
          <picture><source type="image/avif" srcSet={`/milestones/${LIFE[i].src}.avif`} /><img src={`/milestones/${LIFE[i].src}.webp`} alt="" decoding="async" draggable={false} className="absolute inset-0 w-full h-full object-cover object-[center_30%] animate-fade-in" /></picture>
        )}
        <span className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,.36)_0,rgba(0,0,0,0)_34%,rgba(0,0,0,0)_60%,rgba(0,0,0,.62)_100%)]" />
        <div className="deck-face text-white">
          <p className="font-display text-[clamp(2.6rem,12cqh,4rem)] leading-none">{f(K.day, { n: num(LIFE[i].day) })}</p>
          <p className="mt-auto text-[1.15rem] lg:text-[1.3rem] font-medium leading-[1.35] [text-wrap:balance]">{T.days[i]}</p>
        </div>
      </div>
    ),
  });
  const cards: { bg: string; item: DeckItem; own?: boolean }[] = [
    { bg: LIFE[0].bg, item: photo(0, 1) }, { bg: LIFE[1].bg, item: photo(1, 2) },
    { bg: TONES.sky.bg, own: true, item: {
      id: `evening-${ev}`, label: e.title, left: { label: C.another, run: () => setEv(x => (x + 1) % L.evenings.length) }, right: { label: C.imIn, run: next(3) },
      face: (
        <div className="deck-face">
          <p className="font-display text-slate-900 text-[clamp(2.2rem,10cqh,3.4rem)] leading-none">{f(K.day, { n: num(412) })}</p>
          <Art list={icons} />
          <p className="text-[15px] font-semibold" style={{ color: TONES.sky.ink }}>{T.when}</p>
          <h2 className="mt-1.5 font-display deck-title text-slate-900">{e.title}</h2>
          <div className="mt-4 flex items-center gap-3"><img src={him} alt="" draggable={false} className="w-[46px] h-[46px] rounded-full object-cover shrink-0" /><span className="text-[16px] font-semibold leading-snug text-slate-900">{f(C.theyreIn, { name: d.common.partner })}</span></div>
        </div>
      ),
    } },
    { bg: ON, item: {
      id: 'on', label: K.itsOn, left: { label: T.next, run: next(4) }, right: { label: T.keep, run: next(4) },
      face: (
        <div className="deck-face" style={{ background: TONES.rose.bg }}>
          <div className="h-[34%] min-h-0 flex flex-col justify-center overflow-hidden text-center"><Fit text={K.itsOn} max={92} min={40} one className="!leading-[1.05] !tracking-[-0.035em]" /></div>
          <div className="my-auto -mx-2"><Ticket when={T.when} title={e.title} n={12} big /></div>
          <p className="text-[16px] font-semibold leading-snug text-slate-800 text-center [text-wrap:balance]">{L.done}</p>
        </div>
      ),
    } },
    { bg: LIFE[2].bg, item: photo(2, 5) }, { bg: LIFE[3].bg, item: photo(3, 6) }, { bg: LIFE[4].bg, item: photo(4, 7) },
    { bg: TONES.rose.bg, own: true, item: {
      id: 'which', label: T.which, left: { label: K.again, run: () => { setEv(0); next(0)(); } }, right: { label: T.go, stay: true, run: () => { if (day) keepDayOne(one); onStart(); } },
      face: (
        <div className="deck-face">
          <h2 className="font-display deck-title text-slate-900"><label htmlFor="which-day">{T.which}</label></h2>
          <p className="deck-more mt-3">{T.whichNote}</p>
          <div className="flex-1 min-h-0 flex flex-col justify-center text-center overflow-hidden">{day ? <Fit as="p" text={f(K.day, { n: num(day) })} max={84} min={34} one className="!leading-[1.05]" /> : <Art list={['🗓️', '💞']} />}</div>
          <input id="which-day" type="date" value={one} min="1950-01-01" max={at === 7 ? dateKey(new Date()) : undefined} onChange={x => setOne(x.target.value)} className="w-full h-[3.6rem] rounded-2xl px-4 text-[18px] font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900" style={{ background: TONES.rose.soft }} />
        </div>
      ),
    } },
  ];
  const now = cards[at], go = (w: Way) => deck.current?.go(w);
  const cta = <button type="button" onClick={() => onStart()} className="deck-btn w-full lg:w-auto lg:px-9 bg-slate-900 text-white hover:bg-black">{L.cta}</button>;

  return (
    <section ref={top} className="relative min-h-[max(38rem,100svh)] lg:min-h-[max(43rem,100svh)] flex flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,27.5rem)] lg:gap-14 xl:gap-20 lg:items-center px-5 lg:px-14 xl:px-[max(5rem,calc(50%-38.5rem))] pt-[4.6rem] lg:pt-[5.5rem] pb-5 lg:pb-12 overflow-hidden transition-[background-color] duration-700" style={{ background: now.bg }} data-testid="hero">
      <div className="w-full max-w-[33rem] mx-auto lg:max-w-none">
        <h1 className="hero-title font-display text-slate-900" style={{ ['--ems' as any]: widest(lines) }}>{lines.map((x, i) => <span key={i} className="block whitespace-nowrap">{x}{' '}</span>)}</h1>
        <p className="mt-3 lg:mt-7 text-[17px] lg:text-[1.45rem] leading-[1.42] text-slate-800 max-w-[33rem] [text-wrap:pretty] [@media(max-width:1023px)_and_(max-height:759px)]:hidden">{T.sub}</p>
        <div className="hidden lg:flex items-center gap-7 mt-10">{cta}<button type="button" onClick={onLogin} className="h-12 text-[17px] font-semibold text-slate-900 hover:opacity-65">{d.common.haveAccount}</button></div>
        <p className="hidden lg:block mt-5 text-[15px] font-semibold text-slate-700">{L.note}</p>
      </div>
      <div className="flex-1 lg:flex-none flex flex-col w-full max-w-[33rem] mx-auto lg:max-w-none">
        <div className="relative flex-1 lg:flex-none mt-7 lg:mt-0 mx-1.5 lg:mx-0 min-h-[19rem] max-h-[37rem] lg:h-[min(38.5rem,calc(100svh-12.5rem))]">
          <Deck ref={deck} items={cards.slice(at, at + 3).map(x => x.item)} loose hint={at === 0} className="absolute inset-0" />
        </div>
        <div className="pt-6 lg:pt-8">
          {now.own ? <DeckButtons item={now.item} go={go} className="lg:min-h-[3.625rem]" /> : <div className="lg:hidden">{cta}</div>}
          <button type="button" onClick={() => (now.own ? onLogin() : go('right'))} className={`${now.own ? 'lg:hidden' : ''} mx-auto flex h-11 lg:h-[3.625rem] items-center justify-center text-[15.5px] lg:text-[16.5px] font-semibold text-slate-800 hover:text-slate-950`}>{now.own ? d.common.haveAccount : at === 0 ? T.hint : T.next}</button>
        </div>
      </div>
    </section>
  );
};

export default HeroDeck;
