
import { useI18n, useUi } from '../i18n';
import bellaUi from '../i18n/ui/bella';
import React, { useState, useEffect, useRef } from 'react';
import BelluhOrb from '../components/BelluhOrb';
import { belluh } from '../lib/belluhPresence';
import { Insight, ChatMessage, RelationshipArchetype, UserPersona } from '../types';
import { chatWithBelluh, generateDailyReflection, getRelationshipArchetype, softenConflictMessage, detectPersonaFromEntries } from '../services/geminiService';
import { belluhAgent, AgentMessage, WeekView } from '../services/belluhAgent';
import WeeklyCard from '../components/WeeklyCard';
import PlanCard from '../components/PlanCard';
import UsThread from '../components/UsThread';
import BelluhActions from '../components/BelluhActions';
import { Sparkles, Wand2, Activity, ArrowUp, Heart, Check, X, Brain, Trash2, ImagePlus, Lightbulb } from 'lucide-react';
import BellaPlate, { type PlateView } from '../components/BellaPlate';
import { uploadPrivate, resolveMedia } from '../services/media';
import { supabase } from '../lib/supabaseClient';
import { trackEvent } from '../services/analytics';
import fromPhotosUi from '../i18n/ui/fromPhotos';
import passportUi from '../i18n/ui/passport';
import type { MemoryEngine } from '../lib/memory/types';
import { memoryEnabled } from '../lib/memory/index';
import { loadEngine } from '../lib/memory/engineRef';
import { aiAllowed } from '../lib/memory/consent';
import { progressLine } from '../lib/memory/agent';
import { chatWithDevice, loadCites, saveCites } from '../lib/memory/devicechat';
import { useFromPhotos } from '../lib/memory/fromPhotos';
import { looksLikeDateAsk } from '../lib/memory/gaps';
import { shotForBella, type ShotPlan } from '../lib/memory/screenshots';
import { FromPhotosPanel, CitedPhotos } from '../components/memory/FromPhotos';
import { Sheet, fillT } from '../components/memory/bits';
import { Emoji } from '../lib/emoji3d';

interface AICoachProps {
  insights: Insight[];
  entryTexts: string[];
  onTriggerPremium: () => void;
  userName?: string;
  /** A question asked from elsewhere in the app (the home "Ask Belluh" bar, an entry card), sent on open. */
  initialMessage?: string | null;
  onInitialMessageSent?: () => void;
  /** Opens the journal composer with a prompt ("How was ramen night?"). */
  onCompose?: (prompt: string) => void;
  /** Which conversation to open: "me" (just you and Belluh) or "us" (with your partner). Defaults to the last one used. */
  initialSpace?: 'me' | 'us';
  /** Shown as a panel over Home (from the Ask Belluh bar) rather than as its own tab. */
  inSheet?: boolean;
  /** Opens with Bella mediating (Saudade heard "we had a fight"). */
  startMediating?: boolean;
  onClose?: () => void;
}

/** A new reply appears word by word, quickly, so it reads like Belluh is talking rather than a block landing. */
// Belluh's reply appears word by word, and every word moves the water: it's talking.
const Reveal: React.FC<{ text: string; onTick?: () => void }> = ({ text, onTick }) => {
  const parts = text.split(/(\s+)/);
  const [n, setN] = useState(0);
  const stop = useRef<null | (() => void)>(null);
  useEffect(() => { stop.current = belluh.talk(); return () => stop.current?.(); }, []);
  useEffect(() => {
    if (n >= parts.length) { const t = setTimeout(() => stop.current?.(), 350); return () => clearTimeout(t); }
    const word = parts[n].trim();
    const delay = word ? 35 + Math.min(10, word.length) * 8 + (/[.,!?;:]$/.test(word) ? 120 : 0) : 0;
    const t = setTimeout(() => { if (word) belluh.word(word); setN(x => x + 1); onTick?.(); }, delay);
    return () => clearTimeout(t);
  }, [n, parts.length]);
  return <>{parts.slice(0, n).join('')}{n < parts.length && <span className="inline-block w-1.5 h-4 align-middle ml-0.5 bg-belluh-300/70 animate-pulse rounded-sm" />}</>;
};

const firstName = (n?: string) => (n ?? '').trim().split(/\s+/)[0] || '';

const BelluhAvatar: React.FC<{ thinking?: boolean }> = ({ thinking }) => (
  <div className="w-8 shrink-0 mt-0.5 flex justify-center"><BelluhOrb size={30} thinking={thinking} /></div>
);

