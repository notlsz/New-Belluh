// The camera-roll story, after tryrollup.com's strongest ideas, in Belluh's words: a journal that starts blank while years of a
// couple's life already sit on their phones. Five parts, placed apart on the page:
//   RollBlank      a blank page, and the photos that come in around it as you arrive
//   RollLearns     what the photos hold, one kind at a time; each has its own color, and the whole screen takes it
//   RollPrivacy    the phone in airplane mode, reading on the device: the photos never leave it
//   RollGaps       the days between two dates filling in, and Bella's idea for the next one
//   RollEverywhere where each piece comes from, the one story it becomes, and Bella acting on it
// The photos are the real ones in public/milestones and public/moments; the rest are solid tiles with a 3D emoji. Everything is
// an example. Motion stops under prefers-reduced-motion.
import React, { useEffect, useRef, useState } from 'react';
import { useI18n, useUi } from '../../i18n';
import roll from '../../i18n/ui/cameraRoll';
import { Big, Emoji } from '../../lib/emoji3d';
import { TONES, type Tone } from '../../lib/deck';
import { calm, useSeen } from '../../lib/useSeen';
import BelluhOrb from '../BelluhOrb';
import { Pair } from '../deck/faces';
import { letterFace, useTwo } from '../../lib/two';
import { sentences } from '../Lines';
import Title, { Lead } from './Title';

type Snap = { src?: string; e?: string; bg?: string; pos?: string };
const P = (name: string, pos = 'center'): Snap => ({ src: `/milestones/${name}.webp`, pos });
const M = (name: string, pos = 'center'): Snap => ({ src: `/moments/${name}.webp`, pos });
const E = (e: string, bg: string): Snap => ({ e, bg });

/** One camera-roll picture: a real photo, or a solid tile with a 3D emoji standing in for one. */
const SnapTile: React.FC<{ s: Snap; className?: string; style?: React.CSSProperties; sizes?: string }> = ({ s, className = '', style, sizes = '150px' }) => (s.src
  // A tile this small takes the small copy (public/*/s, 480 wide): the full photo weighs up to ten times as much
  ? <img src={s.src} srcSet={`${s.src.replace(/\/([^/]+)$/, '/s/$1')} 480w, ${s.src} 928w`} sizes={sizes} alt="" loading="lazy" decoding="async" draggable={false} className={`object-cover select-none bg-slate-200 ${className}`} style={{ objectPosition: s.pos, ...style }} />
  : <div className={`flex items-center justify-center select-none ${className}`} style={{ background: s.bg, ...style }}><Big e={s.e!} now={false} className="w-[52%] h-auto" /></div>);

// ---------- A blank page, and everything that isn't ----------

/** Where each picture lands, m on a phone and d on a laptop: [left %, top %, width in rem], and how far it's turned */
type Spot = { s: Snap; m: [number, number, number] | null; d: [number, number, number]; r: number };
const AROUND: Spot[] = [
  { s: M('couch-hug'), m: [-3, 4, 9.4], d: [2.2, 6, 14.5], r: -6 },
  { s: M('sun-on-the-rocks', 'center 85%'), m: [31, 0, 6.4], d: [17.4, -8, 8.6], r: 5 },
  { s: M('paris-seine'), m: [74, 1, 7.4], d: [82, 3, 13], r: 5 },
  { s: P('78th-trip'), m: [50, 6, 7.2], d: [71.6, -9, 9.2], r: -4 },
  { s: M('curtain-kiss'), m: null, d: [-1.2, 49, 11], r: 4 },
  { s: P('just-married'), m: [66, 43, 9.2], d: [83.5, 43, 14.5], r: -4 },
  { s: M('river-walk'), m: null, d: [14.2, 62, 10.2], r: -5 },
  { s: M('rainy-campus'), m: [2, 52, 8.6], d: [28.5, 72, 11.5], r: 3 },
  { s: E('🍜', TONES.peach.bg), m: [27, 47, 6], d: [46.4, 77, 8.2], r: -5 },
  { s: P('30th-anniversary'), m: [40, 60, 8.4], d: [58, 71, 11.5], r: 4 },
  { s: M('couch-kiss'), m: null, d: [73.6, 64, 10], r: -6 },
];

