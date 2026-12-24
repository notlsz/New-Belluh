// Everything inside Belluh, one part at a time: what the landing page (LandingPage.tsx) leaves out so it can say one thing.
// How it starts from your photos, Bella at work, the app's own screens, where your story comes from, what she notices, what
// stays private, and why it exists.
import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Lock, Sparkles, Activity, TrendingUp, Fingerprint, Heart, MessageCircle } from 'lucide-react';
import { Emoji } from '../lib/emoji3d';
import { rememberCta } from '../services/analytics';
import { belluh } from '../lib/belluhPresence';
import { go } from '../lib/go';
import { useI18n, useUi } from '../i18n';
import { wordsId } from '../i18n/locale';
import { TONES } from '../lib/deck';
import science from '../i18n/ui/science';
import clarityLanding from '../i18n/ui/clarityLanding';
import understood from '../i18n/ui/understood';
import quietNotice from '../i18n/ui/quietNotice';
import logoStrip from '../i18n/ui/logoStrip';
import Receipt from '../components/Receipt';
import BelluhOrb from '../components/BelluhOrb';
import BellaAtWork from '../components/BellaAtWork';
import BelluhSpeech from '../components/BelluhSpeech';
import SiteFooter from '../components/SiteFooter';
import SiteNav from '../components/SiteNav';
import QuietNotice from '../components/QuietNotice';
import FirstPhoto from '../components/FirstPhoto';
import AskMoments, { PENDING_ASK } from '../components/AskMoments';
import LogoMarquee, { FADE_X } from '../components/LogoMarquee';
import { RollSteps, RollLearns, RollPrivacy, RollGaps, RollEverywhere } from '../components/CameraRollStory';

// A real app screen in a phone frame; sizes scale with the phone's width
// The three screens in Inside Belluh, left to right, each in the page's own language (scripts/app-screens.mjs)
const INSIDE_SCREENS = ['write', 'on', 'deck'];

const PhoneFrame: React.FC<{ src: string; alt: string; className?: string }> = ({ src, alt, className = '' }) => (
  <div className={`[container-type:inline-size] ${className}`}>
    <div className="rounded-[15cqw] bg-[#0f172a] p-[2.6cqw] shadow-[0_50px_100px_-30px_rgba(15,23,42,0.45),0_30px_80px_-30px_rgba(240,173,221,0.55)] ring-1 ring-black/5">
      <img src={src} alt={alt} width={390} height={898} loading="lazy" decoding="async" className="block w-full h-auto rounded-[12.6cqw]" />
    </div>
  </div>
);

// Example entries for the stories strip, each with what Belluh does with it
const MOMENT_TONES = ['bg-white', 'bg-[#fdf0f8]', 'bg-[#eef7fa]'];

// What Belluh connects to, shown in the second scrolling strip
const INTEGRATIONS = [
  { name: 'WhatsApp', domain: 'whatsapp.com', logo: '/logos/whatsapp.png' },
  { name: 'Google Calendar', domain: 'calendar.google.com', logo: '/logos/google-calendar.png' },
  { name: 'Apple iCloud', domain: 'icloud.com', logo: '/logos/icloud.png' },
  { name: 'Outlook', domain: 'outlook.live.com', logo: '/logos/outlook.png' },
  { name: 'Gemini', domain: 'gemini.google.com', logo: '/logos/gemini.png' },
];

// Tap Belluh and it becomes something else, then back to water
const FUN_SHAPES = ['🦒', '🐈', '🐬', '🦋', '🦖', '🌻', '🚀', '❤️'];
function useShapeTap() {
  const { d } = useI18n();
  const [n, setN] = useState(-1);
  const cur = useRef(-1);
  const tap = () => {
    const next = cur.current + 1 >= FUN_SHAPES.length ? -1 : cur.current + 1;
    if (next < 0) belluh.become('water', 'water', false);
    else belluh.become({ emoji: FUN_SHAPES[next] }, d.common.shapes[next] ?? '', false);
    cur.current = next; setN(next);
  };
  return { tap, label: n < 0 ? null : d.common.shapes[n] ?? '' };
}

interface InsideProps { onGetStarted: () => void; onLogin: () => void; onGoToAbout: () => void }