// A note Belluh drafted for your partner. Nothing is sent until you tap Send.
const NoteDraft: React.FC<{ msg: AgentMessage; onSend: (id: string, text: string) => Promise<void>; onDiscard: (id: string) => Promise<void> }> = ({ msg, onSend, onDiscard }) => {
  const [text, setText] = useState(msg.body);
  const [busy, setBusy] = useState(false);
  const { f } = useI18n();
  const T = useUi(bellaUi);
  const boxRef = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const fit = () => {
      const el = boxRef.current;
      if (el) { el.style.height = 'auto'; el.style.height = `${el.scrollHeight + 2}px`; }
    };
    fit();
    // Re-measure once the serif font has loaded, or the last line gets clipped
    (document as any).fonts?.ready?.then(fit);
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, [text]);
  const status = msg.meta?.status ?? 'draft';
  const to = msg.meta?.to_name || T.partnerTo;

  if (status === 'sent') {
    return (
      <div className="ml-12 max-w-[85%] rounded-3xl border border-belluh-100 bg-belluh-50/40 p-5">
        <p className="font-serif text-[16px] leading-relaxed text-slate-700 whitespace-pre-wrap">{msg.body}</p>
        <p className="mt-3 text-xs font-bold text-belluh-500 flex items-center gap-1.5"><Check size={12} /> {f(T.sentTo, { name: to })}</p>
      </div>
    );
  }
  if (status === 'discarded') {
    return <p className="ml-12 text-xs text-slate-300 italic">{f(T.notSent, { name: to })}</p>;
  }
  return (
    <div className="ml-12 max-w-[85%] rounded-3xl border border-belluh-200 bg-white shadow-sm p-5">
      <p className="text-xs font-bold text-slate-400 mb-2">{f(T.noteTo, { name: to })}</p>
      <textarea
        ref={boxRef}
        value={text}
        onChange={e => setText(e.target.value)}
        rows={2}
        className="w-full resize-none overflow-hidden bg-belluh-50/40 rounded-2xl p-4 font-serif text-[16px] leading-relaxed text-slate-800 focus:outline-none focus:ring-2 focus:ring-belluh-100"
      />
      <div className="mt-3 flex items-center gap-2">
        <button
          disabled={busy || !text.trim()}
          onClick={async () => { setBusy(true); await onSend(msg.id, text); setBusy(false); }}
          className="px-5 py-2.5 rounded-full bg-[#9bbecb] text-white text-sm font-bold hover:bg-[#8aaab7] disabled:opacity-50 flex items-center gap-2"
        >
          <Heart size={14} className="fill-white" /> {f(T.sendTo, { name: to })}
        </button>
        <button
          disabled={busy}
          onClick={async () => { setBusy(true); await onDiscard(msg.id); setBusy(false); }}
          className="px-4 py-2.5 rounded-full text-sm font-bold text-slate-400 hover:text-slate-700"
        >
          {T.dontSend}
        </button>
      </div>
    </div>
  );
};