export const RollBlank: React.FC = () => {
  const T = useUi(roll), [box, play] = useSeen<HTMLDivElement>(0.3);
  const title = sentences(T.roll.title);
  return (
    <section id="camera-roll" className="relative bg-white pt-20 md:pt-24 pb-20 md:pb-24 overflow-hidden scroll-mt-0">
      <div ref={box} className={`blank-page ${play === 'wait' ? 'blank-wait' : ''}`}>
        <div className="blank-say text-center">
          <Title className="max-w-[54rem] mx-auto">{title.length > 1 ? title : T.roll.title}</Title>
          <Lead className="mt-6 max-w-[35rem] mx-auto text-slate-600">{T.roll.sub}</Lead>
        </div>
        <div className="blank-photos" aria-hidden="true">
          {AROUND.map((p, i) => (
            <span key={i} className={`blank-photo ${p.m ? '' : 'hidden lg:block'}`} style={{ '--ml': `${p.m?.[0] ?? 0}%`, '--mt': `${p.m?.[1] ?? 0}%`, '--mw': `${p.m?.[2] ?? 0}rem`, '--dl': `${p.d[0]}%`, '--dt': `${p.d[1]}%`, '--dw': `${p.d[2]}rem`, '--r': `${p.r}deg`, '--fx': `${p.d[0] < 40 ? -1 : p.d[0] > 60 ? 1 : 0}`, '--fy': `${p.d[1] > 55 ? 1 : p.d[1] < 10 ? -0.6 : 0}`, transitionDelay: `${i * 70}ms` } as React.CSSProperties}>
              <SnapTile s={p.s} sizes="(min-width: 640px) 16rem, 10rem" className="w-full aspect-[4/5] rounded-[1.1rem] md:rounded-[1.4rem]" />
            </span>
          ))}
        </div>
      </div>
      <ol className="page-x mt-10 md:mt-16 xl:mt-20 grid gap-6 md:grid-cols-3 md:gap-12">
        {T.roll.steps.map((s, i) => <li key={s} className="flex md:block items-baseline gap-5"><span className="w-7 md:w-auto shrink-0 block font-display text-[2.6rem] md:text-[3.4rem] leading-none text-[#e07cbb]">{i + 1}</span><p className="md:mt-3 font-display text-[1.75rem] md:text-[2rem] leading-[1.08] text-slate-900 [text-wrap:balance]">{s}</p></li>)}
      </ol>
    </section>
  );
};

// ---------- What it remembers ----------

const LEARN: { e: string; snap: Snap; tone: Tone }[] = [
  { e: '✈️', snap: M('paris-seine'), tone: 'mint' },
  { e: '🍜', snap: E('🍜', TONES.peach.soft), tone: 'peach' }, // the spot you keep going back to
  { e: '📍', snap: P('first-kiss', '40% 40%'), tone: 'butter' }, // where it started
  { e: '💞', snap: M('curtain-kiss'), tone: 'rose' },
  { e: '🗓️', snap: M('couch-hug'), tone: 'lilac' },
];

