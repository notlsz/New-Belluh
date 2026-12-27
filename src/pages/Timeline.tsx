import { useI18n, useUi } from '../i18n';
import storyUi from '../i18n/ui/story';
import photoStoryUi from '../i18n/ui/photoStory';
import howWeMetUi from '../i18n/ui/howWeMet';
import mapUi from '../i18n/ui/map';
import passportUi from '../i18n/ui/passport';
import { Emoji } from '../lib/emoji3d';
import React, { useMemo, useState, useEffect, useRef } from 'react';
import BelluhOrb from '../components/BelluhOrb';
import { JournalEntry, Circle, Insight, CircleStatus, RelationshipForecast } from '../types';
import EntryCard from '../components/EntryCard';
import WeeklyReport from '../components/WeeklyReport';
import { ChevronDown, Sparkles, X, Loader2, ArrowRight, Waves, Quote, Archive, Star, BookOpen, History, CloudSun, CloudRain, Sun, Zap, Eye, EyeOff } from 'lucide-react';
import { DAILY_PROMPTS } from '../constants';
import deckUi from '../i18n/ui/deck';
import { questionForDay, isSameDay, hideLockedAnswer } from '../lib/daily';
import { dayNumber, dayOneOf, TONES } from '../lib/deck';
import { askBelluhAboutJournal, generateRelationshipForecast, detectPatterns } from '../services/geminiService';
import { trackEvent } from '../services/analytics';
import { belluhAgent, type AgentMessage } from '../services/belluhAgent';
import OurWeeks from '../components/OurWeeks';
import { dateKey } from '../lib/deck';
import { ground } from '../lib/deck';
import { useDrawing } from '../components/draw/useDrawing';
import { useSaid } from '../components/word/useSaid';
import { useHung } from '../components/kiss/useHung';
import { useKiss } from '../components/kiss/useKiss';
import type { One } from '../lib/draw/who';
import { calm } from '../lib/useSeen';
import { useTurn } from '../lib/useTurn';

const Museum = React.lazy(() => import('../components/draw/Museum')), Daily = React.lazy(() => import('../components/draw/Daily')), SaidLines = React.lazy(() => import('../components/word/Lines')), KissDay = React.lazy(() => import('../components/kiss/Ours'));

interface TimelineProps {
  entries: JournalEntry[];
  currentUserId: string;
  partnerName?: string;
  /** The two of you, as bubbles beside your names */
  avatars?: string[];
  activeCircleId: string;
  circles: Circle[];
  onCircleChange: (circleId: string) => void;
  onLikeEntry: (id: string) => void;
  onCompose: (prompt?: string) => void;
  onSearch?: (query: string) => void; 
  onDeleteEntry: (id: string) => void;
  onUpdateEntry: (id: string, content: string) => void;
  /** Opens the Belluh conversation with this message (one Belluh, one memory). */
  onAskBelluh?: (message: string) => void;
  /** Opens the Belluh conversation. */
  onOpenBelluh?: () => void;
  /** Opens Add from your photos (offered while the journal is still nearly empty) */
  onPhotos?: () => void;
  /** Opens Bring your story from the app you met on (offered while the journal is nearly empty) */
  onHowWeMet?: () => void;
  /** The map and Afterglow are chapters of the same story */
  onMap?: () => void;
  onAfterglow?: () => void;
  /** An entry to open at, coming from a card on Home */
  at?: string | null;
  /** The dates either of you saved: with day 1 in them, each entry says which day of yours it was */
  facts?: string;
  /** Whose museum it is (docs/draw-me.md): left out for a circle of more than two, or a chapter that's over */
  museum?: { me: One; them: One | null; theirName: string } | null;
  /** Drawing somebody who isn't here yet: their way in is behind the link */
  onDrawThem?: () => void;
  /** Asked for from the plus: today's portrait, opened once */
  drawNow?: number;
  onDrawn?: () => void;
}

