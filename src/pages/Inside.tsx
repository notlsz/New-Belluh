// Everything inside Belluh: what the landing page (LandingPage.tsx) leaves for whoever wants to look closer. The app's own
// screens, what it works with, entries and what she makes of them, what stays private, Clarity, and why it exists.
import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Lock, Sparkles, Activity, TrendingUp, Fingerprint } from 'lucide-react';
import { Emoji } from '../lib/emoji3d';
import { rememberCta } from '../services/analytics';
import { belluh } from '../lib/belluhPresence';
import { go } from '../lib/go';
import { useI18n, useUi } from '../i18n';
import { wordsId } from '../i18n/locale';
import { TONES } from '../lib/deck';
import clarityLanding from '../i18n/ui/clarityLanding';
import understood from '../i18n/ui/understood';
import logoStrip from '../i18n/ui/logoStrip';
import Receipt from '../components/Receipt';
import BelluhOrb from '../components/BelluhOrb';
import SiteFooter from '../components/SiteFooter';
import SiteNav from '../components/SiteNav';
import LogoMarquee, { FADE_X } from '../components/LogoMarquee';
import Title, { Lead } from '../components/front/Title';

// A real app screen in a phone frame; sizes scale with the phone's width.
// The three screens at the top, left to right, each in the page's own language (scripts/app-screens.mjs)
const INSIDE_SCREENS = ['write', 'on', 'deck'];

const PhoneFrame: React.FC<{ src: string; alt: string; className?: string; now?: boolean }> = ({ src, alt, className = '', now }) => (
  <div className={`[container-type:inline-size] ${className}`}>
    <div className="rounded-[15cqw] bg-[#0f172a] p-[2.6cqw]">
      <img src={src} alt={alt} width={390} height={898} loading={now ? 'eager' : 'lazy'} decoding="async" className="block w-full h-auto rounded-[12.6cqw]" />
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
  const MOMENTS = d.stories.moments;
  const CLA = useUi(clarityLanding), LU = useUi(understood), LS = useUi(logoStrip);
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
      <SiteNav current="inside" clear onHome={() => go('/')} onLogin={onLogin} onGetStarted={() => { rememberCta('nav'); onGetStarted(); }} />

      {/* It opens on the app itself: three of its own screens, in the page's own language. On a phone they swipe. */}
      <section id="inside" className="relative z-10 pt-28 md:pt-36 pb-20 md:pb-24 overflow-hidden" style={{ background: TONES.butter.bg }}>
          <div className="page-x">
              <div className="max-w-4xl mx-auto text-center">
                  <Title first>{d.inside.title}</Title>
                  <Lead className="mt-6 max-w-2xl mx-auto text-slate-800">{d.inside.sub}</Lead>
              </div>
          </div>
          <div className="group mt-10 md:mt-14 flex md:justify-center items-start gap-5 md:gap-12 overflow-x-auto md:overflow-visible snap-x snap-mandatory no-scrollbar px-[calc(50%-130px)] md:px-10 pb-2">
              {INSIDE_SCREENS.map((src, i) => (
                  <figure key={src} className={`snap-center shrink-0 w-[260px] ${i === 1 ? 'md:w-[316px] relative z-10' : 'md:w-[280px] md:mt-20'} transition-transform duration-700 ${i === 0 ? 'md:-rotate-[4deg] md:group-hover:-rotate-[5deg]' : i === 2 ? 'md:rotate-[4deg] md:group-hover:rotate-[5deg]' : 'md:group-hover:-translate-y-2'}`}>
                      <PhoneFrame src={`/screens/${wordsId(lang, country)}/${src}.webp`} alt={d.inside.captions[i]} now={i < 2} />
                      <figcaption className="mt-5 text-center text-[16px] font-semibold text-slate-900">{d.inside.captions[i]}</figcaption>
                  </figure>
              ))}
          </div>
          <ol className="page-x mt-14 md:mt-20 grid gap-8 md:grid-cols-3 md:gap-12">
              {d.inside.steps.map((s, i) => (
                  <li key={s.title} className="flex md:block items-baseline gap-5">
                      <span className="w-7 md:w-auto shrink-0 block font-display text-[2.6rem] md:text-[3.4rem] leading-none" style={{ color: TONES.butter.ink }}>{i + 1}</span>
                      <div className="md:mt-3"><p className="font-display text-[1.75rem] md:text-[2rem] leading-[1.08] text-slate-900 [text-wrap:balance]">{s.title}</p><p className="mt-2.5 text-[16.5px] leading-relaxed text-slate-800 [text-wrap:pretty]">{s.text}</p></div>
                  </li>
              ))}
          </ol>
      </section>

      {/* What it's all against, in the words the front page used to open on */}
      <section className="relative z-10 page-x py-24 md:py-32" style={{ background: '#f0addd' }}>
          <Title className="say-big">{[d.hero.line1, d.hero.line2]}</Title>
          <Lead className="mt-8 max-w-2xl text-slate-900">{d.hero.sub}</Lead>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2">
              <button type="button" onClick={() => { rememberCta('hero'); onGetStarted(); }} className="deck-btn !px-9 bg-slate-900 text-white hover:bg-black">{c.startFree}</button>
              <button type="button" onClick={onLogin} className="h-12 text-[16.5px] font-semibold text-slate-900 hover:opacity-65">{c.haveAccount}</button>
          </div>
      </section>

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
