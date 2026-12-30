// belluh.com. One thought from top to bottom: a dating app is about day 1, and this is for the days after. A night out and one
// line on it; what day they're on, answered in a second; two thumbs and a kiss; the word nobody can say today and what saying it costs; ten seconds to draw each other and the wall it hangs on; two people as one face and how to become one of them; two names, and from there on it's about them (Names.tsx); a
// deck of the days after; who's the better half. Then what
// she does (the night you forgot, a date a week, the days between), a minute of film, the ordinary Tuesdays and what she notices
// when they go quiet, the photos you already have and where they stay, texting her, the science, one price for two. The order
// and what each part is for are in docs/front-door.md; what else is inside has its own page (Inside.tsx).
import React, { useState } from 'react';
import { ArrowRight, Check, Plus } from 'lucide-react';
import { rememberCta, trackEvent } from '../services/analytics';
import { usePrices } from '../lib/prices';
import { useI18n, useUi, WithNames } from '../i18n';
import hero from '../i18n/ui/hero';
import dates from '../i18n/ui/datesLanding';
import deckUi from '../i18n/ui/deck';
import logoStrip from '../i18n/ui/logoStrip';
import science from '../i18n/ui/science';
import everUi from '../i18n/ui/ever';
import { PROMISE } from '../../supabase/functions/_shared/prices';
import { LAST } from '../lib/day/count';
import { ORGANIZATIONS } from '../data/organizations';
import BelluhFilm from '../components/BelluhFilm';
import GiftSection from '../components/GiftSection';
import LogoMarquee from '../components/LogoMarquee';
import { leadingApp } from '../components/MetOnApp';
import PageLink from '../components/PageLink';
import SiteFooter from '../components/SiteFooter';
import SiteNav from '../components/SiteNav';
import TextingDemo from '../components/TextingDemo';
import BetterHalf from '../components/front/BetterHalf';
import DaysAfter from '../components/front/DaysAfter';
import DrawEach from '../components/front/DrawEach';
import Eve from '../components/front/Eve';
import HeroPhoto from '../components/front/HeroPhoto';
import KissIt from '../components/front/KissIt';
import TwoHalves from '../components/front/TwoHalves';
import ForAll from '../components/front/ForAll';
import DayIt from '../components/front/DayIt';
import DayZero from '../components/front/DayZero';
import Names from '../components/front/Names';
import Colors from '../components/front/Colors';
import DayBar from '../components/front/DayBar';
import Firsts from '../components/front/Firsts';
import Noticed from '../components/front/Noticed';
import Quiet from '../components/front/Quiet';
import SayIt from '../components/front/SayIt';
import { RollBlank, RollEverywhere, RollGaps, RollLearns, RollPrivacy } from '../components/front/Roll';
import TicketWall from '../components/front/TicketWall';
import Title from '../components/front/Title';
import Tonight from '../components/front/Tonight';
import { Between, BringIt, LastWord, OffYourPhone } from '../components/front/Parts';
import { go } from '../lib/go';
import { openHalf } from '../lib/half/open';
import { TONES } from '../lib/deck';
import { useTwo } from '../lib/two';