const Inside: React.FC<InsideProps> = ({ onGetStarted, onLogin, onGoToAbout }) => {
  const { d, f, lang, country } = useI18n();
  const c = d.common;
  // The headline is set to the longest of its two lines, so each stays on one line on a phone where it can, and the words
  // never climb onto the couple's faces (characters of Chinese, Japanese and Korean are twice as wide)
  const longest = Math.max(...[d.hero.line1, d.hero.line2].map(l => [...l].reduce((n, ch) => n + (ch > '\u2e80' ? 2 : 1), 0)));
  const heroSize = longest <= 15 ? 'text-[clamp(2.4rem,12.3vw,3rem)] sm:text-[4.5rem] lg:text-[clamp(3.4rem,5.4vw,5.5rem)]'
    : longest <= 18 ? 'text-[clamp(1.95rem,9.6vw,2.5rem)] sm:text-[4rem] lg:text-[clamp(3rem,4.7vw,4.9rem)]'
      : 'text-[clamp(1.8rem,8.6vw,2.2rem)] sm:text-[3.4rem] lg:text-[clamp(2.7rem,4.2vw,4.4rem)]';
  const MOMENTS = d.stories.moments;
  const SC = useUi(science), CLA = useUi(clarityLanding), LU = useUi(understood), QN = useUi(quietNotice), LS = useUi(logoStrip);
  const ctaTap = useShapeTap();
  // Settled once the page is up, so its first drawing is the same everywhere
  const [isDesktop, setIsDesktop] = useState(false);
  useEffect(() => { const onR = () => setIsDesktop(window.innerWidth >= 768); onR(); window.addEventListener('resize', onR); return () => window.removeEventListener('resize', onR); }, []);
  /** A part of this page, or of the home page when it's there */
  const show = (id: string) => {
    const el = document.getElementById(id);
    if (!el) { go(`/#${id}`); return; }
    document.documentElement.dataset.drawn = '';
    el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#fcfcfc] text-slate-900 font-sans selection:bg-[#f0addd] selection:text-white overflow-x-hidden relative">
      <SiteNav current="inside" onDark onHome={() => go('/')} onLogin={onLogin} onGetStarted={() => { rememberCta('nav'); onGetStarted(); }} />

      {/* Hero, after hinge.co: one photo and one line, set large. The couple keep their faces: they sit above the words on
          a phone and to the right of them on a laptop, and the dark of the bar carries on behind the words. */}
      <section className="relative z-10 h-[100svh] min-h-[620px] overflow-hidden bg-[#0b0b0c]">
          <div className="absolute inset-x-0 top-0 h-[66%] lg:h-full lg:left-[36%] overflow-hidden">
              <div className="relative h-full" style={{ animation: 'heroIn 1.6s cubic-bezier(0.16,1,0.3,1) both' }}>
                  <FirstPhoto className="object-[center_24%] bg-[position:center_24%] md:object-[center_40%] md:bg-[position:center_40%] lg:object-[center_34%] lg:bg-[position:center_34%]" />
              </div>
              <div className="absolute inset-x-0 bottom-0 h-[52%] bg-gradient-to-t from-[#0b0b0c] via-[#0b0b0c]/65 to-transparent lg:hidden" />
              <div className="absolute inset-y-0 left-0 w-[42%] bg-gradient-to-r from-[#0b0b0c] to-transparent hidden lg:block" />
          </div>
          <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-black/45 to-transparent pointer-events-none" />
          <div className="absolute inset-x-0 bottom-0">
              <div className="max-w-[1440px] mx-auto px-5 md:px-20 pb-10 md:pb-16" style={{ animation: 'heroRise 1s 0.1s cubic-bezier(0.16,1,0.3,1) both' }}>
                  <h1 className={`font-serif font-bold text-white tracking-[-0.02em] leading-[1.02] ${heroSize} lg:max-w-[44vw] [text-wrap:balance] [word-break:auto-phrase]`}>
                      {d.hero.line1}<br />{d.hero.line2}
                  </h1>
                  <p className="mt-5 text-[17px] md:text-[1.3rem] text-white/85 leading-relaxed max-w-xl lg:max-w-[min(36rem,41vw)] min-h-[3.4rem] [text-wrap:pretty]">
                      <BelluhSpeech key={d.hero.sub} text={d.hero.sub} delay={150} pace={3.2} />
                  </p>
                  <div className="mt-7 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
                      <button onClick={() => { rememberCta('hero'); onGetStarted(); }} className="group h-14 px-8 rounded-full bg-white text-[#1a1a1a] text-[16px] font-bold inline-flex items-center justify-center gap-2 hover:bg-white/90 transition-colors">
                          {c.startFree} <ArrowRight size={17} className="transition-transform group-hover:translate-x-0.5" />
                      </button>
                      <button onClick={onLogin} className="h-12 sm:h-14 px-4 rounded-full text-[15px] font-semibold text-white/90 hover:text-white underline-offset-4 hover:underline">
                          {c.haveAccount}
                      </button>
                  </div>
                  <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-[13px] sm:text-sm text-white/80 [@media(max-height:780px)_and_(max-width:639px)]:hidden">
                      <span className="inline-flex items-center gap-2"><Heart size={15} /> {d.hero.chipFree}</span>
                      <span className="inline-flex items-center gap-2"><Lock size={15} /> {d.hero.chipPrivate}</span>
                      <span className="inline-flex items-center gap-2"><MessageCircle size={15} /> {d.hero.chipText}</span>
                  </div>
              </div>
          </div>
          {/* The words move but never fade: they can be read from the first moment the page is on screen */}
          <style dangerouslySetInnerHTML={{ __html: `@keyframes heroIn { from { transform: scale(1.06); opacity: .6; } to { transform: scale(1); opacity: 1; } } @keyframes heroRise { from { transform: translateY(18px); } to { transform: none; } } @media (prefers-reduced-motion: reduce) { [style*="heroIn"], [style*="heroRise"] { animation: none !important; } }` }} />
      </section>

      {/* The promise in one line, the way Hinge leads with its mission */}
      <section className="relative z-10 px-6 pt-16 pb-4 md:pt-24">
          <div className="max-w-3xl mx-auto text-center">
              <p className="font-serif text-[1.9rem] md:text-[2.8rem] leading-[1.15] tracking-tight text-slate-900 [text-wrap:balance]">{SC.missionLine}</p>
              <p className="mt-4 text-[17px] md:text-lg text-slate-500 leading-relaxed max-w-xl mx-auto [text-wrap:pretty]">{SC.missionSub}</p>
          </div>
      </section>

      {/* The problem: a blank journal while years of the two of you sit on your phones; then what the photos hold, and
          that they never leave the phone */}
      <RollSteps />
      <RollLearns />
      <RollPrivacy />

      <BellaAtWork />

      {/* Between dates, Belluh keeps up, so the next one isn't a guess */}
      <RollGaps />

      {/* Real app screens */}
      <section id="inside" className="relative z-10 px-6 pb-28 scroll-mt-24">
          <div className="max-w-6xl mx-auto">
              <h2 className="text-3xl md:text-5xl font-serif text-center leading-tight mb-4 drop-shadow-sm">
                  <span className="text-slate-900">{d.inside.title}</span>
              </h2>
              <p className="text-center text-lg text-slate-500 font-light mb-12">{d.inside.sub}</p>

              <div className="group relative md:h-[760px] rounded-[2.5rem] md:rounded-[3rem] overflow-hidden" style={{ background: TONES.butter.bg }}>

                  {/* Three real screens side by side, each fully in view; on phones they swipe */}
                  <div className="relative flex md:justify-center items-start gap-5 md:gap-12 overflow-x-auto md:overflow-visible snap-x snap-mandatory no-scrollbar px-[calc(50%-125px)] md:px-10 pt-10 md:pt-16 pb-8 md:pb-0">
                      {INSIDE_SCREENS.map((src, i) => (
                          <figure key={src} className={`snap-center shrink-0 w-[250px] ${i === 1 ? 'md:w-[316px] relative z-10' : 'md:w-[280px] md:mt-20'} transition-transform duration-700 ${i === 0 ? 'md:-rotate-[4deg] md:group-hover:-rotate-[5deg] md:group-hover:-translate-x-1' : i === 2 ? 'md:rotate-[4deg] md:group-hover:rotate-[5deg] md:group-hover:translate-x-1' : 'md:group-hover:-translate-y-2'}`}>
                              <PhoneFrame src={`/screens/${wordsId(lang, country)}/${src}.webp`} alt={d.inside.captions[i]} />
                              <figcaption className="md:hidden mt-4 text-center text-sm font-semibold text-slate-600">{d.inside.captions[i]}</figcaption>
                          </figure>
                      ))}
                  </div>
              </div>

              <div className="mt-6 flex flex-col md:flex-row items-center justify-center gap-3">
                  <div className="w-full max-w-[340px] rounded-3xl bg-white border border-slate-100 shadow-[0_20px_50px_-24px_rgba(15,23,42,0.25)] p-3.5 flex gap-3">
                      <div className="shrink-0 pt-0.5"><BelluhOrb size={32} /></div>
                      <div className="min-w-0">
                          <div className="flex items-center justify-between gap-3"><span className="text-sm font-bold text-slate-900">Bella</span><span className="text-xs text-slate-400">{c.now}</span></div>
                          <p className="text-[13px] md:text-sm text-slate-600 leading-snug mt-0.5">{f(d.inside.picked, { partner: c.partner })}</p>
                      </div>
                  </div>
                  <div className="inline-flex items-center gap-2.5 rounded-full bg-white border border-slate-100 shadow-[0_20px_50px_-24px_rgba(15,23,42,0.25)] px-5 py-3.5">
                      <Lock size={16} className="text-[#3f7486]" />
                      <span className="text-sm font-bold text-slate-700">{d.inside.private}</span>
                  </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-12 mt-14 px-2">
                  {d.inside.steps.map((s, i) => (
                      <div key={i}>
                          <p className="text-xs font-bold tracking-widest text-[#f0addd]">{i + 1}</p>
                          <p className="mt-2 font-serif text-2xl text-slate-900">{s.title}</p>
                          <p className="mt-2 text-slate-500 font-light leading-relaxed">{s.text}</p>
                      </div>
                  ))}
              </div>
          </div>
      </section>

      {/* Where the story comes from, and Bella acting on it; this took the place of the "works with" logo strip */}
      <RollEverywhere />

      {/* What Belluh works with */}
      <LogoMarquee title={LS.worksWith} orgs={INTEGRATIONS} note={LS.worksWithNote} />

      {/* Infinite Marquee Section */}
      <section id="stories" className="relative z-10 py-20 md:py-28 overflow-hidden scroll-mt-20">
        <div className="max-w-6xl mx-auto px-6 mb-14 md:mb-20 flex flex-col md:flex-row md:items-end md:justify-between gap-6">
            <div>
                <h2 className="font-serif text-5xl md:text-7xl tracking-tight text-slate-900 leading-[1.02]">{d.stories.title1}<br className="hidden md:block" /> <span className="whitespace-nowrap">{d.stories.title2}</span></h2>
            </div>
            <p className="text-slate-500 text-lg md:text-xl font-light leading-relaxed max-w-sm md:text-right">
                {d.stories.sub}
            </p>
        </div>

        <div>
            {[MOMENTS].map((row, r) => (
                <div key={r} className="relative flex overflow-hidden group py-12 -my-9" style={FADE_X}>
                    <div className={`flex w-max ${r ? 'animate-marquee-reverse' : 'animate-marquee'} group-hover:[animation-play-state:paused]`} style={{ animationDuration: r ? '75s' : '65s', willChange: 'transform', backfaceVisibility: 'hidden' }}>
                        {[...row, ...row].map((m, i) => (
                            <article key={i} aria-hidden={i >= row.length ? true : undefined} className={`shrink-0 mx-3 md:mx-4 w-[300px] md:w-[380px] min-h-[300px] rounded-[1.75rem] p-7 md:p-8 flex flex-col shadow-[0_18px_40px_-24px_rgba(15,23,42,0.25)] transition-transform duration-500 hover:-translate-y-1.5 hover:rotate-0 ${MOMENT_TONES[i % 3]} ${i % 2 ? 'rotate-[0.8deg]' : '-rotate-[0.8deg]'}`}>
                                <div className="flex items-center justify-between gap-3">
                                    <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-400">{m.when}</p>
                                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400">{i % 5 === 3 ? <><Lock size={11} /> {c.justMe}</> : c.shared}</span>
                                </div>
                                <p className="mt-5 flex-1 font-serif text-xl md:text-[1.45rem] leading-snug text-slate-800 whitespace-normal">{m.text}</p>
                                <div className="mt-7 flex items-start gap-2.5 rounded-2xl bg-white/70 px-3.5 py-3 whitespace-normal">
                                    <BelluhOrb size={18} className="mt-0.5" />
                                    <p className="text-[13px] leading-snug text-slate-600"><span className="font-serif font-bold text-[#7fa7b6]">Bella</span> {m.bella}</p>
                                </div>
                            </article>
                        ))}
                    </div>
                </div>
            ))}
        </div>
      </section>
      
      {/* The old belluh.com, brought back: its colors, its grid and its strongest points, with true copy */}
      <section id="intelligence" className="relative z-10 px-6 pb-24 pt-24 md:pt-32 scroll-mt-24">
          <div className="max-w-7xl mx-auto">
              <div className="text-center mb-14 md:mb-16">
                   <h2 className="text-4xl md:text-6xl font-serif font-bold text-slate-900 mb-6 tracking-tighter [text-wrap:balance] [word-break:auto-phrase]">{LU.title}</h2>
                   <p className="text-lg md:text-xl text-slate-500 max-w-2xl mx-auto leading-relaxed font-light [text-wrap:pretty]">{LU.sub}</p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                  <div className="md:col-span-8 bg-white rounded-[2.5rem] p-8 md:p-10 border border-slate-100 shadow-[0_20px_50px_-12px_rgba(0,0,0,0.08)] flex flex-col justify-between gap-10 relative overflow-hidden group hover:scale-[1.005] transition-all duration-700 md:min-h-[440px]">
                      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-gradient-to-bl from-[#CDE9F2]/40 to-transparent rounded-bl-full opacity-60 pointer-events-none"></div>
                      <div className="relative z-10">
                          <div className="flex items-center gap-2.5 mb-8">
                              <Sparkles size={18} className="text-[#f0addd] fill-[#f0addd]" />
                              <span className="text-xs font-bold uppercase tracking-widest text-slate-400">{LU.weekly}</span>
                          </div>
                          <h3 className="text-3xl md:text-5xl font-serif text-slate-900 leading-[1.15] mb-6 tracking-tight [text-wrap:balance]">
                              {LU.insightPre}<span className="text-[#f0addd] underline decoration-[#f0addd]/30 underline-offset-4 decoration-4">{LU.insightWord}</span>{LU.insightPost}
                          </h3>
                          <p className="text-lg text-slate-500 leading-relaxed max-w-2xl font-light">{LU.insightDetail}</p>
                      </div>
                      <div className="relative z-10 flex flex-col md:flex-row md:items-center gap-5 md:gap-6">
                          <button onClick={() => { rememberCta('insight'); onGetStarted(); }} className="h-14 px-8 bg-slate-50 hover:bg-slate-100 rounded-full text-sm font-bold text-slate-900 transition-colors inline-flex items-center justify-center gap-2 border border-slate-100">
                              {LU.view} <ArrowRight size={16} />
                          </button>
                          <div className="flex items-center gap-2 text-slate-400">
                              <Activity size={16} className="text-[#9bbecb]" />
                              <span className="text-xs font-medium">{LU.from}</span>
                          </div>
                      </div>
                  </div>
                  <div className="md:col-span-4 bg-white rounded-[2.5rem] p-8 border border-slate-100 shadow-[0_20px_50px_-12px_rgba(0,0,0,0.08)] flex flex-col justify-between gap-6 relative overflow-hidden hover:scale-[1.01] transition-transform duration-500 min-h-[300px]">
                      <div className="flex justify-between items-center">
                          <span className="text-xs font-bold uppercase tracking-widest text-slate-400">{LU.synergy}</span>
                          <span className="h-6 px-3 bg-[#f0addd]/10 text-[#c06ba5] rounded-full text-[11px] font-bold inline-flex items-center gap-1"><TrendingUp size={12} /> +12</span>
                      </div>
                      <div className="flex items-end gap-2 h-28">
                          {[20, 45, 30, 60, 45, 80, 70, 50, 90, 85].map((h, i) => (
                              <div key={i} className={`flex-1 rounded-t-md ${i % 2 === 0 ? 'bg-[#CDE9F2]' : 'bg-[#f0addd]'}`} style={{ height: `${h}%`, opacity: 0.6 + i / 20 }} />
                          ))}
                      </div>
                      <div>
                          <div className="text-6xl font-sans font-semibold tracking-tighter text-slate-900">94</div>
                          <p className="text-sm text-slate-500 mt-1 font-medium">{LU.synergyNote}</p>
                      </div>
                  </div>
              </div>
          </div>
      </section>

      <section id="features" className="relative z-10 py-24 md:py-32 px-6 bg-slate-50/50 scroll-mt-24">
        <div className="max-w-7xl mx-auto space-y-10 md:space-y-16">
            <div className="group relative bg-white rounded-[3rem] p-8 md:p-20 shadow-2xl shadow-slate-200/50 border border-white overflow-hidden transition-transform duration-700 hover:scale-[1.01]">
                <div className="absolute top-0 right-0 w-[800px] h-[800px] bg-gradient-to-b from-[#f0addd]/25 to-transparent rounded-full blur-[120px] -translate-y-1/2 translate-x-1/3 opacity-60 group-hover:opacity-100 transition-opacity duration-1000 pointer-events-none"></div>
                <div className="relative z-10 grid grid-cols-1 lg:grid-cols-[1.15fr_1fr] items-center gap-12 lg:gap-16">
                    <div>
                        <div className="inline-flex items-center gap-2 h-9 px-4 bg-slate-100 rounded-full mb-8">
                             <Sparkles size={14} className="text-[#f0addd]" />
                             <span className="text-xs font-bold uppercase tracking-widest text-slate-500">{QN.label}</span>
                        </div>
                        <h2 className="text-[2.6rem] md:text-7xl font-serif font-semibold tracking-tighter [word-break:auto-phrase] [text-wrap:balance] text-slate-900 mb-6 leading-[1.02]">{LU.pattern1}<br/><span className="text-[#9bbecb]">{LU.pattern2}</span></h2>
                        <p className="text-xl md:text-2xl text-slate-500 leading-relaxed font-light max-w-lg [word-break:auto-phrase] [text-wrap:pretty]">{QN.body}</p>
                    </div>
                    <QuietNotice />
                </div>
            </div>

            <div className="group relative bg-[#CDE9F2] rounded-[3rem] p-8 md:p-20 shadow-2xl overflow-hidden text-slate-900 transition-transform duration-700 hover:scale-[1.01]">
                 <div className="absolute top-[-20%] right-[-10%] w-[600px] h-[600px] bg-white/40 rounded-full blur-[80px] pointer-events-none animate-float"></div>
                 <div className="absolute bottom-[-10%] left-[-20%] w-[500px] h-[500px] bg-white/30 rounded-full blur-[60px] pointer-events-none animate-pulse-slow"></div>
                 <div className="relative z-10 flex flex-col md:flex-row items-center gap-10 md:gap-24">
                     <div className="flex-1 text-center md:text-left">
                         <div className="inline-flex items-center gap-2 h-9 px-4 bg-white/60 backdrop-blur-sm rounded-full mb-8 border border-white/40 shadow-sm">
                             <Lock size={14} className="text-cyan-700" />
                             <span className="text-xs font-bold uppercase tracking-widest text-cyan-900">{LU.vaultLabel}</span>
                         </div>
                         <h2 className="text-[2.6rem] md:text-7xl font-serif font-semibold tracking-tighter [word-break:auto-phrase] [text-wrap:balance] text-cyan-950 mb-6 leading-[1.02]">{LU.vault1}<br/><span className="text-cyan-700">{LU.vault2}</span></h2>
                         <p className="text-xl md:text-2xl text-cyan-900/80 leading-relaxed font-light">{LU.vaultBody}</p>
                     </div>
                     <div className="relative w-72 h-60 md:w-80 md:h-80 flex items-center justify-center shrink-0" aria-hidden>
                          <div className="relative animate-float">
                                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-white/50 blur-[70px] rounded-full"></div>
                                <div className="relative z-10 drop-shadow-[0_15px_35px_rgba(50,120,160,0.15)]">
                                    <div className="relative w-64 h-48 md:w-72 md:h-56">
                                        <div className="absolute bottom-0 left-4 w-28 h-28 md:w-32 md:h-32 bg-white rounded-full"></div>
                                        <div className="absolute bottom-2 right-4 w-32 h-32 md:w-36 md:h-36 bg-white rounded-full"></div>
                                        <div className="absolute bottom-12 left-14 w-36 h-36 md:w-40 md:h-40 bg-white rounded-full"></div>
                                        <div className="absolute bottom-8 right-20 w-24 h-24 md:w-28 md:h-28 bg-white rounded-full"></div>
                                        <div className="absolute bottom-4 left-10 w-48 h-20 bg-white blur-lg rounded-full"></div>
                                    </div>
                                </div>
                                <Sparkles className="absolute -top-4 right-10 text-white w-8 h-8 animate-pulse fill-white/60" />
                                <Sparkles className="absolute bottom-10 -left-6 text-white w-5 h-5 animate-pulse fill-white/60" />
                          </div>
                     </div>
                 </div>
            </div>

            <div className="bg-[#fcfcfc] rounded-[3rem] p-8 md:p-16 border border-slate-100 shadow-xl relative overflow-hidden group hover:shadow-2xl transition-all duration-500">
                <div className="absolute top-0 right-0 w-80 h-80 bg-gradient-to-bl from-[#f0addd]/25 to-transparent rounded-bl-full opacity-60 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none"></div>
                <div className="relative z-10 grid grid-cols-1 lg:grid-cols-[1fr_auto] items-center gap-8 lg:gap-16">
                    <div>
                        <Fingerprint size={30} className="text-slate-900 mb-7" />
                        <h3 className="text-4xl md:text-5xl font-serif font-semibold text-slate-900 mb-4 tracking-tight [word-break:auto-phrase]">{LU.learnsTitle}</h3>
                        <p className="text-lg md:text-xl text-slate-500 leading-relaxed max-w-xl">{LU.learnsBody}</p>
                    </div>
                    <div className="flex flex-wrap gap-2.5 lg:grid lg:grid-cols-2 lg:gap-3">
                        {LU.modes.map((m, i) => (
                            <span key={m} className={`h-10 md:h-11 px-4 md:px-5 rounded-full text-[13px] md:text-sm font-bold inline-flex items-center justify-center whitespace-nowrap shadow-sm ${i % 2 === 0 ? 'bg-[#f7d8ee] text-[#831843]' : 'bg-[#CDE9F2] text-cyan-900'}`}>{m}</span>
                        ))}
                    </div>
                </div>
            </div>
        </div>
      </section>

      <AskMoments title={LU.firstsTitle} lead={LU.askLead} names={LU.firsts} asks={LU.asks} onAsk={(text) => { try { localStorage.setItem(PENDING_ASK, text); } catch { /* storage off */ } rememberCta('ask'); onGetStarted(); }} />

      <section id="moments" className="relative z-10 py-24 overflow-hidden bg-white/50 backdrop-blur-sm scroll-mt-24">
        <div className="max-w-7xl mx-auto px-6 mb-14 text-center">
            <h2 className="text-4xl md:text-6xl font-serif font-semibold text-slate-900 mb-6 tracking-tighter">{LU.momentsTitle}</h2>
            <p className="text-slate-500 text-lg max-w-2xl mx-auto leading-relaxed [text-wrap:pretty]">{LU.momentsSub}</p>
        </div>
        <div className="relative w-full overflow-hidden py-4" style={{ maskImage: 'linear-gradient(to right, transparent, black 10%, black 90%, transparent)', WebkitMaskImage: 'linear-gradient(to right, transparent, black 10%, black 90%, transparent)' }}>
             <div className="flex gap-6 md:gap-8 w-max animate-marquee hover:[animation-play-state:paused]" style={{ animationDuration: '45s' }}>
                 {[...LU.entries, ...LU.entries].map((t, idx) => (
                     <div key={idx} className={`w-[300px] md:w-[340px] h-[220px] rounded-3xl border border-black/5 shrink-0 p-8 flex flex-col justify-between hover:scale-[1.02] transition-all shadow-[0_2px_10px_rgba(0,0,0,0.02)] hover:shadow-[0_20px_40px_rgba(0,0,0,0.06)] ${idx % 5 === 2 ? 'bg-[#CDE9F2]' : 'bg-[#f7d8ee]'}`}>
                         <span className="text-5xl opacity-60 text-white font-serif leading-none">❝</span>
                         <p className={`font-serif text-lg leading-relaxed line-clamp-3 ${idx % 5 === 2 ? 'text-cyan-950' : 'text-[#5e1c43]'}`}>{t}</p>
                         <div className={`text-[11px] font-bold uppercase tracking-widest ${idx % 5 === 2 ? 'text-cyan-800' : 'text-[#831843]'}`}>{LU.entry} {100 + (idx % 5) + 1}</div>
                     </div>
                 ))}
             </div>
        </div>
      </section>

      {/* Clarity: the cost of years spent unsure, and a private way to see clearly sooner. Private to each partner. */}
      <section id="clarity" className="relative z-10 px-6 py-20 md:py-28 scroll-mt-24">
          <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-[1fr_1.15fr] gap-10 lg:gap-20 items-start">
              <div>
                  <p className="flex items-center gap-2 text-sm font-semibold text-[#3f7486]"><Emoji e="🫧" size={20} />{CLA.kicker}</p>
                  <h2 className="mt-4 font-serif text-[2.1rem] md:text-5xl leading-[1.1] tracking-tight text-slate-900 [text-wrap:balance]">{CLA.title}</h2>
              </div>
              <div>
                  <p className="text-[17px] md:text-lg text-slate-600 leading-relaxed [text-wrap:pretty]">{CLA.body}</p>
                  <p className="mt-6 flex items-center gap-3 rounded-2xl bg-[#fdf0f8] px-5 py-4 text-[15px] text-[#9d3f78] leading-relaxed"><Emoji e="🔒" size={22} className="shrink-0" />{CLA.private}</p>
                  <p className="mt-4 text-xs font-semibold text-[#3f7486]">{CLA.sources}</p>
              </div>
          </div>
      </section>

      {/* Why Belluh exists, in Jimmy's words, next to the evening it started with */}
      <section id="why" className="relative z-10 px-6 py-20 md:py-28 scroll-mt-24">
          <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-[1.25fr_1fr] items-center gap-16 lg:gap-20">
              <div>
                  <span className="block font-serif text-8xl leading-[0.5] text-[#f0addd] select-none" aria-hidden="true">&ldquo;</span>
                  <blockquote className="mt-2 font-serif text-[2.1rem] md:text-[3.4rem] leading-[1.1] tracking-tight text-slate-900">
                      {d.why.quote}
                  </blockquote>
                  <p className="mt-8 text-lg md:text-xl text-slate-500 font-light leading-relaxed max-w-xl">
                      {d.why.body}
                  </p>
                  <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-4">
                      <p className="font-serif text-2xl italic text-[#9bbecb]">{d.why.by}</p>
                      <button onClick={onGoToAbout} className="group inline-flex items-center gap-2 h-11 px-5 rounded-full bg-white border border-slate-200 text-sm font-semibold text-slate-700 hover:border-slate-400 hover:text-slate-900 transition-colors">
                          {d.why.read} <ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" />
                      </button>
                  </div>
              </div>
              <button onClick={onGoToAbout} aria-label={d.why.readLabel} className="block w-full max-w-[340px] mx-auto lg:mr-0">
                  <Receipt />
              </button>
          </div>
      </section>

      {/* The last word before the footer */}
      <section className="relative z-10 px-6 pb-24 md:pb-32">
          <div className="relative max-w-6xl mx-auto overflow-hidden rounded-[2.5rem] md:rounded-[3rem] bg-gradient-to-br from-[#eef7fa] via-white to-[#fdf0f8] border border-white shadow-[0_40px_100px_-50px_rgba(63,116,134,0.5)]">
              <div className="absolute -top-32 -right-24 w-[460px] h-[460px] rounded-full bg-[#CDE9F2]/60 blur-[100px] pointer-events-none" />
              <div className="relative grid grid-cols-1 md:grid-cols-[1fr_auto] items-center gap-10 px-8 py-14 md:px-16 md:py-20">
                  <div className="text-center md:text-left">
                      <h2 className="font-serif text-5xl md:text-7xl tracking-tight leading-[1.0]">
                          <span className="text-[#9bbecb]">{d.cta.line1}</span><br /><span className="text-[#f0addd] italic">{d.cta.line2}</span>
                      </h2>
                      <p className="mt-6 text-lg md:text-xl text-slate-500 font-light leading-relaxed max-w-lg mx-auto md:mx-0">{d.cta.sub}</p>
                      <div className="mt-9 flex flex-col sm:flex-row items-center justify-center md:justify-start gap-3">
                          <button onClick={() => { rememberCta('final'); onGetStarted(); }} className="group w-full sm:w-auto h-14 px-8 rounded-full bg-slate-900 text-white text-[15px] font-bold inline-flex items-center justify-center gap-2 hover:bg-black transition-colors">{c.startFree} <ArrowRight size={17} className="transition-transform group-hover:translate-x-0.5" /></button>
                          <button onClick={onLogin} className="w-full sm:w-auto h-14 px-7 rounded-full text-[15px] font-semibold text-slate-600 hover:text-slate-900 hover:bg-white transition-colors">{c.haveAccount}</button>
                      </div>
                  </div>
                  <div className="flex flex-col items-center">
                      <BelluhOrb size={isDesktop ? 220 : 150} onTap={ctaTap.tap} label={c.bellaTapLabel} />
                      <p className="mt-3 h-5 text-xs font-semibold text-slate-400" aria-live="polite">{ctaTap.label ? f(c.tapAgain, { shape: ctaTap.label }) : c.tapBella}</p>
                  </div>
              </div>
          </div>
      </section>

      <SiteFooter onTop={() => go('/')} onSection={show} onGetStarted={() => { rememberCta('footer'); onGetStarted(); }} onLogin={onLogin} />
    </div>
  );
};

export default Inside;