export const RollLearns: React.FC = () => {
  const T = useUi(roll), items = T.learns.items;
  const [on, setOn] = useState(0);
  const [held, setHeld] = useState(false);
  const box = useRef<HTMLElement>(null);
  // Walks through them while the section is on screen, until someone picks one
  useEffect(() => {
    if (held || calm() || typeof IntersectionObserver === 'undefined' || !box.current) return;
    let timer = 0;
    const io = new IntersectionObserver(([e]) => { window.clearInterval(timer); if (e.isIntersecting) timer = window.setInterval(() => setOn(n => (n + 1) % items.length), 3200); }, { threshold: 0.4 });
    io.observe(box.current);
    return () => { io.disconnect(); window.clearInterval(timer); };
  }, [held, items.length]);
  const tone = TONES[LEARN[on].tone];
  return (
    <section ref={box} id="remembers" className="page-x py-20 md:py-24 scroll-mt-0 transition-[background-color] duration-700" style={{ background: tone.bg }}>
      <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,27.5rem)] gap-12 lg:gap-16 xl:gap-20 items-center">
        <div className="min-w-0">
          <Title>{T.learns.title}</Title>
          <Lead className="mt-6 max-w-xl text-slate-800">{T.learns.sub}</Lead>
          <ul className="mt-7 md:mt-10 flex flex-wrap gap-1.5 sm:gap-2.5 lg:block">
            {items.map((x, i) => (
              <li key={x.name}>
                <button type="button" onClick={() => { setHeld(true); setOn(i); }} aria-pressed={on === i} className={`flex items-center text-left rounded-full transition-colors duration-300 h-11 pl-2.5 pr-4 gap-2 lg:h-auto lg:p-0 lg:py-[.35rem] lg:gap-5 lg:bg-transparent ${on === i ? 'bg-slate-900 text-white lg:text-slate-900' : 'bg-white/60 text-slate-900 lg:bg-transparent lg:text-slate-900/40 lg:hover:text-slate-900/70'}`}>
                  <Emoji e={LEARN[i].e} size="1em" className={`shrink-0 text-[1.5rem] lg:text-[3rem] transition-[opacity,filter] duration-300 ${on === i ? '' : 'lg:opacity-55'}`} />
                  <span className="font-display text-[1.22rem] lg:text-[clamp(2.9rem,4.4vw,4rem)] leading-[1.06]">{x.name}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
        <div className="w-full max-w-[27.5rem] mx-auto rounded-[2.4rem] bg-white p-3 pb-7 md:p-4 md:pb-8" aria-live="off">
          <div className="relative aspect-[4/3] md:aspect-[4/3.5] rounded-[1.7rem] overflow-hidden" style={{ background: tone.soft }}>
            {LEARN.map((x, i) => <SnapTile key={x.e} s={x.snap} sizes="(min-width: 768px) 26rem, 90vw" className={`absolute inset-0 w-full h-full transition-opacity duration-500 ${i === on ? '' : 'opacity-0'}`} />)}
          </div>
          {/* All five lie on one another, so the card is as tall as the longest of them and never moves what's under it */}
          <div className="px-4 pt-6 grid [&>*]:[grid-area:1/1]">
            {items.map((x, i) => (
              <div key={x.name} className={`transition-opacity duration-300 ${i === on ? 'delay-150' : 'opacity-0 invisible'}`}>
                <p className="font-display text-[1.75rem] md:text-[1.95rem] leading-[1.08] text-slate-900 [text-wrap:balance]">{x.insight}</p>
                <dl className="mt-5 space-y-2 text-[16.5px] leading-snug">
                  {x.facts.map(k => <div key={k.k} className="flex items-baseline justify-between gap-5"><dt className="text-slate-500">{k.k}</dt><dd className="font-semibold text-slate-900 text-right">{k.v}</dd></div>)}
                </dl>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

// ---------- On the phone, and nowhere else ----------

const GRID: Snap[] = [M('couch-hug'), M('sun-on-the-rocks', 'center 85%'), P('78th-trip'), E('🍜', TONES.peach.bg), M('curtain-kiss'), M('paris-seine'), P('first-baby', 'center 30%'), M('couch-kiss'), M('rainy-campus'), P('just-married'), M('neon-kiss'), M('river-walk')];
const PHOTO_COUNT = 3912;

export const RollPrivacy: React.FC = () => {
  const T = useUi(roll), { f, tag } = useI18n(), [box, play] = useSeen<HTMLElement>(0.45);
  const [n, setN] = useState(PHOTO_COUNT);
  // The page arrives with the count done; below the screen it goes back to nothing, and counts once it's looked at
  useEffect(() => {
    if (play === 'still') return;
    if (play === 'wait') { setN(0); return; }
    let raf = 0; const t0 = performance.now();
    const tick = (t: number) => { const k = Math.min(1, (t - t0) / 2600); setN(Math.round(PHOTO_COUNT * (1 - Math.pow(1 - k, 3)))); if (k < 1) raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [play]);
  const num = new Intl.NumberFormat(tag).format(n), lit = Math.floor((n / PHOTO_COUNT) * GRID.length);
  return (
    <section ref={box} id="on-the-phone" className="page-x pt-20 md:pt-24 scroll-mt-0 overflow-hidden" style={{ background: '#9bbecb' }}>
      <div className="grid lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)] gap-12 lg:gap-24 xl:gap-32 items-center">
        <div className="lg:order-1 lg:pb-24">
          <Title>{T.device.title}</Title>
          <Lead className="mt-6 max-w-xl text-slate-900">{T.device.body}</Lead>
          <ul className="mt-9 md:mt-12 space-y-4 md:space-y-5 font-display text-[1.75rem] md:text-[2.4rem] leading-[1.05] text-slate-900 [text-wrap:balance]">
            <li className="flex items-center gap-4"><Emoji e="📸" size="1.35em" className="shrink-0" /><span>{f(T.device.count, { n: num })}</span></li>
            <li className="flex items-center gap-4"><Emoji e="🔒" size="1.35em" className="shrink-0" /><span>{T.device.uploaded}</span></li>
          </ul>
        </div>
        <div className="w-full max-w-[24rem] mx-auto h-[23rem] md:h-[33rem]">
          <div className="rounded-[3.4rem] bg-slate-900 p-3.5">
            <div className="relative rounded-[2.7rem] bg-white overflow-hidden px-4 pb-6">
              <div className="h-14 flex items-center justify-between px-3 text-[15px] font-semibold text-slate-900">
                <span>9:41</span><span className="w-[96px] h-[28px] rounded-full bg-slate-900" aria-hidden="true" /><Emoji e="✈️" size={22} />
              </div>
              <div className="mt-1 mb-4 flex items-center gap-3 px-1"><BelluhOrb size={34} /><p className="min-w-0"><span className="block text-[15.5px] font-semibold leading-snug text-slate-900">{T.device.reading}</span><span className="block text-[14px] leading-snug text-slate-500">{T.device.status}</span></p></div>
              <div className="grid grid-cols-3 gap-1.5">
                {GRID.map((s, i) => <SnapTile key={i} s={s} sizes="7.5rem" className={`w-full aspect-square rounded-[.8rem] transition-[opacity,scale] duration-500 ${i < lit ? '' : 'opacity-25 scale-95'}`} />)}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

// ---------- Between two dates ----------

/** The four days between, each with that day's picture */
const DAYS: Snap[] = [M('river-walk'), E('🎂', TONES.rose.bg), E('🌷', TONES.mint.bg), M('sun-on-the-rocks', 'center 85%')];

export const RollGaps: React.FC = () => {
  const T = useUi(roll), g = T.gaps, [box, play] = useSeen<HTMLUListElement>(0.5);
  const end = (x: { date: string; title: string; note: string }, e: string, next?: boolean) => (
    <li className="gap-day" key={x.title}>
      <p className="gap-date">{x.date}</p>
      <div className={`gap-card flex flex-col p-4 xl:p-5 ${next ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'}`}>
        <Big e={e} size="3.2rem" now={false} />
        <p className="mt-auto font-display text-[1.5rem] leading-[1.04] [text-wrap:balance]">{x.title}</p>
        <p className={`mt-1.5 text-[14.5px] leading-[1.34] [text-wrap:pretty] ${next ? 'text-white/85' : 'text-slate-600'}`}>{x.note}</p>
      </div>
    </li>
  );
  return (
    <section id="between-dates" className="py-20 md:py-24 scroll-mt-0 overflow-hidden" style={{ background: TONES.sky.bg }}>
      <div className="page-x">
        <Title>{g.title}</Title>
        <Lead className="mt-6 max-w-2xl text-slate-800">{g.sub}</Lead>
      </div>
      <ul ref={box} className={`page-x mt-10 md:mt-14 flex gap-3 md:gap-4 overflow-x-auto snap-x snap-mandatory scroll-px-6 md:scroll-px-14 no-scrollbar xl:grid xl:grid-cols-6 ${play === 'wait' ? 'gap-wait' : ''}`}>
        {end(g.last, '🍜')}
        {g.moments.map((m, i) => (
          <li key={m.date} className="gap-day">
            <p className="gap-date">{m.date}</p>
            <div className="gap-card relative overflow-hidden bg-white/55"><div className="gap-photo absolute inset-0" style={{ transitionDelay: `${250 + i * 320}ms` }}><SnapTile s={DAYS[i]} sizes="14rem" className="w-full h-full" /></div></div>
            <p className="mt-3 text-[16px] font-medium leading-snug text-slate-900 [text-wrap:balance]">{m.text}</p>
          </li>
        ))}
        {end(g.next, '🧺', true)}
      </ul>
    </section>
  );
};

// ---------- One story ----------

const SOURCE_EMOJI = ['📸', '📅', '💬', '✏️', '🗺️', '🍽️'];
/** Which source each line of their story came from */
const FROM = [0, 4, 1, 3, 5];

export const RollEverywhere: React.FC = () => {
  const T = useUi(roll), s = T.story, { d } = useI18n(), two = useTwo();
  const [on, setOn] = useState<number | null>(null), box = useRef<HTMLElement>(null), held = useRef(false);
  // One source after another lights up, with the line it became, until someone points at one
  useEffect(() => {
    if (calm() || typeof IntersectionObserver === 'undefined' || !box.current) return;
    let timer = 0, k = 0;
    const io = new IntersectionObserver(([e]) => { window.clearInterval(timer); if (e.isIntersecting) timer = window.setInterval(() => { if (!held.current) { setOn(FROM[k % FROM.length]); k += 1; } }, 1900); }, { threshold: 0.35 });
    io.observe(box.current);
    return () => { io.disconnect(); window.clearInterval(timer); };
  }, []);
  return (
    <section ref={box} id="everywhere" className="page-x py-20 md:py-24 scroll-mt-0" style={{ background: TONES.rose.bg }}>
      <div className="lg:text-center max-w-4xl lg:mx-auto">
        <Title>{s.title}</Title>
        <Lead className="mt-6 max-w-2xl lg:mx-auto text-slate-800">{s.sub}</Lead>
      </div>
      <div className="mt-8 md:mt-16 grid gap-8 lg:gap-12 xl:gap-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,23rem)_minmax(0,1fr)] items-center">
        <ul className="grid grid-cols-3 sm:grid-cols-2 lg:grid-cols-1 gap-1 sm:gap-1.5 -mx-2 sm:-mx-4" onMouseLeave={() => { held.current = false; }}>
          {s.sources.map((x, i) => (
            <li key={x.name} onMouseEnter={() => { held.current = true; setOn(i); }} className={`flex flex-col sm:flex-row items-center gap-2 sm:gap-4 min-w-0 rounded-[1.5rem] px-1 py-3 sm:px-4 transition-[background-color] duration-500 text-center sm:text-left ${on === i ? 'bg-white' : ''}`}>
              <Emoji e={SOURCE_EMOJI[i]} size={42} className="shrink-0" />
              <span className="min-w-0 max-w-full"><span className="block text-[15px] sm:text-[17px] font-semibold leading-snug text-slate-900 break-words">{x.name}</span><span className="hidden sm:block mt-0.5 text-[15.5px] leading-snug text-slate-700 [text-wrap:pretty]">{x.ex}</span></span>
            </li>
          ))}
        </ul>
        <div className="w-full max-w-[27.5rem] mx-auto rounded-[2.4rem] bg-white px-3 pt-8 pb-8">
          <div className="px-4 flex items-center gap-4"><Pair size={62} faces={[{ name: '', avatar: two ? letterFace(two.me, 0) : '/milestones/her.webp' }, { name: '', avatar: two ? letterFace(two.them, 1) : '/milestones/him.webp' }]} /><p className="font-display text-[2.1rem] leading-none text-slate-900 [word-break:keep-all] [text-wrap:balance]">{d.common.me} & {d.common.partner}</p></div>
          <ul className="px-1 mt-5 space-y-1">{s.knows.map((k, i) => <li key={k} className="flex items-start gap-3 rounded-2xl px-3 py-1.5 text-[16.5px] leading-snug text-slate-900 transition-[background-color] duration-500" style={{ background: on === FROM[i] ? TONES.rose.bg : 'transparent' }}><Emoji e={SOURCE_EMOJI[FROM[i]]} size={22} className="shrink-0" /><span>{k}</span></li>)}</ul>
        </div>
        <div className="flex flex-col gap-2.5 max-w-[27.5rem] w-full mx-auto">
          <p className="flex items-center gap-3 mb-2 text-[16px] font-semibold text-slate-900"><BelluhOrb size={40} />{s.phoneLabel}</p>
          <p className={`self-start max-w-[94%] origin-bottom-left transition-[scale] duration-500 ${on === 2 ? 'scale-105' : ''} rounded-[1.7rem] rounded-bl-[.5rem] bg-white px-6 py-5 font-display text-[1.55rem] md:text-[1.75rem] leading-[1.12] text-slate-900 [text-wrap:pretty]`}>{s.bellaSays}</p>
          <p className="self-end rounded-[1.7rem] rounded-br-[.5rem] bg-slate-900 px-6 py-3.5 font-display text-[1.55rem] md:text-[1.75rem] leading-[1.12] text-white">{s.you}</p>
          <p className="mt-3 text-[14px] text-slate-600">{s.note}</p>
        </div>
      </div>
    </section>
  );
};