const FaqItem: React.FC<{ q: string; a: string; open: boolean; onToggle: () => void }> = ({ q, a, open, onToggle }) => (
  <div>
    <button type="button" onClick={onToggle} aria-expanded={open} className="w-full flex items-center justify-between gap-6 text-left py-4 md:py-5">
      <span className="faq-ask font-display text-slate-900">{q}</span>
      <Plus size={24} className={`shrink-0 text-slate-900 transition-transform duration-300 ${open ? 'rotate-45' : ''}`} />
    </button>
    <div className={`grid transition-[grid-template-rows] duration-300 ease-out ${open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
      <div className="overflow-hidden"><p className="pb-6 text-[17px] md:text-[18px] text-slate-600 leading-relaxed max-w-2xl [text-wrap:pretty]">{a}</p></div>
    </div>
  </div>
);
const LEAD = 'text-[18px] md:text-[1.3rem] leading-[1.5] text-slate-600 [text-wrap:pretty]';

interface Props { onGetStarted: () => void; onLogin: () => void; onTry: () => void }

const LandingPage: React.FC<Props> = ({ onGetStarted, onLogin, onTry }) => {
  const { d, f, num, tag, country, lang, textApps } = useI18n(), E = useUi(everUi);
  const T = useUi(hero), L = useUi(dates), K = useUi(deckUi), LS = useUi(logoStrip), SC = useUi(science), app = leadingApp(country, lang);
  const price = usePrices(), says = { apps: textApps, month: price.month, year: price.year };
  // The weekly date is the last of the questions in the list (the help center counts them) and the third one asked
  const asked = d.faq.items, FAQ = [...asked.slice(0, 2), asked[asked.length - 1], ...asked.slice(2, -1)].map(x => ({ q: x.q, a: f(x.a, says) }));
  const [free, duo, teams] = d.pricing.plans.map(p => ({ ...p, alt: f(p.alt, says), items: p.items.map(it => f(it, says)) }));
  /** A list read as sentences, ended the way the language ends them */
  const cjk = /^(ja|zh)/.test(lang), full = (x: string) => (/[.。!！?？]$/.test(x) ? x : `${x}${cjk ? '。' : '.'}`) + (cjk ? '' : ' ');
  const [openFaq, setOpenFaq] = useState<number | null>(0), two = useTwo();
  const start = (from: string) => () => { rememberCta(from); onGetStarted(); };
  const take = () => { rememberCta('half'); openHalf(); };
  /** A part of this page, or of the one about everything inside */
  const show = (id: string) => {
    const el = document.getElementById(id);
    if (!el) { go(`/inside#${id}`); return; }
    document.documentElement.dataset.drawn = ''; // everything above it at its real height, so it lands where it should
    el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-white text-slate-900 font-sans selection:bg-[#f7a8d3] selection:text-slate-900 overflow-x-hidden relative">
      <SiteNav current="home" onDark
        links={[{ label: d.nav.inside, onClick: () => go('/inside') }, { label: d.nav.pricing, onClick: () => show('pricing'), section: 'pricing' }, { label: d.nav.faq, onClick: () => show('faq'), section: 'faq' }]}
        onHome={() => window.scrollTo({ top: 0, behavior: 'smooth' })} onLogin={onLogin} onGetStarted={start('nav')} />

      <HeroPhoto onDay={() => { trackEvent('day_cta', { from: 'hero' }); go('/day'); }} onStart={start('hero')} onTry={() => { trackEvent('try_cta', { from: 'hero' }); onTry(); }} />

      <DayIt />

      <KissIt />

      <SayIt />

      <Eve onSet={() => { trackEvent('word_eve', { from: 'front' }); go('/word#eve'); }} onPlay={() => { trackEvent('word_cta', { from: 'love' }); go('/word#new'); }} />

      <DrawEach />

      <TwoHalves onTake={take} />

      <ForAll onShow={show} />

      <DayZero />

      <Names onStart={start('names')} />

      <Colors onStart={start('colors')} />

      {/* From here down the page is about whoever put their names on it */}
      <WithNames two={two}>
        <DayBar />

        <DaysAfter onStart={start('days')} />

        <BetterHalf onTake={take} />

        <Tonight />

        <TicketWall onStart={start('dates')} />

        <RollGaps />

        <OffYourPhone />

        <BelluhFilm />

        <LogoMarquee title={LS.usedBy} orgs={ORGANIZATIONS} note={LS.usedByNote} />

        <Between />

        <Noticed />

        <Quiet />

        <RollBlank />

        <RollLearns />

        <RollPrivacy />

        <RollEverywhere />

        <BringIt onStart={start('bring')} />

        <Firsts onStart={start('ask')} />

        <TextingDemo />

        {/* The studies themselves: a quiet list, no cards */}
        <section id="science" className="page-x py-24 md:py-36 scroll-mt-20">
          <div>
            <Title className="max-w-3xl">{SC.title}</Title>
            <p className={`mt-6 max-w-2xl ${LEAD}`}>{SC.sub}</p>
            <ol className="mt-14 md:mt-20 grid gap-12 md:grid-cols-3 md:gap-12">
              {SC.findings.map(x => (
                <li key={x.title}>
                  <p className="font-display text-[1.75rem] md:text-[2rem] leading-[1.08] text-slate-900 [text-wrap:balance]">{x.title}</p>
                  <p className="mt-3.5 text-[17px] leading-relaxed text-slate-600">{x.body}</p>
                  <p className="mt-3.5 text-[13.5px] leading-snug text-slate-500">{x.source}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* One price for the two of you, printed on what it buys */}
        <section id="pricing" className="page-x py-20 md:py-32 scroll-mt-16" style={{ background: '#f7a8d3' }}>
          <div className="-mx-2 md:mx-0">
            <Title className="text-center max-w-4xl mx-auto px-2">{T.season}</Title>
            <p className="mt-6 text-[18px] md:text-[1.3rem] leading-[1.5] text-slate-800 text-center max-w-2xl mx-auto px-2 [text-wrap:balance]">{d.pricing.sub}</p>
            <div className="mt-12 md:mt-16 [filter:drop-shadow(0_40px_50px_rgba(110,20,80,.2))]">
              <div className="season relative bg-white">
                <div className="px-6 pt-9 pb-9 md:px-12 md:py-14">
                  <div className="flex flex-col md:flex-row items-start justify-between gap-x-10 gap-y-5">
                    <div>
                      <p className="font-display text-[2.6rem] md:text-[3.6rem] leading-none text-slate-900">{duo.name}</p>
                      <p className="mt-3 text-[17px] leading-snug text-slate-600 max-w-sm [text-wrap:pretty]">{duo.blurb}</p>
                    </div>
                    <div className="md:text-right md:shrink-0">
                      <p className="font-display text-[2.6rem] md:text-[3.6rem] leading-none text-slate-900">{price.month}</p>
                      <p className="mt-3 text-[16px] leading-snug text-slate-600">{duo.per}</p>
                      <p className="mt-0.5 text-[16px] font-semibold leading-snug" style={{ color: TONES.rose.ink }}>{duo.alt}</p>
                      <p className="mt-0.5 text-[16px] font-semibold leading-snug text-slate-900">{f(K.each, { price: price.each })}</p>
                    </div>
                  </div>
                  <ul className="mt-9 grid gap-x-10 gap-y-3.5 md:grid-cols-2">{duo.items.map(it => <li key={it} className="flex items-start gap-3 text-[17px] leading-snug text-slate-800"><Check size={20} className="shrink-0 mt-px" /><span className="[text-wrap:pretty]">{it}</span></li>)}</ul>
                  <p className="mt-10 font-display text-[1.75rem] md:text-[2.3rem] leading-[1.08] text-slate-900 [text-wrap:balance]" data-testid="ever">{full(f(E.or, { price: price.ever, last: num(LAST) }).replace(/^./, c => c.toLocaleUpperCase(tag)))}</p>
                  <p className="mt-2.5 text-[17px] leading-snug text-slate-600 max-w-xl [text-wrap:pretty]">{price.aDay ? full(f(E.aDay, { price: price.aDay })) : ''}{E.note}</p>{PROMISE && <p className="mt-2.5 text-[17px] leading-snug font-semibold text-slate-900 max-w-xl [text-wrap:pretty]" data-testid="promise">{E.promise}</p>}
                </div>
                <div className="season-stub flex flex-col items-center justify-center text-center px-6 py-9 md:px-7">
                  <p className="font-display text-[3rem] md:text-[3.7rem] leading-[.98] text-slate-900">{K.admit}<br />{K.two}</p>
                  <p className="mt-4 text-[15px] font-semibold" style={{ color: TONES.rose.ink }}>{d.pricing.badge}</p>
                  <button type="button" onClick={start('pricing-duo')} className="deck-btn w-full mt-6 bg-slate-900 text-white hover:bg-black">{L.cta}</button>
                </div>
              </div>
            </div>
            <div className="mt-12 md:mt-16 grid gap-10 md:grid-cols-2 md:gap-16 px-2 md:px-12">
              <div>
                <p className="font-display text-[1.9rem] leading-none text-slate-900">{free.name}{lang === 'zh' ? '，' : cjk ? '、' : ', '}{free.per}</p>
                <p className="mt-3 text-[16.5px] leading-relaxed text-slate-800">{free.items.map(full).join('')}</p>
                <button type="button" onClick={start('pricing-free')} className="mt-3 h-11 text-[16px] font-semibold text-slate-900 underline decoration-2 underline-offset-[6px] hover:opacity-65">{free.cta}</button>
              </div>
              <div>
                <p className="font-display text-[1.9rem] leading-none text-slate-900">{teams.name}</p>
                <p className="mt-3 text-[16.5px] leading-relaxed text-slate-800">{teams.items.map(full).join('')}</p>
                <a href="mailto:hello@belluh.com?subject=Belluh%20for%20teams" className="mt-3 h-11 inline-flex items-center text-[16px] font-semibold text-slate-900 underline decoration-2 underline-offset-[6px] hover:opacity-65">{teams.cta}</a>
              </div>
            </div>
            <p className="mt-10 px-2 md:px-12 text-[14px] text-slate-800">{d.pricing.note}{price.dollars ? ` ${d.pricing.billedUsd}` : ''}</p>
          </div>
        </section>

        <GiftSection />

        <section id="faq" className="page-x py-20 md:py-32 scroll-mt-20">
          <div className="grid grid-cols-1 lg:grid-cols-[0.8fr_1.2fr] gap-10 lg:gap-20 items-start">
            <div className="lg:sticky lg:top-28">
              <Title>{d.faq.title}</Title>
              <p className={`mt-6 max-w-sm ${LEAD}`}>{d.faq.sub}</p>
              <PageLink to="/inside" className="mt-7 h-12 px-6 rounded-full bg-slate-900 text-white text-[16px] font-semibold inline-flex items-center gap-2 hover:bg-black">{T.inside} <ArrowRight size={17} /></PageLink>
            </div>
            <div>{FAQ.map((x, i) => <FaqItem key={x.q} q={x.q} a={x.a} open={openFaq === i} onToggle={() => setOpenFaq(openFaq === i ? null : i)} />)}</div>
          </div>
          {app && <p className="mt-14 text-[13px] leading-snug text-slate-400">{f(T.mark, { app })}</p>}
        </section>

        <LastWord onStart={start('final')} onLogin={onLogin} />
      </WithNames>

      <div className="far"><SiteFooter onTop={() => window.scrollTo({ top: 0, behavior: 'smooth' })} onSection={show} onGetStarted={start('footer')} onLogin={onLogin} /></div>
    </div>
  );
};

export default LandingPage;