const NOBODY: One = { id: '', name: '', color: null };
const Timeline: React.FC<TimelineProps> = ({ entries, currentUserId, partnerName, avatars = [], activeCircleId, circles, onCircleChange, onLikeEntry, onCompose, onSearch: _onSearch, onDeleteEntry, onUpdateEntry, onAskBelluh, onOpenBelluh, onPhotos, onHowWeMet, onMap, onAfterglow, at, facts, museum, onDrawThem, drawNow = 0, onDrawn }) => {
  const M = useUi(mapUi), G = useUi(passportUi);
  const P = useUi(photoStoryUi);
  const H = useUi(howWeMetUi);
  const K = useUi(deckUi);
  const { d: d0, f, date, num } = useI18n();
  const one = useMemo(() => dayOneOf(facts), [facts]);
  const T = useUi(storyUi);
  const a = d0.app;
  const [searchQuery, setSearchQuery] = useState('');
  const [isCircleMenuOpen, setIsCircleMenuOpen] = useState(false);
  // Same question for both of you today
  const [todaysPrompt] = useState(() => questionForDay(DAILY_PROMPTS));
  // Home stays fresh: coming back to the app (or a new Belluh message) reloads the week, plans and Belluh's latest word
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const bump = () => { if (document.visibilityState !== 'hidden') setTick(t => t + 1); };
    window.addEventListener('focus', bump);
    document.addEventListener('visibilitychange', bump);
    window.addEventListener('belluh:refresh', bump);
    const iv = setInterval(bump, 120000);
    return () => { window.removeEventListener('focus', bump); document.removeEventListener('visibilitychange', bump); window.removeEventListener('belluh:refresh', bump); clearInterval(iv); };
  }, []);
  const today = new Date();
  const myAnswer = entries.find(e => e.userId === currentUserId && e.prompt === todaysPrompt && isSameDay(e.timestamp, today));
  const partnerAnswer = entries.find(e => e.userId !== currentUserId && !e.isPrivate && e.prompt === todaysPrompt && isSameDay(e.timestamp, today));

  const [isSearching, setIsSearching] = useState(false);
  const [searchAnswer, setSearchAnswer] = useState<string | null>(null);
  
  // Forecast State (Thiel Upgrade: Predictive Intelligence)
  const [forecast, setForecast] = useState<RelationshipForecast | null>(null);
  const [isLoadingForecast, setIsLoadingForecast] = useState(false);

  const [showWeeklyReport, setShowWeeklyReport] = useState(false);
  const [detectedPatterns, setDetectedPatterns] = useState<Insight[]>([]);
  const [selectedPattern, setSelectedPattern] = useState<Insight | null>(null);
  const [showPatterns, setShowPatterns] = useState(true);

  // Coming from a card on Home: this entry, wherever it is in the story
  useEffect(() => {
    if (!at) return;
    const t = setTimeout(() => document.getElementById(`entry-${at}`)?.scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }), 120);
    return () => clearTimeout(t);
  }, [at]);

  const isConstellation = activeCircleId === 'constellation';
  const activeCircle = isConstellation ? null : circles.find(c => c.id === activeCircleId);
  const isArchived = activeCircle?.status === CircleStatus.Archived;

  // Once Belluh is live her word is on Home (src/pages/Today.tsx); the older forecast and pattern cards are only for before that
  const [belluhLive, setBelluhLive] = useState<boolean | null>(null);
  // Belluh's reply to an entry sits right under it, like a comment, instead of somewhere else
  const [replies, setReplies] = useState<Record<string, AgentMessage>>({});
  useEffect(() => { belluhAgent.entryReplies().then(setReplies).catch(() => {}); }, [currentUserId, tick]);
  useEffect(() => {
    const onReply = (e: Event) => { const m = (e as CustomEvent<AgentMessage>).detail; if (m?.meta?.entry_id) setReplies(prev => ({ ...prev, [m.meta.entry_id]: m })); };
    window.addEventListener('belluh:entry-reply', onReply);
    return () => window.removeEventListener('belluh:entry-reply', onReply);
  }, []);

  useEffect(() => {
    let cancelled = false;
    belluhAgent.latest().then(r => { if (!cancelled) setBelluhLive(r.live); }).catch(() => setBelluhLive(false));
    return () => { cancelled = true; };
  }, [currentUserId]);

  // Run pattern detection when entries change (only before Belluh is live)
  useEffect(() => {
    if (belluhLive !== false) return;
    const runDetection = async () => {
        const readable = hideLockedAnswer(entries, currentUserId, todaysPrompt);
        const patterns = await detectPatterns(readable);
        setDetectedPatterns(patterns);
        
        // Auto-generate forecast if we have enough data (Simulating "Always On" OS)
        if (readable.length > 5) {
            setIsLoadingForecast(true);
            const data = await generateRelationshipForecast(readable);
            setForecast(data);
            setIsLoadingForecast(false);
        }
    };
    runDetection();
  }, [entries, belluhLive]);


  const filteredEntries = useMemo(() => {
    // Your partner's answer to today's question stays hidden until you've answered too
    let result = !myAnswer && partnerAnswer ? entries.filter(e => e.id !== partnerAnswer.id) : entries;
    if (searchQuery.trim() && !searchAnswer) { 
        const query = searchQuery.toLowerCase();
        result = result.filter(e => e.content.toLowerCase().includes(query) || e.authorName.toLowerCase().includes(query));
    }
    return result;
  }, [entries, searchQuery, searchAnswer, myAnswer?.id, partnerAnswer?.id]);

  const groupedItems = useMemo(() => {
    const sorted = [...filteredEntries].sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
    const items: (JournalEntry | { type: 'header', title: string } | { type: 'day', key: string, title: string, sub: string } | { type: 'pattern', data: Insight })[] = [];
    
    // Mix in patterns if enabled
    const processedIds = new Set<string>();
    let lastMonthStr = '', lastDay = '';

    // Insert detected patterns at the top for visibility
    if (!searchQuery && sorted.length > 0 && !isArchived && showPatterns && belluhLive === false) {
        detectedPatterns.forEach(p => {
            items.push({ type: 'pattern', data: p });
        });
    }

    sorted.forEach(entry => {
        if (processedIds.has(entry.id)) return;

        // Group by Month Year for the divider
        const entryMonthStr = date(entry.timestamp, { month: 'long', year: 'numeric' });
        
        if (entryMonthStr !== lastMonthStr) {
            items.push({ type: 'header', title: entryMonthStr });
            lastMonthStr = entryMonthStr;
        }
        // Which day of the two of you it was, once for everything written that day; just the date until day 1 is known
        const day = entry.timestamp.toDateString();
        if (day !== lastDay) {
            const n = dayNumber(one, entry.timestamp), when = date(entry.timestamp, { weekday: 'long', month: 'long', day: 'numeric' });
            items.push({ type: 'day', key: day, title: n ? f(K.day, { n: num(n) }) : when, sub: n ? when : '' });
            lastDay = day;
        }

        items.push(entry);
        processedIds.add(entry.id);
    });

    return items;
  }, [filteredEntries, detectedPatterns, searchQuery, isArchived, showPatterns, belluhLive, date, one, K, num, f]);

  const ask = async (question: string) => {
    if (!question.trim()) return;
    trackEvent('timeline_search', { query_length: question.length, agent: !!onAskBelluh });
    // Questions go to the same Belluh you talk to in the Belluh tab, with its memory and context
    if (onAskBelluh) { setSearchQuery(''); onAskBelluh(question.trim()); return; }
    setIsSearching(true); setSearchAnswer(null);
    const answer = await askBelluhAboutJournal(question, hideLockedAnswer(entries, currentUserId, todaysPrompt));
    setSearchAnswer(answer); setIsSearching(false);
  };
  const handleSearchSubmit = (e: React.FormEvent) => { e.preventDefault(); ask(searchQuery); };

  const handleAskAboutEntry = (entry: JournalEntry) => {
      const when = date(entry.timestamp, { month: 'short', day: 'numeric' });
      const excerpt = entry.content.replace(/\s+/g, ' ').slice(0, 220) + (entry.content.length > 220 ? '…' : '');
      ask(entry.userId === currentUserId
          ? f(T.aboutMyEntry, { when, excerpt })
          : f(T.aboutTheirEntry, { name: entry.authorName.split(' ')[0], when, excerpt }));
  };

  const getWeatherIcon = (type?: string) => {
      switch(type) {
          case 'Stormy': return <CloudRain className="text-slate-500" />;
          case 'Cloudy': return <CloudSun className="text-slate-400" />;
          case 'Sunny': return <Sun className="text-amber-400" />;
          case 'Clear Skies': return <Zap className="text-blue-400" />;
          default: return <Sparkles className="text-belluh-300" />;
      }
  };

  // The museum (docs/draw-me.md): the drawings, and everything here that both of them can see, hung along one wall
  const said = useSaid(museum?.me ?? null, museum?.them ?? null, tick), kissed = useHung(museum?.me ?? null, museum?.them ?? null, tick), kissing = useKiss(museum?.me.id ?? '', museum?.them?.id ?? null, tick), [lines, setLines] = useState<string | null>(null);
  const drawing = useDrawing(museum?.me ?? NOBODY, museum?.them ?? null, tick), hung = useMemo(() => (museum ? [...said, ...kissed.wall, ...entries.filter(e => (museum.them ? !e.isPrivate : e.userId === currentUserId) && (e.content.trim().length > 1 || !!e.mediaUrl)).map(e => ({ id: e.id, day: dateKey(e.timestamp), text: e.content, photo: e.mediaUrl ?? null, who: e.userId === currentUserId ? museum.me.name : museum.them?.name ?? museum.theirName, at: e.timestamp.getTime() }))] : []), [entries, said, kissed, museum, currentUserId]);
  useEffect(() => { if (drawNow && museum?.them) { drawing.setOpen(drawing.day); onDrawn?.(); } }, [drawNow, !!museum?.them]);
  // "Open my journal": past the museum, to what they wrote
  const pagesRef = useRef<HTMLDivElement>(null);
  useTurn(['journal'], () => { window.setTimeout(() => pagesRef.current?.scrollIntoView({ block: 'start', behavior: calm() ? 'auto' : 'smooth' }), 450); });
  const toEntry = (id: string) => (id.startsWith('said:') ? setLines(id.slice(5)) : document.getElementById(`entry-${id}`)?.scrollIntoView({ block: 'center', behavior: calm() ? 'auto' : 'smooth' }));
  return (
    <div className="min-h-screen bg-white" data-testid="story">
       {lines && museum?.them && <React.Suspense fallback={null}><SaidLines me={museum.me} them={museum.them} at={lines} onClose={() => setLines(null)} /></React.Suspense>}
       {museum && !isConstellation && !isArchived && <React.Suspense fallback={<div className="h-[42rem]" style={{ background: ground('rose') }} />}>
          <Museum onKiss={museum.them ? () => kissing.setOpen(true) : undefined} me={museum.me} them={museum.them} theirName={museum.theirName} entries={hung} day={drawing.day} now={drawing.today} tick={tick} onDraw={d => (museum.them ? drawing.setOpen(d ?? drawing.day) : onDrawThem?.())} onEntry={toEntry} />
          {kissing.open && museum.them && <KissDay me={museum.me} them={museum.them} theirName={museum.them.name} kiss={kissing} onClose={() => kissing.setOpen(false)} />}
          {drawing.open && museum.them && <Daily key={drawing.open} me={museum.me} them={museum.them} day={drawing.open} now={drawing.open === drawing.day ? drawing.today : drawing.open === drawing.late ? drawing.before : null} onState={x => drawing.put(drawing.open!, x)} onClose={() => { drawing.setOpen(null); setTick(t => t + 1); }} />}
       </React.Suspense>}
       <div ref={pagesRef} className={museum && !isConstellation && !isArchived ? 'relative -mt-8 rounded-t-[2.4rem] bg-white scroll-mt-6' : ''}><div className="pb-36 pt-0 px-0 max-w-2xl mx-auto">
       {/* Weekly Report Modal Overlay */}
       {showWeeklyReport && belluhLive && (
           <OurWeeks onClose={() => setShowWeeklyReport(false)} partnerName={(partnerName || '').split(' ')[0] || null} />
       )}
       {showWeeklyReport && !belluhLive && (
           <WeeklyReport 
             onClose={() => setShowWeeklyReport(false)} 
             onTryRitual={(prompt) => {
                 onCompose(prompt);
                 setShowWeeklyReport(false);
                 trackEvent('report_ritual_accepted');
             }} 
             entries={entries}
           />
       )}

       {/* Pattern Detail Modal */}
       {selectedPattern && (
           <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-md animate-fade-in" onClick={() => setSelectedPattern(null)}>
               <div className="bg-white rounded-[2rem] w-full max-w-lg mx-4 md:mx-auto shadow-2xl overflow-hidden animate-scale-in relative flex flex-col max-h-[85vh]" onClick={e => e.stopPropagation()}>
                    {/* Floating Close Button - Always visible on top right */}
                    <button 
                        onClick={() => setSelectedPattern(null)} aria-label={T.close}
                        className="absolute top-4 right-4 z-30 p-2 bg-white/50 hover:bg-white rounded-full transition-colors text-slate-500 hover:text-slate-900 shadow-sm backdrop-blur-sm"
                    >
                        <X size={20} />
                    </button>

                    {/* Scrollable Container */}
                    <div className="overflow-y-auto h-full flex flex-col">
                        
                        {/* Header Section - Background matches type */}
                        <div className={`p-6 md:p-8 relative shrink-0 ${selectedPattern.type === 'Spiral' ? 'bg-[#CDE9F2] text-cyan-950' : 'bg-belluh-50 text-slate-900'}`}>
                            {selectedPattern.type === 'Spiral' && <div className="absolute top-0 right-0 w-64 h-64 bg-white/40 rounded-full blur-[80px] pointer-events-none"></div>}
                            
                            <div className="flex items-center gap-3 mb-6 relative z-10 pr-10">
                                {selectedPattern.type === 'Spiral' ? (
                                    <div className="w-10 h-10 rounded-full bg-cyan-900/10 flex items-center justify-center"><Waves size={20} className="text-cyan-900"/></div>
                                ) : (
                                    <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center shadow-sm"><History size={20} className="text-belluh-500"/></div>
                                )}
                                <span className={`text-[10px] font-bold uppercase tracking-widest ${selectedPattern.type === 'Spiral' ? 'text-cyan-800' : 'text-belluh-600'}`}>
                                    {selectedPattern.title}
                                </span>
                            </div>
                            
                            <h2 className={`text-2xl md:text-3xl font-serif relative z-10 leading-tight ${selectedPattern.type === 'Spiral' ? 'text-cyan-950' : 'text-slate-900'}`}>
                                {selectedPattern.content}
                            </h2>
                        </div>

                        {/* Body Content */}
                        <div className="p-6 md:p-8 bg-white flex-1">
                            {/* EVIDENCE SECTION */}
                            <div className="mb-8">
                                <h4 className="text-[12px] font-semibold text-[#94a3b8] mb-4 ml-1">{T.basedOn}</h4>
                                <div className="space-y-3">
                                    {selectedPattern.relatedEntryIds && selectedPattern.relatedEntryIds.length > 0 ? (
                                        selectedPattern.relatedEntryIds.slice(0, 2).map(id => {
                                            const entry = entries.find(e => e.id === id);
                                            if (!entry) return null;
                                            return (
                                                <div key={id} className="group p-5 rounded-[1.25rem] bg-[#f8fafc] border border-slate-100 flex gap-4 items-start hover:bg-[#f1f5f9] hover:border-slate-200 transition-all duration-300">
                                                    <div className="shrink-0 mt-0.5">
                                                        <Quote size={20} className="text-slate-300 fill-slate-300" strokeWidth={0} />
                                                    </div>
                                                    <div>
                                                        <p className="text-[15px] font-serif text-slate-600 italic leading-relaxed mb-2.5">
                                                            "{entry.content.substring(0, 100)}{entry.content.length > 100 ? '...' : ''}"
                                                        </p>
                                                        <p className="text-[13px] font-semibold text-[#94a3b8] group-hover:text-[#64748B] transition-colors">
                                                            {date(entry.timestamp, { year: 'numeric', month: 'short', day: 'numeric' })}
                                                        </p>
                                                    </div>
                                                </div>
                                            )
                                        })
                                    ) : (
                                        <p className="text-sm text-slate-400 italic ml-1">{T.aggregate}</p>
                                    )}
                                </div>
                            </div>

                            <div className="bg-belluh-50/50 p-5 md:p-6 rounded-2xl border border-belluh-100 flex items-start gap-4 mb-4">
                                <Sparkles size={20} className="text-belluh-400 shrink-0 mt-0.5" />
                                <div>
                                    <h4 className="text-sm font-bold text-slate-900 mb-1">{T.advice}</h4>
                                    <p className="text-sm text-slate-600 leading-relaxed">
                                        {selectedPattern.type === 'Spiral' 
                                            ? T.adviceSpiral
                                            : T.adviceGrowth}
                                    </p>
                                </div>
                            </div>
                            
                            <button onClick={() => setSelectedPattern(null)} className="w-full mt-4 bg-slate-900 text-white py-4 rounded-xl font-bold text-sm hover:bg-black transition-transform active:scale-95 shadow-lg">
                                {T.acknowledged}
                            </button>
                        </div>
                    </div>
               </div>
           </div>
       )}

       {/* The two of you */}
       <div className={`relative ${isCircleMenuOpen ? 'z-50' : ''}`}>
          <div className="px-5 md:px-6 pt-8 pb-5 max-w-3xl mx-auto">
             <div className="flex items-start justify-between">
                <div className="relative">
                    <button 
                        onClick={() => setIsCircleMenuOpen(!isCircleMenuOpen)}
                        className="text-left group focus:outline-none"
                    >
                            {!isConstellation && avatars.length > 0 && (
                                <span className="flex items-center mb-3" aria-hidden>
                                    {avatars.map((src, i) => (
                                        <span key={i} className="belluh-pop belluh-wiggle block w-11 h-11 md:w-12 md:h-12 rounded-full ring-[3px] ring-white overflow-hidden bg-[#eef7fa]" style={{ marginLeft: i ? -14 : 0, zIndex: 5 - i, ['--r' as any]: i ? '6deg' : '-6deg', animationDelay: `${i * 90}ms` }}>
                                            <img src={src} alt="" className="w-full h-full object-cover" />
                                        </span>
                                    ))}
                                </span>
                            )}
                        <h2 className={`font-display ${museum ? 'text-[2.2rem] md:text-[2.7rem]' : 'text-[2.9rem] md:text-[3.6rem]'} text-slate-900 leading-[1.02] group-hover:opacity-70 transition-opacity flex items-center gap-2 [text-wrap:balance]`}>
                            {isConstellation ? T.myConstellation : activeCircle?.name}
                            {isArchived && <Archive size={20} className="text-slate-300" />}
                        </h2>
                        <div className="flex items-center gap-2 mt-2">
                             <span className="text-[15.5px] font-semibold text-slate-600">
                                {isConstellation ? a.allMemories : a.sharedJournal}
                             </span>
                             <ChevronDown size={17} className={`text-slate-500 transition-transform duration-300 ${isCircleMenuOpen ? 'rotate-180' : ''}`} />
                        </div>
                    </button>

                    {isCircleMenuOpen && (
                        <div className="absolute top-full left-0 mt-3 w-[19rem] max-h-[60vh] overflow-y-auto rounded-[1.7rem] bg-white shadow-2xl p-2 animate-scale-in z-50 origin-top-left">
                            {[
                                { title: T.activeCircles, list: circles.filter(c => c.status === CircleStatus.Active) },
                                { title: T.pastChapters, list: circles.filter(c => c.status === CircleStatus.Archived) },
                                { title: T.universal, list: [{ id: 'constellation', name: T.myConstellation }] },
                            ].filter(g => g.list.length).map(g => (
                                <div key={g.title}>
                                    <p className="px-4 pt-3 pb-1 text-[14px] font-medium text-slate-600">{g.title}</p>
                                    {g.list.map(c => (
                                        <button key={c.id} aria-current={activeCircleId === c.id || undefined} onClick={() => { onCircleChange(c.id); setIsCircleMenuOpen(false); }}
                                            className={`w-full min-h-[3.25rem] px-4 rounded-[1.2rem] flex items-center gap-3 text-left text-[17px] font-semibold text-slate-900 ${activeCircleId === c.id ? 'bg-slate-100' : 'hover:bg-slate-100'}`}>
                                            <span className="min-w-0 flex-1 truncate">{c.name}</span>
                                            {activeCircleId === c.id && <span aria-hidden className="shrink-0 font-bold">✓&#xFE0E;</span>}
                                        </button>
                                    ))}
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                <div className="flex items-center gap-2">
                     {belluhLive === false && <button
                        onClick={() => setShowPatterns(!showPatterns)}
                        className={`w-11 h-11 rounded-full flex items-center justify-center transition-colors hover:bg-slate-50 ${showPatterns ? 'text-[#3f7486]' : 'text-slate-300 hover:text-slate-600'}`}
                        title={showPatterns ? T.hideCards : T.showCards} aria-label={showPatterns ? T.hideCards : T.showCards} aria-pressed={!showPatterns}
                     >
                        {showPatterns ? <Eye size={20} strokeWidth={1.5} /> : <EyeOff size={20} strokeWidth={1.5} />}
                     </button>}
                     {!isConstellation && (
                         <button 
                            onClick={() => { setShowWeeklyReport(true); trackEvent('weekly_report_opened'); }}
                            aria-label={T.ourWeeks} title={T.ourWeeks}
                            className="h-11 min-w-[2.75rem] px-3 rounded-full flex items-center justify-center gap-2 text-slate-900 hover:opacity-65 group"
                         >
                            <BookOpen size={26} />
                            <span className="hidden md:inline text-[16px] font-semibold">{T.ourWeeks}</span>
                         </button>
                     )}
                </div>
             </div>

             {/* Forecast (before Belluh is live) */}
             {belluhLive === false && forecast && !isConstellation && !isArchived && showPatterns && (
                 <div className="mt-6 animate-scale-in">
                     <div className="bg-white border border-slate-100 rounded-[1.5rem] p-5 shadow-float flex items-center gap-5 relative overflow-hidden">
                         <div className="absolute top-0 left-0 w-1 h-full bg-belluh-300"></div>
                         <div className="w-12 h-12 bg-slate-50 rounded-full flex items-center justify-center shrink-0">
                             {isLoadingForecast ? <Loader2 size={20} className="animate-spin text-slate-400" /> : getWeatherIcon(forecast.weather)}
                         </div>
                         <div>
                             <div className="flex items-center gap-2 mb-1">
                                 <span className="text-[12px] font-semibold text-slate-400">{T.forecast}</span>
                                 <span className="text-[10px] bg-slate-100 px-1.5 py-0.5 rounded text-slate-600 font-bold">{forecast.velocity === 'Accelerating' ? T.velAccelerating : forecast.velocity === 'Decelerating' ? T.velDecelerating : T.velStable}</span>
                             </div>
                             <p className="text-sm font-serif text-slate-800 leading-snug">{forecast.forecast}</p>
                         </div>
                     </div>
                 </div>
             )}
          </div>
       </div>

       <div className="px-5 md:px-6 space-y-3">
          {/* Ask Belluh Search */}
          <form 
             onSubmit={handleSearchSubmit} 
             className="relative flex items-center h-[3.6rem] px-4 rounded-[1.6rem] bg-[#f3f6f8] focus-within:ring-2 focus-within:ring-slate-900"
          >
             <div className="mr-3">{isSearching ? <Loader2 size={18} className="animate-spin text-belluh-400" /> : <BelluhOrb size={20} />}</div>
             <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder={isArchived ? T.searchPast : isConstellation ? T.searchAll : a.askBella} className="flex-1 bg-transparent text-[17px] focus:outline-none font-normal placeholder:text-slate-500" />
             {searchQuery && <button type="button" onClick={() => { setSearchQuery(''); setSearchAnswer(null); }}><X size={16} className="text-slate-400" /></button>}
          </form>

          {/* Search Result Display */}
          {searchAnswer && <div className="mt-4 animate-slide-up bg-white rounded-3xl p-8 shadow-2xl border border-slate-50 relative overflow-hidden"><div className="absolute top-0 left-0 w-1.5 h-full bg-belluh-300"></div><p className="text-slate-800 font-serif leading-relaxed text-lg">{searchAnswer}</p></div>}

          {/* The same story, as a place and as an evening of your own */}
          {(onMap || onAfterglow) && (
             <div className="grid grid-cols-2 gap-3 lg:hidden">
                {[{ e: '🗺️', t: M.tab, go: onMap, bg: '#cdeedb' }, { e: '🌅', t: G.tab, go: onAfterglow, bg: '#ffd9c7' }].map(x => x.go && (
                   <button key={x.t} type="button" onClick={x.go} className="h-[4.5rem] rounded-[1.6rem] px-4 flex items-center gap-3 text-[16px] font-semibold text-slate-900 text-left" style={{ background: x.bg }}><Emoji e={x.e} size={36} className="shrink-0" /><span className="min-w-0">{x.t}</span></button>
                ))}
             </div>
          )}
       </div>

       <div className="relative min-h-[400px]">
          {/* Skip the blank page: while the journal is nearly empty, start it from your photos, or from the app you met on */}
          {(onPhotos || onHowWeMet) && !isArchived && !isConstellation && entries.filter(e => e.userId === currentUserId).length < 3 && (
              <div className="px-5 md:px-6 mt-3">
                  <div className="grid grid-cols-1 gap-3">
                      {[onPhotos ? { e: '📸', title: P.nudgeTitle, body: P.nudgeBody, cta: P.open, go: onPhotos, id: 'photos' } : null,
                        onHowWeMet ? { e: '💞', title: H.nudgeTitle, body: H.nudgeBody, cta: H.open, go: onHowWeMet, id: 'how-we-met' } : null]
                        .filter((x): x is { e: string; title: string; body: string; cta: string; go: () => void; id: string } => !!x).map(x => (
                          <button key={x.id} type="button" onClick={x.go} data-testid={`nudge-${x.id}`} className="h-full w-full text-left rounded-[2rem] p-6 md:p-7 flex items-start gap-5" style={{ background: x.id === 'photos' ? TONES.butter.bg : TONES.rose.bg }}>
                              <Emoji e={x.e} size={56} className="shrink-0" style={{ transform: 'rotate(-6deg)' }} />
                              <span className="min-w-0 h-full flex flex-col">
                                  <span className="block font-display text-[1.7rem] md:text-[1.9rem] text-slate-900 leading-[1.08] [text-wrap:balance]">{x.title}</span>
                                  <span className="mt-2 block text-[15.5px] text-slate-700 leading-[1.45] [text-wrap:pretty]">{x.body}</span>
                                  <span className="mt-auto pt-4"><span className="inline-flex max-w-full items-center gap-2 min-h-10 py-2 px-5 rounded-full bg-slate-900 text-white text-sm font-bold leading-tight">{x.cta} <ArrowRight size={15} /></span></span>
                              </span>
                          </button>
                      ))}
                  </div>
              </div>
          )}

          {/* Timeline Feed */}
          {groupedItems.map((item, index) => {
              // Header with Custom Centered Design
              if ('type' in item && item.type === 'header') {
                  return (
                      <h2 key={`header-${index}`} className={`px-5 md:px-6 ${index ? 'mt-20' : 'mt-12'} font-display text-[1.6rem] leading-none text-slate-500`}>{item.title.charAt(0).toUpperCase() + item.title.slice(1)}</h2>
                  );
              }
              if ('type' in item && item.type === 'day') {
                  return (
                      <h3 key={item.key} className="px-5 md:px-6 mt-10 mb-4 flex flex-wrap items-baseline gap-x-3.5 gap-y-1"><span className="font-display text-[2.3rem] md:text-[2.7rem] leading-none text-slate-900">{item.title.charAt(0).toUpperCase() + item.title.slice(1)}</span>{item.sub && <span className="text-[15.5px] font-medium text-slate-500">{item.sub}</span>}</h3>
                  );
              }

              // Pattern / Spiral Card (The "Kafka" Feature)
              if ('type' in item && item.type === 'pattern') {
                  const pattern = item.data as Insight;
                  const isSpiral = pattern.type === 'Spiral';
                  
                  return (
                    <div key={pattern.id} className="px-5 md:px-6 mt-4 animate-pop">
                        <div 
                            onClick={() => setSelectedPattern(pattern)}
                            className={`w-full rounded-[2rem] p-8 shadow-xl relative overflow-hidden group cursor-pointer hover:scale-[1.01] transition-transform ${isSpiral ? 'bg-[#CDE9F2] text-cyan-950' : 'bg-white border border-belluh-100'}`}
                        >
                             {/* Abstract Background Art */}
                             {isSpiral && (
                                 <div className="absolute -right-20 -top-20 w-60 h-60 bg-white/40 rounded-full blur-[80px]"></div>
                             )}
                             {!isSpiral && (
                                 <div className="absolute -left-10 -bottom-10 w-40 h-40 bg-belluh-100 rounded-full blur-[60px] opacity-60"></div>
                             )}

                             <div className="relative z-10">
                                <div className="flex items-center gap-2 mb-4">
                                    {isSpiral ? (
                                        <div className="w-8 h-8 rounded-full bg-cyan-900/10 flex items-center justify-center">
                                            <Waves size={16} className="text-cyan-900" />
                                        </div>
                                    ) : (
                                        <div className="w-8 h-8 rounded-full bg-belluh-50 flex items-center justify-center">
                                            <History size={16} className="text-belluh-500" />
                                        </div>
                                    )}
                                    <span className={`text-[10px] font-bold uppercase tracking-widest ${isSpiral ? 'text-cyan-800' : 'text-belluh-500'}`}>
                                        {pattern.title}
                                    </span>
                                </div>
                                
                                <p className={`font-serif text-xl leading-relaxed mb-6 ${isSpiral ? 'text-cyan-950' : 'text-slate-800'}`}>
                                    {pattern.content}
                                </p>
                                
                                <button 
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setSelectedPattern(pattern);
                                    }}
                                    className={`text-xs font-bold px-5 py-3 rounded-full transition-all flex items-center gap-2 ${isSpiral ? 'bg-white/60 text-cyan-950 hover:bg-white' : 'bg-belluh-50 text-belluh-900 hover:bg-belluh-100'}`}
                                >
                                    {pattern.actionLabel || T.understandWhy}
                                    <ArrowRight size={14} />
                                </button>
                             </div>
                        </div>
                    </div>
                  )
              }

              // Standard Entry
              const entry = item as JournalEntry;
              const sourceCircle = circles.find(c => c.id === entry.circleId);

              return (
                  <div key={entry.id} id={`entry-${entry.id}`} className="px-3 md:px-4 mb-3 scroll-mt-24">
                    <div className="w-full">
                        <EntryCard 
                            entry={entry} 
                            isCurrentUser={entry.userId === currentUserId} 
                            onLike={isArchived ? undefined : onLikeEntry}
                            onAskBelluh={() => handleAskAboutEntry(entry)}
                            onDelete={isArchived ? undefined : () => onDeleteEntry(entry.id)}
                            onUpdate={isArchived ? undefined : (content) => onUpdateEntry(entry.id, content)}
                            showContext={isConstellation}
                            circleName={sourceCircle?.name}
                            circleColor={sourceCircle?.themeColor}
                        />
                        {replies[entry.id] && (
                            <div className="mt-3 ml-3 flex items-start gap-3 animate-slide-up">
                                <div className="shrink-0 mt-3"><BelluhOrb size={20} /></div>
                                <div className="min-w-0 rounded-[1.4rem] rounded-tl-md bg-[#f3f6f8] px-4 py-3">
                                    <p className="text-[14px] font-semibold text-slate-900">Bella</p>
                                    <p className="mt-0.5 text-[16px] leading-snug text-slate-700">{replies[entry.id].body}</p>
                                    <button type="button" onClick={() => onOpenBelluh?.()} className="mt-1.5 text-[13px] font-bold text-[#3f7486] hover:text-slate-900">{T.reply}</button>
                                </div>
                            </div>
                        )}
                    </div>
                  </div>
              );
          })}
       </div>
       </div></div>
    </div>
  );
};

export default Timeline;