const AICoach: React.FC<AICoachProps> = ({ insights, entryTexts, onTriggerPremium, userName, initialMessage, onInitialMessageSent, onCompose, initialSpace, inSheet, onClose, startMediating }) => {
  const { d, f, lang } = useI18n(); const ch = d.app.chat;
  const T = useUi(bellaUi);
  const F = useUi(fromPhotosUi);
  const P = useUi(passportUi).progress;
  // Belluh Memory on this device, when it's on: Bella can look in the photos mid-chat, and "From your photos" shows
  // the gaps between dates and screenshots as plans. Photos and the index never leave the device.
  const [memEngine, setMemEngine] = useState<MemoryEngine | null>(null);
  useEffect(() => { if (memoryEnabled()) loadEngine().then(setMemEngine).catch(() => {}); }, []);
  const fromPhotos = useFromPhotos(memEngine);
  const [photosOpen, setPhotosOpen] = useState(false);
  const [cites, setCites] = useState<Record<string, string[]>>(() => loadCites());
  const [lookup, setLookup] = useState<string | null>(null);
  // 'agent' = server-side Belluh with memory; 'legacy' = the original in-browser chat, used if the agent isn't deployed
  const [mode, setMode] = useState<'loading' | 'agent' | 'legacy'>('loading');
  const [partnerName, setPartnerName] = useState<string | null>(null);
  // "Just you" (your own conversation with Belluh) or "Us" (you, your partner and Belluh together)
  const [space, setSpace] = useState<'me' | 'us'>(() => { if (initialSpace) return initialSpace; try { return localStorage.getItem('belluh_space') === 'us' ? 'us' : 'me'; } catch { return 'me'; } });
  const pickSpace = (s: 'me' | 'us') => { setSpace(s); try { localStorage.setItem('belluh_space', s); } catch { /* ignore */ } };
  const [agentMessages, setAgentMessages] = useState<AgentMessage[]>([]);
  const [memories, setMemories] = useState<{ id: string; fact: string }[] | null>(null);
  const [week, setWeek] = useState<WeekView | null>(null);
  // Ideas, goals and apps, over the chat
  const [plate, setPlate] = useState<PlateView | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 3200); return () => clearTimeout(t); }, [toast]);

  const [reflection, setReflection] = useState<string>('');
  const [archetype, setArchetype] = useState<RelationshipArchetype | null>(null);
  const [chatInput, setChatInput] = useState('');
  const [isConflictMode, setIsConflictMode] = useState(!!startMediating);
  useEffect(() => { if (startMediating) setIsConflictMode(true); }, [startMediating]);
  const [detectedPersona, setDetectedPersona] = useState<UserPersona>(UserPersona.Woolf);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isTyping, setIsTyping] = useState(false);
  // A photo to send with the next message (Belluh looks at it), and links for photos already in the thread
  const [photo, setPhoto] = useState<{ file: File; preview: string } | null>(null);
  const photoInput = useRef<HTMLInputElement>(null);
  const [photoLinks, setPhotoLinks] = useState<Map<string, string>>(new Map());
  const [revealIds, setRevealIds] = useState<Set<string>>(new Set());
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => { belluh.prefetch(); }, []);

  // Prefer the agent; fall back to the original chat if it isn't available. Runs once per visit to the tab.
  const entryTextsRef = useRef(entryTexts);
  entryTextsRef.current = entryTexts;
  const initialRef = useRef({ message: initialMessage, done: onInitialMessageSent });
  const uiRef = useRef(T);
  uiRef.current = T;
  useEffect(() => {
    const entryTexts = entryTextsRef.current;
    let cancelled = false;
    (async () => {
      const h = await belluhAgent.history();
      if (cancelled) return;
      if (h) {
        setAgentMessages(h.messages);
        setPartnerName(h.partner_name);
        setWeek(h.week ?? null);
        setMode('agent');
        belluhAgent.markNotesRead();
        belluhAgent.markBelluhSeen();
        const first = initialRef.current;
        if (first.message) {
          first.done?.();
          setIsTyping(true);
          sendAgentRef.current?.(first.message).finally(() => setIsTyping(false));
        }
        return;
      }
      setMode('legacy');
      const dummyEntries: any[] = entryTexts.map(text => ({ content: text, timestamp: new Date(), authorName: 'User' }));
      const persona = await detectPersonaFromEntries(dummyEntries);
      if (cancelled) return;
      setDetectedPersona(persona);
      setReflection(await generateDailyReflection(entryTexts, persona));
      setArchetype(await getRelationshipArchetype(entryTexts));
      const L = uiRef.current;
      let initialMsg = L.hello;
      switch (persona) {
        case UserPersona.Kafka: initialMsg = L.introKafka; break;
        case UserPersona.Hemingway: initialMsg = L.introHemingway; break;
        case UserPersona.Nietzsche: initialMsg = L.introNietzsche; break;
        case UserPersona.Fitzgerald: initialMsg = L.introFitzgerald; break;
        case UserPersona.Camus: initialMsg = L.introCamus; break;
      }
      setMessages([{ id: '1', role: 'model', text: initialMsg, timestamp: new Date() }]);
      const first = initialRef.current;
      if (first.message) { first.done?.(); sendLegacyRef.current?.(first.message); }
    })();
    return () => { cancelled = true; belluhAgent.markBelluhSeen(); };
  }, []);

  // Cards that finish loading after a reply (a photo, a plan, an order to approve) grow the thread: stay at the bottom
  // with them, unless they've scrolled up to read something
  const scrollRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = scrollRef.current, content = contentRef.current;
    if (!box || !content || typeof ResizeObserver === 'undefined') return;
    let lastHeight = content.offsetHeight;
    const ro = new ResizeObserver(() => {
      const h = content.offsetHeight, grew = h > lastHeight;
      const nearBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 480 + (h - lastHeight);
      lastHeight = h;
      if (grew && nearBottom) messagesEndRef.current?.scrollIntoView({ block: 'end' });
    });
    ro.observe(content);
    return () => ro.disconnect();
  }, [mode]);
  const didInitialScroll = useRef(false);
  useEffect(() => {
      const behavior: ScrollBehavior = didInitialScroll.current ? 'smooth' : 'auto';
      const go = () => messagesEndRef.current?.scrollIntoView({ behavior, block: 'end' });
      go();
      // Fonts and auto-sized note boxes can change heights after the first scroll
      (document as any).fonts?.ready?.then(() => setTimeout(go, 50));
      if (agentMessages.length || messages.length) didInitialScroll.current = true;
  }, [messages, agentMessages, isTyping]);

  const calculateSentimentScore = (text: string) => {
    const angryWords = ['hate', 'stupid', 'always', 'never', 'disgusting', 'worst', 'annoying'];
    const count = angryWords.filter(w => text.toLowerCase().includes(w)).length;
    return Math.max(-1, -0.2 * count);
  };

  const sendAgent = async (text: string, attached: { file: File; preview: string } | null = null, extras: { screenshot?: ReturnType<typeof shotForBella>; gaps?: string | null } = {}) => {
    const mediate = isConflictMode;
    // Asked to become something Belluh already knows? It changes right away, before the reply.
    if (!mediate) belluh.fromMessage(text).catch(() => {});
    const temp: AgentMessage = { id: `tmp-${Date.now()}`, role: 'user', body: text, meta: attached ? { photo_preview: attached.preview } : {}, created_at: new Date().toISOString() };
    setAgentMessages(prev => [...prev, temp]);
    trackEvent(mediate ? 'conflict_mode_used' : 'chat_message_sent', { agent: true, photo: !!attached });
    let ref: string | null = null;
    if (attached) {
      const ext = (attached.file.name.split('.').pop() || 'jpg').toLowerCase();
      ref = await uploadPrivate('photos', attached.file, ext, attached.file.type || 'image/jpeg');
      if (ref) setPhotoLinks(prev => new Map(prev).set(ref!, attached.preview));
    }
    // Asking for a date: what happened since the last one (read on this phone) makes the idea theirs. Text only, and
    // only with AI answers from photos allowed.
    const gaps = mediate ? null : extras.gaps ?? (fromPhotos?.gaps && aiAllowed() && looksLikeDateAsk(text) ? fromPhotos.gaps.summary : null);
    // Bella may look in the photos on this phone mid-answer: each lookup runs here and only its text goes back
    const run = await chatWithDevice({
      text, engine: mediate ? null : memEngine, allowed: aiAllowed, lang,
      send: device => belluhAgent.chat(text, mediate ? 'mediate' : 'chat', ref, null, { screenshot: mediate ? null : extras.screenshot ?? null, gaps, device }),
      onLookup: c => setLookup(progressLine(c, P)),
    });
    setLookup(null);
    if (Object.keys(run.cites).length) setCites(saveCites(run.cites));
    const got = run.messages as AgentMessage[];
    if (got.length) setRevealIds(prev => { const n = new Set(prev); got.forEach(m => { if (m.role === 'belluh') n.add(m.id); }); return n; });
    got.forEach(m => { if (m.role === 'belluh' && m.meta?.shape) belluh.applyAgentShape(m.meta.shape); });
    const replied = got.some(m => m.role !== 'user');
    const err: AgentMessage = { id: `err-${Date.now()}`, role: 'belluh', body: uiRef.current.errorReach, meta: {}, created_at: new Date().toISOString() };
    setAgentMessages(prev => {
      const rest = prev.filter(m => m.id !== temp.id);
      if (got.length) return [...rest, ...got, ...(replied ? [] : [err])];
      return [...rest, temp, err];
    });
    setIsConflictMode(false);
  };

  const sendAgentRef = useRef(sendAgent);
  sendAgentRef.current = sendAgent;

  const sendLegacy = async (originalInput: string) => {
    const userMsg: ChatMessage = { id: Date.now().toString(), role: 'user', text: originalInput, timestamp: new Date() };
    setMessages(prev => [...prev, userMsg]);
    if (isConflictMode) {
        trackEvent('conflict_mode_used', { input_length: originalInput.length });
        try {
            const mediationAdvice = await softenConflictMessage(originalInput);
            const { data: { user } } = await supabase.auth.getUser();
            if (user) {
                supabase.from('conflict_logs').insert({
                    user_id: user.id, original_input: originalInput, ai_suggestion: mediationAdvice,
                    sentiment_score: calculateSentimentScore(originalInput)
                }).then(({ error }) => { if (error) console.error("Failed to log conflict data:", error); });
            }
            setMessages(prev => [...prev, { id: (Date.now() + 1).toString(), role: 'model', text: mediationAdvice, timestamp: new Date() }]);
        } catch (e) { console.error(e); } finally { setIsConflictMode(false); }
        return;
    }
    trackEvent('chat_message_sent', { persona: detectedPersona });
    const historyForAI = messages.map(m => ({ role: m.role, text: m.text }));
    const aiResponseText = await chatWithBelluh(originalInput, historyForAI, detectedPersona);
    setMessages(prev => [...prev, { id: (Date.now() + 1).toString(), role: 'model', text: aiResponseText, timestamp: new Date() }]);
  };

  const sendLegacyRef = useRef(sendLegacy);
  sendLegacyRef.current = sendLegacy;

  const handleSendMessage = async () => {
    if ((!chatInput.trim() && !photo) || isTyping) return;
    const text = chatInput;
    const attached = photo;
    setChatInput(''); setPhoto(null);
    setIsTyping(true);
    try {
      if (mode === 'agent') await sendAgent(text, attached); else await sendLegacy(text);
    } finally { setIsTyping(false); }
  };

  // Photos already in the thread get short-lived links
  useEffect(() => {
    const refs = agentMessages.map(m => m.meta?.photo).filter((r: unknown): r is string => typeof r === 'string' && !photoLinks.has(r));
    if (!refs.length) return;
    resolveMedia(refs).then(found => { if (found.size) setPhotoLinks(prev => new Map([...prev, ...found])); });
  }, [agentMessages]);

  const handleSendNote = async (id: string, text: string) => {
    const ok = await belluhAgent.sendNote(id, text);
    if (ok) setAgentMessages(prev => prev.map(m => m.id === id ? { ...m, body: text.trim(), meta: { ...m.meta, status: 'sent' } } : m));
  };
  const handleDiscardNote = async (id: string) => {
    const ok = await belluhAgent.discardNote(id);
    if (ok) setAgentMessages(prev => prev.map(m => m.id === id ? { ...m, meta: { ...m.meta, status: 'discarded' } } : m));
  };

  const onWeekChange = (w: WeekView, added: AgentMessage[]) => {
    setWeek(w);
    if (added.length) setAgentMessages(prev => [...prev, ...added]);
  };
  // The check-in buttons sit under the latest weekly message only
  const weeklyCardOn = week ? [...agentMessages].reverse().find(m => m.meta?.action_id === week.id && (m.meta?.kind === 'weekly' || m.meta?.kind === 'checkin'))?.id : undefined;

  const openMemories = async () => setMemories(await belluhAgent.memories());

  // Ways in, from what Belluh knows, until the person has started talking to it
  const starters: string[] = mode !== 'agent' || agentMessages.some(m => m.role === 'user') ? [] : [
    ...(partnerName ? [f(ch.starterMind, { partner: partnerName }), f(ch.starterSay, { partner: partnerName })] : [ch.starterPatterns]),
    ...(week && !week.mine ? [T.makeTime] : []),
    partnerName ? ch.starterPlan : ch.starterWrite,
  ];
  const sendNow = async (text: string, extras: Parameters<typeof sendAgent>[2] = {}) => {
    if (isTyping) return;
    setIsTyping(true);
    try { await sendAgent(text, null, extras); } finally { setIsTyping(false); }
  };
  // From your photos: a screenshot becomes a plan (its words only, after their yes), or the next date from the gaps
  const planShot = (s: ShotPlan) => { const body = shotForBella(s); if (!body) return; setPhotosOpen(false); pickSpace('me'); trackEvent('screenshot_plan', { intent: s.intent }); sendNow(fillT(F.shots.ask, { name: s.subject }), { screenshot: body }); };
  const nextDate = (summary: string) => { setPhotosOpen(false); pickSpace('me'); trackEvent('gaps_next_date'); sendNow(F.gaps.ask, { gaps: summary }); };
  const hasFromPhotos = mode === 'agent' && !!fromPhotos && (!!fromPhotos.gaps || fromPhotos.shots.length > 0);

  const me = firstName(userName);
  const spaceSwitch = (
    <div role="tablist" aria-label={T.conversation} className="flex items-center bg-slate-100 rounded-full p-0.5 text-xs font-bold">
      <button role="tab" aria-selected={space === 'me'} onClick={() => pickSpace('me')} className={`px-3 py-1.5 rounded-full whitespace-nowrap transition-colors ${space === 'me' ? 'bg-white shadow-sm text-slate-900' : 'text-slate-500'}`}>{ch.justYou}</button>
      <button role="tab" aria-selected={space === 'us'} onClick={() => { pickSpace('us'); trackEvent('us_opened'); }} className={`px-3 py-1.5 rounded-full whitespace-nowrap transition-colors ${space === 'us' ? 'bg-white shadow-sm text-slate-900' : 'text-slate-500'}`}>{f(ch.you, { partner: partnerName ?? '' })}</button>
    </div>
  );

  const ideasBtn = (
    <button onClick={() => { setPlate('ideas'); trackEvent('plate_opened'); }} aria-label={d.app.plate.open} className="flex items-center gap-1.5 h-9 px-3 rounded-full text-[13px] font-semibold text-slate-500 hover:text-slate-900 hover:bg-slate-50">
      <Lightbulb size={14} /> <span className="hidden sm:inline">{d.app.plate.ideas}</span>
    </button>
  );
  const plateSheet = plate && (
    <BellaPlate view={plate} onView={setPlate} partnerName={partnerName} onClose={() => setPlate(null)}
      onAsk={t => { setPlate(null); pickSpace('me'); sendNow(t); }}
      onPrefill={t => { setPlate(null); pickSpace('me'); setChatInput(t); setTimeout(() => (document.querySelector('textarea') as HTMLTextAreaElement | null)?.focus(), 50); }}
      onShowToast={m => setToast(m)} />
  );
  const toastEl = toast && <div role="status" className="fixed left-1/2 -translate-x-1/2 bottom-28 z-[95] px-4 py-2.5 rounded-full bg-slate-900 text-white text-sm font-semibold shadow-lg">{toast}</div>;

  const closeBtn = inSheet && onClose ? (
    <button aria-label={T.close} onClick={onClose} className="ml-auto w-9 h-9 rounded-full bg-slate-50 border border-slate-100 flex items-center justify-center text-slate-500 hover:text-slate-900"><X size={16} /></button>
  ) : null;

  const greeting = partnerName
    ? f(me ? T.greetPartnerNamed : T.greetPartner, { me, partner: partnerName })
    : f(me ? T.greetNamed : T.greet, { me });

  if (mode === 'agent' && partnerName && space === 'us') {
    return <UsThread partnerName={partnerName} myName={userName} header={
      <div className="sticky top-0 z-10 bg-white/80 backdrop-blur-xl">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center gap-2">
          {!inSheet && <><button onClick={() => setPlate('activity')} aria-label={d.app.act.activity} className="lg:hidden text-sm font-bold font-serif text-[#9bbecb] hover:text-[#3f7486]">Bella</button><span className="lg:hidden text-belluh-200">/</span></>}{spaceSwitch}
          <div className="ml-auto flex items-center gap-2">{ideasBtn}{closeBtn}</div>
          {plateSheet}{toastEl}
        </div>
      </div>
    } inSheet={inSheet} />;
  }

  return (
    <div className={`flex flex-col ${inSheet ? 'h-full' : 'h-screen'} bg-white text-slate-900 font-sans selection:bg-belluh-100`}>

       {/* Minimal Header */}
       <div className="sticky top-0 z-10 bg-white/80 backdrop-blur-xl border-b border-transparent">
         <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2 p-1.5 rounded-lg">
                {!inSheet && <><button onClick={() => setPlate('activity')} aria-label={d.app.act.activity} className="lg:hidden text-sm font-bold font-serif text-[#9bbecb] hover:text-[#3f7486]">Bella</button>
                <span className="lg:hidden text-belluh-200">/</span></>}
                {mode === 'agent' && partnerName ? spaceSwitch : (
                <span className="text-sm font-medium text-slate-500">
                  {mode === 'agent' ? ch.justYou : f(T.personaMode, { persona: detectedPersona })}
                </span>)}
            </div>
            <div className="flex items-center gap-2">
              {isConflictMode && (
                  <div className="px-3 py-1 bg-[#fdf0f8] text-[#b0457f] rounded-full text-xs font-semibold">{T.mediatingBadge}</div>
              )}
              {mode === 'agent' && ideasBtn}
              {mode === 'agent' && (
                <button onClick={openMemories} aria-label={ch.memory} className="flex items-center gap-1.5 h-9 px-3 rounded-full text-[13px] font-semibold text-slate-500 hover:text-slate-900 hover:bg-slate-50">
                  <Brain size={14} /> <span className="hidden sm:inline">{ch.memory}</span>
                </button>
              )}
              {closeBtn}
            </div>
         </div>
       </div>

       {/* Chat Area */}
       <div ref={scrollRef} className="flex-1 overflow-y-auto">
           <div ref={contentRef} className="max-w-3xl mx-auto px-4 pt-10 pb-4 space-y-8">

               {mode === 'loading' && (
                 <div className="flex gap-4 md:gap-6 animate-fade-in"><BelluhAvatar /><div className="h-4 w-40 mt-3 rounded-full bg-slate-100 animate-pulse" /></div>
               )}

               {/* Agent thread */}
               {mode === 'agent' && agentMessages.length === 0 && (
                 <div className="flex gap-4 md:gap-6 animate-slide-up"><BelluhAvatar /><p className="font-serif text-lg leading-relaxed text-slate-900">{greeting}</p></div>
               )}

               {mode === 'agent' && agentMessages.map(msg => {
                 if (msg.role === 'plan' && msg.meta?.plan_id) return (
                   <div key={msg.id} className="animate-slide-up flex gap-4 md:gap-6">
                     <BelluhAvatar />
                     <div className="flex-1 min-w-0 max-w-[85%] md:max-w-[80%]"><PlanCard planId={msg.meta.plan_id} partnerName={partnerName} /></div>
                   </div>
                 );
                 if (msg.role === 'note_draft') return <NoteDraft key={msg.id} msg={msg} onSend={handleSendNote} onDiscard={handleDiscardNote} />;
                 if (msg.role === 'partner_note') return (
                   <div key={msg.id} className="animate-slide-up flex gap-4 md:gap-6">
                     <div className="w-8 shrink-0 mt-1.5 flex justify-center" aria-hidden="true"><Heart size={18} className="fill-[#f0addd] text-[#f0addd]" /></div>
                     <div className="max-w-[85%] rounded-3xl bg-[#f7d8ee] p-5">
                       <p className="text-xs font-bold text-[#831843] mb-2">{msg.meta?.from_name ? f(T.fromPartner, { name: msg.meta.from_name }) : T.fromYourPartner}</p>
                       <p className="font-serif text-[17px] leading-relaxed text-[#5e1c43] whitespace-pre-wrap">{msg.body}</p>
                     </div>
                   </div>
                 );
                 if (msg.role === 'user') return (
                   <div key={msg.id} className="group animate-slide-up flex justify-end">
                     <div className={`max-w-[85%] md:max-w-[80%] rounded-[1.75rem] rounded-br-lg px-5 py-4 md:px-6 md:py-5 text-[16px] leading-relaxed belluh-pop ${msg.meta?.mode === 'mediate' ? 'bg-[#fdf0f8] text-slate-800' : 'bg-slate-100 text-slate-800'}`}>
                       {(msg.meta?.photo_preview || (msg.meta?.photo && photoLinks.get(msg.meta.photo))) && (
                         <img src={msg.meta.photo_preview || photoLinks.get(msg.meta.photo)} alt={T.yourPhoto} className="mb-2 max-h-64 w-auto rounded-2xl object-cover" />
                       )}
                       {!(msg.meta?.photo || msg.meta?.photo_preview) || msg.body !== '(sent a photo)' ? <p className="font-medium whitespace-pre-wrap">{msg.body}</p> : null}
                       {(msg.meta as any)?.channel && <p className="mt-1.5 text-[12px] font-semibold text-slate-400">{(msg.meta as any).channel === 'sms' ? T.viaText : (msg.meta as any).channel === 'telegram' ? T.viaTelegram : T.viaWhatsApp}</p>}
                     </div>
                   </div>
                 );
                 return (
                   <div key={msg.id} className="group animate-slide-up flex gap-4 md:gap-6">
                     <BelluhAvatar />
                     <div className="max-w-[85%] md:max-w-[80%]">
                       {msg.meta?.entry_id && <p className="text-[13px] font-semibold text-[#7fa7b6] mb-1.5">{T.aboutEntry}</p>}
                       {msg.meta?.kind === 'weekly' && <p className="text-[13px] font-semibold text-[#7fa7b6] mb-1.5">{T.yourWeek}</p>}
                       {msg.meta?.kind === 'offer' && <p className="text-[13px] font-semibold text-[#7fa7b6] mb-1.5">{T.noticed}</p>}
                       {msg.meta?.kind === 'remind' && <p className="text-[13px] font-semibold text-[#7fa7b6] mb-1.5">{T.reminder}</p>}
                       <p className="font-serif text-lg leading-relaxed text-slate-900 whitespace-pre-wrap">{revealIds.has(msg.id) ? <Reveal text={msg.body} onTick={() => messagesEndRef.current?.scrollIntoView({ block: 'end' })} /> : msg.body}</p>
                       {cites[msg.id] && <CitedPhotos ids={cites[msg.id]} engine={memEngine} />}
                       {Array.isArray(msg.meta?.saved) && msg.meta.saved.length > 0 && (
                         <button onClick={openMemories} className="mt-2 flex items-center gap-1.5 text-xs font-bold text-slate-400 hover:text-slate-700 text-left">
                           <Brain size={12} /> {f(T.savedToMemory, { items: msg.meta.saved.join(', ') })}
                         </button>
                       )}
                       <BelluhActions msg={msg} partnerName={partnerName} onCompose={onCompose} onAsk={t => setChatInput(t)} onBusy={setIsTyping} onAdded={(added, updated) => {
                         if (added.length) setRevealIds(prev => { const n = new Set(prev); added.forEach(m => { if (m.role === 'belluh') n.add(m.id); }); return n; });
                         setAgentMessages(prev => [...prev.map(m => (m.id === updated.id ? updated : m)), ...added]);
                       }} />
                       {week && msg.id === weeklyCardOn && <div className="mt-4"><WeeklyCard week={week} onChange={onWeekChange} compact /></div>}
                     </div>
                   </div>
                 );
               })}

               {/* Original chat, used only if the agent isn't available */}
               {mode === 'legacy' && reflection && messages.length === 1 && (
                   <div className="mb-12 animate-fade-in bg-belluh-50/50 p-6 rounded-3xl border border-belluh-100">
                        <div className="flex items-center gap-2 mb-3 text-belluh-400">
                            <Activity size={14} />
                            <span className="text-[13px] font-semibold">{T.currentContext}</span>
                        </div>
                        <h2 className="text-xl md:text-2xl font-serif text-belluh-900 leading-relaxed italic opacity-90">
                            "{reflection.replace(/[*#]/g, '').trim()}"
                        </h2>
                   </div>
               )}

               {mode === 'legacy' && messages.map((msg) => (
                   <div key={msg.id} className={`group animate-slide-up ${msg.role === 'user' ? 'flex justify-end' : ''}`}>
                       <div className={`max-w-[85%] md:max-w-[80%] rounded-3xl p-5 md:p-6 text-[16px] leading-relaxed ${msg.role === 'user' ? 'bg-slate-100 text-slate-800' : 'bg-transparent text-slate-900 pl-0'}`}>
                           {msg.role === 'model' ? (
                               <div className="flex gap-4 md:gap-6">
                                   <BelluhAvatar />
                                   <div className="prose prose-slate prose-p:font-serif prose-p:text-lg prose-p:leading-relaxed max-w-none whitespace-pre-wrap">
                                       <p>{msg.text.replace(/[*#]/g, '')}</p>
                                   </div>
                               </div>
                           ) : (
                               <p className="font-medium">{msg.text}</p>
                           )}
                       </div>
                   </div>
               ))}

                {isTyping && (
                    <div className="flex gap-4 md:gap-6 animate-fade-in pl-0">
                        <BelluhAvatar thinking />
                        <div className="flex items-center mt-2">
                            <span className="text-sm text-slate-400 italic font-serif">{lookup ?? (agentMessages[agentMessages.length - 1]?.meta?.photo_preview ? ch.lookingPhoto : isConflictMode ? ch.findingWords : ch.thinking)}</span>
                        </div>
                    </div>
                )}
                {/* Spacer the height of the input and tab bar, so the newest message is never hidden behind them */}
                <div ref={messagesEndRef} aria-hidden="true" className="h-72" />
           </div>
       </div>

       {/* Input Area */}
       <div className={`fixed bottom-0 left-0 right-0 p-4 ${inSheet ? 'pb-6' : 'pb-28 md:pb-32 lg:pb-8 lg:left-[var(--sidebar-w,16rem)]'} bg-belluh-25 pt-3 z-40`}>
            {/* A short fade above a solid bar: the conversation never shows through behind the chips */}
            <div aria-hidden="true" className="pointer-events-none absolute -top-10 inset-x-0 h-10 bg-gradient-to-t from-belluh-25 to-transparent" />
            <div className="max-w-2xl mx-auto relative flex flex-col">
                <div className="flex items-center gap-2 mb-3 -mx-4 px-4 overflow-x-auto no-scrollbar">
                    {hasFromPhotos && (
                        <button onClick={() => { setPhotosOpen(true); trackEvent('from_photos_opened'); }} disabled={isTyping}
                            className="shrink-0 h-9 px-4 rounded-full bg-white border border-[#9bbecb] text-[13px] font-semibold text-[#3f7486] whitespace-nowrap inline-flex items-center gap-2 hover:bg-[#f4f8fa] disabled:opacity-50 transition-colors">
                            <Emoji e="📸" size={16} />{F.open}
                        </button>
                    )}
                    {starters.map(t => (
                        <button key={t} onClick={() => sendNow(t)} disabled={isTyping}
                            className="shrink-0 h-9 px-4 rounded-full bg-white border border-slate-200 text-[13px] font-semibold text-slate-700 whitespace-nowrap hover:border-[#9bbecb] hover:text-[#3f7486] disabled:opacity-50 transition-colors">
                            {t}
                        </button>
                    ))}
                    <button
                        onClick={() => setIsConflictMode(!isConflictMode)}
                        aria-pressed={isConflictMode} className={`shrink-0 h-9 px-4 rounded-full transition-colors duration-300 inline-flex items-center gap-2 border text-[13px] font-semibold whitespace-nowrap ${isConflictMode ? 'bg-[#fdf0f8] text-[#b0457f] border-[#f0addd]' : 'bg-white text-slate-500 border-slate-200 hover:text-slate-800 hover:border-slate-300'}`}
                    >
                        <Wand2 size={14} />
                        <span>{isConflictMode ? ch.mediating : ch.mediate}</span>
                    </button>
                </div>

                {photo && (
                    <div className="mb-2 ml-2 relative inline-block">
                        <img src={photo.preview} alt={T.photoToSend} className="h-20 w-20 object-cover rounded-2xl border border-slate-100 shadow-sm" />
                        <button aria-label={T.removePhoto} onClick={() => setPhoto(null)} className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-slate-900 text-white flex items-center justify-center"><X size={12} /></button>
                    </div>
                )}
                <input ref={photoInput} type="file" accept="image/*" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) setPhoto({ file: f, preview: URL.createObjectURL(f) }); e.target.value = ''; }} />
                <div className={`w-full relative rounded-[2rem] transition-all duration-300 border flex items-center p-2 pr-2.5 min-h-[60px] bg-white shadow-[0_14px_40px_-18px_rgba(15,23,42,0.25)] ${isConflictMode ? 'border-[#f0addd]' : 'border-slate-200 focus-within:border-[#9bbecb]'}`}>
                    <textarea
                        value={chatInput}
                        onChange={(e) => { setChatInput(e.target.value); belluh.key(); }}
                        onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSendMessage(); } }}
                        placeholder={isConflictMode ? ch.conflictPlaceholder : ch.placeholder}
                        className="w-full bg-transparent border-none px-6 py-3 max-h-32 resize-none focus:outline-none text-slate-800 placeholder:text-slate-400 text-[16px] leading-relaxed self-center"
                        rows={1}
                        style={{ overflow: 'hidden' }}
                    />
                    {mode === 'agent' && (
                        <button aria-label={T.addPhoto} title={T.showPhoto} onClick={() => photoInput.current?.click()} disabled={isTyping}
                            className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 text-slate-400 hover:text-belluh-600 hover:bg-belluh-50 transition-colors">
                            <ImagePlus size={19} />
                        </button>
                    )}
                    <button
                        aria-label={T.send}
                        onClick={handleSendMessage}
                        disabled={(!chatInput.trim() && !photo) || isTyping}
                        className={`w-10 h-10 rounded-full flex items-center justify-center transition-all duration-200 shrink-0 ml-2 ${chatInput.trim() || photo ? 'bg-[#5e9db3] text-white hover:bg-[#4f8ea4] belluh-bounce-in' : 'bg-slate-100 text-slate-300'}`}
                    >
                        <ArrowUp size={20} strokeWidth={2.5} />
                    </button>
                </div>

                <p className="text-center text-[11px] text-slate-400 mt-3 w-full">
                    {mode === 'agent' && partnerName ? f(ch.disclaimerPartner, { partner: partnerName }) : ch.disclaimer}
                </p>
            </div>
       </div>

       {/* What Belluh remembers */}
       {plateSheet}{toastEl}
       {photosOpen && fromPhotos && (
         <Sheet title={F.title} onClose={() => setPhotosOpen(false)} closeLabel={F.close}>
           <FromPhotosPanel framed={false} gaps={fromPhotos.gaps} shots={fromPhotos.shots} engine={memEngine} busy={isTyping} onNextDate={nextDate} onPlanShot={planShot} />
         </Sheet>
       )}
       {memories && (
         <div className="fixed inset-0 z-[90] bg-slate-900/40 backdrop-blur-sm flex items-end sm:items-center justify-center p-4 animate-fade-in" onClick={() => setMemories(null)}>
           <div className="bg-white rounded-[2rem] w-full max-w-md max-h-[75vh] overflow-y-auto p-6 shadow-2xl animate-scale-in" onClick={e => e.stopPropagation()}>
             <div className="flex items-center justify-between mb-1">
               <h3 className="font-serif text-xl text-slate-900">{T.memoryTitle}</h3>
               <button onClick={() => setMemories(null)} aria-label={T.close} className="w-9 h-9 rounded-full bg-slate-50 flex items-center justify-center text-slate-500"><X size={18} /></button>
             </div>
             <p className="text-sm text-slate-500 mb-5">{T.memoryNote}</p>
             {memories.length === 0 && <p className="text-sm text-slate-400 italic">{T.memoryEmpty}</p>}
             <ul className="space-y-1">
               {memories.map(m => (
                 <li key={m.id} className="flex items-start justify-between gap-3 py-3">
                   <p className="font-serif text-[15px] text-slate-800 leading-relaxed">{m.fact}</p>
                   <button
                     aria-label={T.forget}
                     onClick={async () => { if (await belluhAgent.forget(m.id)) setMemories(prev => prev?.filter(x => x.id !== m.id) ?? null); }}
                     className="shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-slate-300 hover:text-rose-500 hover:bg-rose-50"
                   >
                     <Trash2 size={14} />
                   </button>
                 </li>
               ))}
             </ul>
           </div>
         </div>
       )}
    </div>
  );
};

export default AICoach;
