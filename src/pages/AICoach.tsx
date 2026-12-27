
import { useI18n, useUi } from '../i18n';
import bellaUi from '../i18n/ui/bella';
import React, { useState, useEffect, useRef, useSyncExternalStore } from 'react';
import BelluhOrb from '../components/BelluhOrb';
import { belluh } from '../lib/belluhPresence';
import { Insight, ChatMessage, RelationshipArchetype, UserPersona } from '../types';
import { chatWithBelluh, generateDailyReflection, getRelationshipArchetype, softenConflictMessage, detectPersonaFromEntries } from '../services/geminiService';
import { belluhAgent, AgentMessage, WeekView } from '../services/belluhAgent';
import WeeklyCard from '../components/WeeklyCard';
import PlanCard from '../components/PlanCard';
import UsThread from '../components/UsThread';
import BelluhActions from '../components/BelluhActions';
import { ArrowUp, Check, X, Brain, Trash2, ImagePlus, Lightbulb } from 'lucide-react';
import BellaPlate, { type PlateView } from '../components/BellaPlate';
import { uploadPrivate, resolveMedia } from '../services/media';
import { signedIn, supabase } from '../lib/supabaseClient';
import { trackEvent } from '../services/analytics';
import fromPhotosUi from '../i18n/ui/fromPhotos';
import passportUi from '../i18n/ui/passport';
import type { MemoryEngine } from '../lib/memory/types';
import { memoryEnabled } from '../lib/memory/index';
import { loadEngine } from '../lib/memory/engineRef';
import { aiAllowed } from '../lib/memory/consent';
import { progressLine } from '../lib/memory/agent';
import { chatWithDevice, loadCites, saveCites } from '../lib/memory/devicechat';
import Steps from '../components/works/Steps';
import Under from '../components/works/Under';
import { onWorking, startJob, working } from '../lib/working';
import { useTurn } from '../lib/useTurn';
import { useFromPhotos } from '../lib/memory/fromPhotos';
import { looksLikeDateAsk } from '../lib/memory/gaps';
import { shotForBella, type ShotPlan } from '../lib/memory/screenshots';
import { FromPhotosPanel, CitedPhotos } from '../components/memory/FromPhotos';
import { Sheet, fillT } from '../components/memory/bits';
import { Emoji, Big } from '../lib/emoji3d';
import { TONES, ground as groundOf } from '../lib/deck';
import { dayWays, firstWays, nextFree, WAY_ART, type Way } from '../lib/ways';
import worksUi from '../i18n/ui/works';
import { useAutosize } from '../lib/useAutosize';
import Page from '../components/deck/Sheet';

interface AICoachProps {
  insights: Insight[];
  entryTexts: string[];
  /** When the first thing in their journal was, in milliseconds: how far back there's something to ask her about */
  storyFrom?: number | null;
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

const MEMO = [TONES.sky.soft, TONES.rose.soft, TONES.butter.soft, TONES.mint.soft, TONES.lilac.soft];
const BelluhAvatar: React.FC<{ thinking?: boolean }> = ({ thinking }) => (
  <div className="w-9 shrink-0 pb-1 flex justify-center"><BelluhOrb size={32} thinking={thinking} /></div>
);
/** The room has one solid color; whoever answers speaks on white, and you in ink */
const ROW = 'animate-slide-up flex items-end gap-2.5', SAID = 'rounded-[1.7rem] rounded-bl-[.6rem] bg-white px-5 py-4 text-[17px] leading-[1.5] text-slate-900', KIND = 'text-[14px] font-semibold text-slate-600 mb-1.5';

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
      <div className="ml-[2.9rem] max-w-[85%] rounded-[1.7rem] bg-white/60 p-5">
        <p className="text-[17px] leading-[1.5] text-slate-800 whitespace-pre-wrap">{msg.body}</p>
        <p className="mt-3 text-[14px] font-semibold text-slate-700 flex items-center gap-1.5"><Check size={16} /> {f(T.sentTo, { name: to })}</p>
      </div>
    );
  }
  if (status === 'discarded') {
    return <p className="ml-[2.9rem] text-[14px] text-slate-700">{f(T.notSent, { name: to })}</p>;
  }
  return (
    <div className="ml-[2.9rem] max-w-[85%] rounded-[1.7rem] bg-white p-5">
      <p className="text-[14px] font-semibold text-slate-600 mb-2.5">{f(T.noteTo, { name: to })}</p>
      <textarea
        ref={boxRef}
        value={text}
        onChange={e => setText(e.target.value)}
        rows={2}
        className="w-full resize-none overflow-hidden rounded-[1.3rem] p-4 text-[17px] leading-[1.5] text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
        style={{ background: TONES.rose.soft }}
      />
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <button
          disabled={busy || !text.trim()}
          onClick={async () => { setBusy(true); await onSend(msg.id, text); setBusy(false); }}
          className="h-12 px-5 rounded-full bg-slate-900 text-white text-[16px] font-semibold whitespace-nowrap hover:bg-black disabled:opacity-50"
        >
          {f(T.sendTo, { name: to })}
        </button>
        <button
          disabled={busy}
          onClick={async () => { setBusy(true); await onDiscard(msg.id); setBusy(false); }}
          className="h-12 px-3 text-[16px] font-semibold whitespace-nowrap text-slate-600 hover:text-slate-900"
        >
          {T.dontSend}
        </button>
      </div>
    </div>
  );
};

const AICoach: React.FC<AICoachProps> = ({ insights, entryTexts, storyFrom, userName, initialMessage, onInitialMessageSent, onCompose, initialSpace, inSheet, onClose, startMediating }) => {
  const { d, f, lang, date } = useI18n(), WK = useUi(worksUi); const ch = d.app.chat;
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
  // "What do you remember about us?", "what have you got going?": the page of hers that says it
  useTurn(['goals', 'activity', 'memory'], to => { if (to === 'memory') void belluhAgent.memories().then(setMemories); else setPlate(to as PlateView); });
  // Something to say to her, from elsewhere in the app while this is open
  useEffect(() => {
    const say = (e: Event) => { const t = (e as CustomEvent<string>).detail; if (!t) return; pickSpace('me'); void sendNowRef.current?.(t); };
    window.addEventListener('belluh:say', say); return () => window.removeEventListener('belluh:say', say);
  }, []);
  // Ideas, goals and apps, over the chat
  const [plate, setPlate] = useState<PlateView | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const sendNowRef = useRef<((t: string) => Promise<void>) | null>(null);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 3200); return () => clearTimeout(t); }, [toast]);

  const [reflection, setReflection] = useState<string>('');
  const [archetype, setArchetype] = useState<RelationshipArchetype | null>(null);
  const [chatInput, setChatInput] = useState('');
  const chatBox = useAutosize(chatInput);
  const [isConflictMode, setIsConflictMode] = useState(!!startMediating);
  useEffect(() => { if (startMediating) setIsConflictMode(true); }, [startMediating]);
  const [detectedPersona, setDetectedPersona] = useState<UserPersona>(UserPersona.Woolf);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isTyping, setIsTyping] = useState(false);
  // What she's doing, step by step. It lives outside this sheet, so opening it again finds her still at it.
  const job = useSyncExternalStore(onWorking, working, working), ownJob = useRef<number | null>(null), sawJob = useRef<number | null>(null);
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
  }, [messages, agentMessages, isTyping, job?.steps.length]);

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
    const at = startJob(); ownJob.current = at.id;
    const run = await chatWithDevice({
      text, engine: mediate ? null : memEngine, allowed: aiAllowed, lang,
      send: device => belluhAgent.chat(text, mediate ? 'mediate' : 'chat', ref, null, { screenshot: mediate ? null : extras.screenshot ?? null, gaps, device }, at.step),
      onLookup: c => setLookup(progressLine(c, P)),
    }).finally(at.done);
    setLookup(null);
    if (Object.keys(run.cites).length) setCites(saveCites(run.cites));
    const got = run.messages as AgentMessage[];
    if (got.length) setRevealIds(prev => { const n = new Set(prev); got.forEach(m => { if (m.role === 'belluh') n.add(m.id); }); return n; });
    got.forEach(m => { if (m.role === 'belluh' && m.meta?.shape) belluh.applyAgentShape(m.meta.shape); });
    // "Make it lilac": it's worn as she says so
    got.forEach(m => { if (m.role === 'belluh' && m.meta?.go?.color) window.dispatchEvent(new CustomEvent('belluh:wear', { detail: m.meta.go.color })); });
    // Something she did shows elsewhere too: a plan, a date, cards for the two of them
    if (got.some(m => m.role === 'plan' || m.meta?.settle || m.meta?.undo)) window.dispatchEvent(new CustomEvent('belluh:refresh'));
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

  // She was at something when this was opened, and now she's done: her answer is in the thread
  useEffect(() => {
    if (job) { sawJob.current = job.id; return; }
    const id = sawJob.current; sawJob.current = null;
    if (id === null || id === ownJob.current || mode !== 'agent') return;
    const known = new Set(agentMessages.map(m => m.id));
    void belluhAgent.history().then(h => { if (!h) return; setRevealIds(prev => new Set([...prev, ...h.messages.filter(m => m.role === 'belluh' && !known.has(m.id)).map(m => m.id)])); setAgentMessages(h.messages); belluhAgent.markBelluhSeen(); });
  }, [job?.id, mode]);

  const sendLegacy = async (originalInput: string) => {
    const userMsg: ChatMessage = { id: Date.now().toString(), role: 'user', text: originalInput, timestamp: new Date() };
    setMessages(prev => [...prev, userMsg]);
    if (isConflictMode) {
        trackEvent('conflict_mode_used', { input_length: originalInput.length });
        try {
            const mediationAdvice = await softenConflictMessage(originalInput);
            const user = await signedIn();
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

  const onMore = (added: AgentMessage[], updated: AgentMessage) => {
    if (added.length) setRevealIds(prev => { const n = new Set(prev); added.forEach(m => { if (m.role === 'belluh') n.add(m.id); }); return n; });
    setAgentMessages(prev => [...prev.map(m => (m.id === updated.id ? updated : m)), ...added]);
  };
  const openMemories = async () => setMemories(await belluhAgent.memories());

  // Ways in: what she can do, said the way somebody would say it (src/lib/ways.ts). On a first visit each is a card and they're the page; after that a few stand above the box, others tomorrow.
  const blank = mode === 'agent' && agentMessages.length === 0 && !isTyping, fresh = blank && !isConflictMode, two = !!partnerName;
  const say = (w: Way): string => (w === 'week' ? T.makeTime : w === 'mind' ? f(ch.starterMind, { partner: partnerName ?? '' }) : w === 'say' ? f(ch.starterSay, { partner: partnerName ?? '' }) : w === 'patterns' ? ch.starterPatterns : w === 'write' ? ch.starterWrite : f(WK.ways[w], { day: date(nextFree(new Date()), { weekday: 'long' }) }));
  const lately = (w: Way) => agentMessages.some(m => m.role === 'user' && m.body === say(w) && Date.now() - Date.parse(m.created_at) < 3 * 86_400_000);
  const starters: Way[] = mode !== 'agent' ? [] : dayWays({ two, age: storyFrom ? Math.floor((Date.now() - storyFrom) / 86_400_000) : 0, day: Math.floor(Date.now() / 86_400_000), week: !!week && !week.mine, used: lately });
  const TINT: Partial<Record<Way, string>> = { eat: TONES.butter.bg, day: TONES.mint.bg, say: TONES.rose.bg, patterns: TONES.rose.bg, write: TONES.lilac.bg };
  const ways: { e: string; bg: string; label: string; go: () => void }[] = !fresh ? [] : [
    ...firstWays(two).map(w => ({ e: WAY_ART[w], bg: TINT[w] ?? TONES.butter.bg, label: say(w), go: () => { trackEvent('bella_way', { way: w, first: true }); void sendNow(say(w)); } })),
    ...(partnerName ? [{ e: '🫶', bg: TONES.lilac.bg, label: ch.mediate, go: () => { setIsConflictMode(true); trackEvent('mediate_from_card'); setTimeout(() => (document.querySelector('textarea') as HTMLTextAreaElement | null)?.focus(), 50); } }] : []),
  ];
  const sendNow = async (text: string, extras: Parameters<typeof sendAgent>[2] = {}) => {
    if (isTyping) return;
    setIsTyping(true);
    try { await sendAgent(text, null, extras); } finally { setIsTyping(false); }
  };
  sendNowRef.current = sendNow;
  // From your photos: a screenshot becomes a plan (its words only, after their yes), or the next date from the gaps
  const planShot = (s: ShotPlan) => { const body = shotForBella(s); if (!body) return; setPhotosOpen(false); pickSpace('me'); trackEvent('screenshot_plan', { intent: s.intent }); sendNow(fillT(F.shots.ask, { name: s.subject }), { screenshot: body }); };
  const nextDate = (summary: string) => { setPhotosOpen(false); pickSpace('me'); trackEvent('gaps_next_date'); sendNow(F.gaps.ask, { gaps: summary }); };
  const hasFromPhotos = mode === 'agent' && !!fromPhotos && (!!fromPhotos.gaps || fromPhotos.shots.length > 0);

  const me = firstName(userName);
  const spaceSwitch = (
    <div role="tablist" aria-label={T.conversation} className="min-w-0 flex items-center bg-white/55 rounded-full p-1 text-[15px] font-semibold">
      <button role="tab" aria-selected={space === 'me'} onClick={() => pickSpace('me')} className={`h-10 px-3.5 sm:px-4 rounded-full whitespace-nowrap transition-colors ${space === 'me' ? 'bg-white text-slate-900' : 'text-slate-600 hover:text-slate-900'}`}>{ch.justYou}</button>
      <button role="tab" aria-selected={space === 'us'} onClick={() => { pickSpace('us'); trackEvent('us_opened'); }} className={`h-10 px-3.5 sm:px-4 min-w-0 truncate rounded-full transition-colors ${space === 'us' ? 'bg-white text-slate-900' : 'text-slate-600 hover:text-slate-900'}`}>{f(ch.you, { partner: partnerName ?? '' })}</button>
    </div>
  );

  const ideasBtn = (
    <button onClick={() => { setPlate('ideas'); trackEvent('plate_opened'); }} aria-label={d.app.plate.open} className="shrink-0 flex items-center justify-center gap-2 h-11 min-w-[2.75rem] px-1.5 sm:px-3 rounded-full text-[15px] font-semibold text-slate-900 hover:opacity-65">
      <Lightbulb size={24} /> <span className="hidden sm:inline">{d.app.plate.ideas}</span>
    </button>
  );
  const plateSheet = plate && (
    <BellaPlate view={plate} onView={setPlate} partnerName={partnerName} onClose={() => setPlate(null)}
      onAsk={t => { setPlate(null); pickSpace('me'); sendNow(t); }}
      onPrefill={t => { setPlate(null); pickSpace('me'); setChatInput(t); setTimeout(() => (document.querySelector('textarea') as HTMLTextAreaElement | null)?.focus(), 50); }}
      onShowToast={m => setToast(m)} />
  );
  const toastEl = toast && <div role="status" className="fixed left-1/2 -translate-x-1/2 bottom-28 z-[95] px-5 py-3 rounded-full bg-slate-900 text-white text-[15px] font-semibold shadow-lg">{toast}</div>;

  // Mediating is a different conversation, and the room says so
  // The color they wear, here too ("make it all lilac" has to show where it's said)
  const ground = groundOf(isConflictMode ? 'lilac' : 'sky');
  const closeBtn = inSheet && onClose ? (
    <button aria-label={T.close} onClick={onClose} className="ml-auto w-11 h-11 -mr-2 flex items-center justify-center text-slate-900 hover:opacity-60"><X size={22} /></button>
  ) : null;

  const greeting = partnerName
    ? f(me ? T.greetPartnerNamed : T.greetPartner, { me, partner: partnerName })
    : f(me ? T.greetNamed : T.greet, { me });

  if (mode === 'agent' && partnerName && space === 'us') {
    return <UsThread partnerName={partnerName} myName={userName} header={
      <div className="sticky top-0 z-10" style={{ background: groundOf('rose') }}>
        <div className="max-w-3xl mx-auto px-4 md:px-6 py-3 flex items-center gap-2">
          {spaceSwitch}
          <div className="ml-auto flex items-center gap-1">{ideasBtn}{closeBtn}</div>
          {plateSheet}{toastEl}
        </div>
      </div>
    } inSheet={inSheet} />;
  }

  return (
    <div className={`flex flex-col ${inSheet ? 'h-full' : 'h-screen'} text-slate-900 font-sans selection:bg-white transition-[background-color] duration-500`} style={{ background: ground }}>

       {/* Minimal Header */}
       <div className="sticky top-0 z-10 transition-[background-color] duration-500" style={{ background: ground }}>
         <div className="max-w-3xl mx-auto px-4 md:px-6 py-3 flex items-center justify-between gap-2">
            <div className="min-w-0 flex items-center gap-2">
                {mode === 'agent' && partnerName ? spaceSwitch : (
                <span className="font-display text-[1.6rem] leading-[1.75]">
                  {mode === 'agent' ? ch.justYou : f(T.personaMode, { persona: detectedPersona })}
                </span>)}
            </div>
            <div className="shrink-0 flex items-center gap-1">
              {mode === 'agent' && ideasBtn}
              {mode === 'agent' && (
                <button onClick={openMemories} aria-label={ch.memory} className="flex items-center justify-center gap-2 h-11 min-w-[2.75rem] px-1.5 sm:px-3 rounded-full text-[15px] font-semibold text-slate-900 hover:opacity-65">
                  <Brain size={24} /> <span className="hidden sm:inline">{ch.memory}</span>
                </button>
              )}
              {closeBtn}
            </div>
         </div>
       </div>

       {/* Chat Area */}
       <div ref={scrollRef} className="flex-1 overflow-y-auto">
           <div ref={contentRef} className="max-w-3xl mx-auto px-4 md:px-6 pt-5 pb-4 space-y-4">

               {mode === 'loading' && (
                 <div className="flex items-end gap-2.5 animate-fade-in"><BelluhAvatar /><div className="h-14 w-52 rounded-[1.7rem] rounded-bl-[.6rem] bg-white/60 animate-pulse" /></div>
               )}

               {/* Agent thread */}
               {blank && isConflictMode && (
                 <div className="animate-fade-in pt-3 md:pt-8">
                   <Big e="🫶" size={76} />
                   <p className="mt-5 font-display text-[2.9rem] md:text-[3.6rem] leading-[1.01] text-slate-900 [text-wrap:balance]">{ch.conflictPlaceholder.replace(/(\.\.\.|…)$/, '')}</p>
                 </div>
               )}
               {mode === 'agent' && agentMessages.length === 0 && !(blank && isConflictMode) && (
                 <div className={ROW}><BelluhAvatar /><p className={`${SAID} max-w-[85%] [text-wrap:pretty]`}>{greeting}</p></div>
               )}
               {ways.length > 0 && (
                 <div className="pt-2 grid grid-cols-2 md:grid-cols-4 auto-rows-fr gap-2.5">
                   {ways.map(w => (
                     <button key={w.label} onClick={w.go} className="rounded-[1.7rem] p-4 md:p-5 min-h-[9.25rem] md:min-h-[12rem] text-left flex flex-col justify-between gap-3" style={{ background: w.bg }}>
                       <Big e={w.e} size={44} /><span className="text-[16.5px] md:text-[17px] leading-[1.22] font-semibold text-slate-900 [text-wrap:balance]">{w.label}</span>
                     </button>
                   ))}
                 </div>
               )}

               {mode === 'agent' && agentMessages.map(msg => {
                 if (msg.role === 'plan' && msg.meta?.plan_id) return (
                   <div key={msg.id} className={ROW}>
                     <BelluhAvatar />
                     <div className="flex-1 min-w-0 max-w-[85%] md:max-w-[80%]"><PlanCard planId={msg.meta.plan_id} partnerName={partnerName} /></div>
                   </div>
                 );
                 if (msg.role === 'note_draft') return <NoteDraft key={msg.id} msg={msg} onSend={handleSendNote} onDiscard={handleDiscardNote} />;
                 if (msg.role === 'partner_note') return (
                   <div key={msg.id} className={ROW}>
                     <div className="w-9 shrink-0 pb-1 flex justify-center" aria-hidden="true"><Emoji e="💌" size={28} /></div>
                     <div className="max-w-[85%] rounded-[1.7rem] rounded-bl-[.6rem] px-5 py-4" style={{ background: TONES.rose.bg }}>
                       <p className="text-[14px] font-semibold mb-1" style={{ color: TONES.rose.ink }}>{msg.meta?.from_name ? f(T.fromPartner, { name: msg.meta.from_name }) : T.fromYourPartner}</p>
                       <p className="text-[17px] leading-[1.5] text-slate-900 whitespace-pre-wrap">{msg.body}</p>
                     </div>
                   </div>
                 );
                 if (msg.role === 'user') return (
                   <div key={msg.id} className="group animate-slide-up flex justify-end">
                     <div className="max-w-[80%] rounded-[1.7rem] rounded-br-[.6rem] px-5 py-3.5 text-[17px] leading-[1.45] belluh-pop bg-slate-900 text-white">
                       {(msg.meta?.photo_preview || (msg.meta?.photo && photoLinks.get(msg.meta.photo))) && (
                         <img src={msg.meta.photo_preview || photoLinks.get(msg.meta.photo)} alt={T.yourPhoto} className="mb-2 max-h-64 w-auto rounded-2xl object-cover" />
                       )}
                       {!(msg.meta?.photo || msg.meta?.photo_preview) || msg.body !== '(sent a photo)' ? <p className="whitespace-pre-wrap">{msg.body}</p> : null}
                       {(msg.meta as any)?.channel && <p className="mt-1 text-[13.5px] font-medium text-white/75">{(msg.meta as any).channel === 'sms' ? T.viaText : (msg.meta as any).channel === 'telegram' ? T.viaTelegram : T.viaWhatsApp}</p>}
                     </div>
                   </div>
                 );
                 return (
                   <div key={msg.id} className="group">
                     <div className={ROW}>
                       <BelluhAvatar />
                       <div className={`min-w-0 max-w-[85%] md:max-w-[80%] ${SAID}`}>
                       {msg.meta?.entry_id && <p className={KIND}>{T.aboutEntry}</p>}
                       {msg.meta?.kind === 'weekly' && <p className={KIND}>{T.yourWeek}</p>}
                       {msg.meta?.kind === 'offer' && <p className={KIND}>{T.noticed}</p>}
                       {msg.meta?.kind === 'remind' && <p className={KIND}>{T.reminder}</p>}
                       {(msg.meta?.kind === 'errand' ? msg.meta.title : msg.meta?.kind === 'settled' ? msg.meta.question : null) && <p className={KIND}>{msg.meta.kind === 'errand' ? msg.meta.title : msg.meta.question}</p>}
                       <p className="whitespace-pre-wrap">{revealIds.has(msg.id) ? <Reveal text={msg.body} onTick={() => messagesEndRef.current?.scrollIntoView({ block: 'end' })} /> : msg.body}</p>
                       </div>
                     </div>
                     {/* What comes with it stands under it */}
                     <div className="ml-[2.9rem] max-w-[85%] md:max-w-[80%]">
                       {cites[msg.id] && <CitedPhotos ids={cites[msg.id]} engine={memEngine} />}
                       {Array.isArray(msg.meta?.saved) && msg.meta.saved.length > 0 && (
                         <button onClick={openMemories} className="mt-2.5 px-1 flex items-start gap-1.5 text-[14px] font-semibold text-slate-700 hover:text-slate-900 text-left">
                           <Brain size={16} className="mt-0.5 shrink-0" /> {f(T.savedToMemory, { items: msg.meta.saved.join(', ') })}
                         </button>
                       )}
                       <BelluhActions msg={msg} partnerName={partnerName} onCompose={onCompose} onAsk={t => setChatInput(t)} onBusy={setIsTyping} onAdded={onMore} />
                       <Under msg={msg} partnerName={partnerName} fresh={revealIds.has(msg.id)} onAdded={onMore} onNote={setToast} />
                       {week && msg.id === weeklyCardOn && <div className="mt-3"><WeeklyCard week={week} onChange={onWeekChange} compact /></div>}
                     </div>
                   </div>
                 );
               })}

               {/* Original chat, used only if the agent isn't available */}
               {mode === 'legacy' && reflection && messages.length === 1 && (
                   <div className="mb-8 animate-fade-in p-6 rounded-[1.9rem]" style={{ background: TONES.sky.soft }}>
                        <p className="mb-2 text-[15px] font-semibold text-slate-600">{T.currentContext}</p>
                        <h2 className="text-[1.6rem] md:text-[2rem] font-display text-slate-900 leading-[1.15]">
                            "{reflection.replace(/[*#]/g, '').trim()}"
                        </h2>
                   </div>
               )}

               {mode === 'legacy' && messages.map((msg) => (
                   <div key={msg.id} className={`group animate-slide-up ${msg.role === 'user' ? 'flex justify-end' : ''}`}>
                       {msg.role === 'model'
                         ? <div className="flex items-end gap-2.5"><BelluhAvatar /><p className={`${SAID} max-w-[85%] md:max-w-[80%] whitespace-pre-wrap`}>{msg.text.replace(/[*#]/g, '')}</p></div>
                         : <p className="max-w-[80%] rounded-[1.7rem] rounded-br-[.6rem] px-5 py-3.5 text-[17px] leading-[1.45] bg-slate-900 text-white whitespace-pre-wrap">{msg.text}</p>}
                   </div>
               ))}

                {(isTyping || (job && mode === 'agent')) && (
                    <div className="flex items-end gap-2.5 animate-fade-in">
                        <BelluhAvatar thinking />
                        {job && job.steps.length > 0 && !lookup ? <Steps steps={job.steps} name={partnerName} /> : <div className="pb-2">
                            <span className="text-[15px] font-medium text-slate-700">{lookup ?? (agentMessages[agentMessages.length - 1]?.meta?.photo_preview ? ch.lookingPhoto : isConflictMode ? ch.findingWords : ch.thinking)}</span>
                        </div>}
                    </div>
                )}
                {/* Spacer the height of the input and tab bar, so the newest message is never hidden behind them */}
                <div ref={messagesEndRef} aria-hidden="true" className="h-72" />
           </div>
       </div>

       {/* Input Area */}
       <div className={`fixed bottom-0 left-0 right-0 ${inSheet ? 'pb-6' : 'pb-28 md:pb-32 lg:pb-8 lg:left-[var(--sidebar-w,16rem)]'} pt-3 z-40 transition-[background-color] duration-500`} style={{ background: ground }}>
            <div className="max-w-3xl mx-auto px-4 md:px-6 relative flex flex-col">
                {!fresh && <div className="flex items-center gap-2 mb-3 -mx-4 px-4 md:mx-0 md:px-0 md:flex-wrap overflow-x-auto no-scrollbar">
                    <button
                        onClick={() => setIsConflictMode(!isConflictMode)}
                        aria-pressed={isConflictMode} className={`shrink-0 h-11 px-4 rounded-full transition-colors duration-300 inline-flex items-center gap-2 text-[15px] font-semibold whitespace-nowrap ${isConflictMode ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'}`}
                    >
                        <Emoji e="🫶" size={20} />
                        <span>{isConflictMode ? ch.mediating : ch.mediate}</span>
                    </button>
                    {hasFromPhotos && !isConflictMode && (
                        <button onClick={() => { setPhotosOpen(true); trackEvent('from_photos_opened'); }} disabled={isTyping}
                            className="shrink-0 h-11 px-4 rounded-full bg-white text-[15px] font-semibold text-slate-900 whitespace-nowrap inline-flex items-center gap-2 disabled:opacity-50">
                            <Emoji e="📸" size={20} />{F.open}
                        </button>
                    )}
                    {!isConflictMode && starters.map(w => (
                        <button key={w} onClick={() => { trackEvent('bella_way', { way: w }); void sendNow(say(w)); }} disabled={isTyping} data-testid="way"
                            className="shrink-0 h-11 px-4 rounded-full bg-white text-[15px] font-semibold text-slate-900 whitespace-nowrap inline-flex items-center gap-2 disabled:opacity-50">
                            <Emoji e={WAY_ART[w]} size={20} /><span>{say(w)}</span>
                        </button>
                    ))}
                </div>}

                {photo && (
                    <div className="mb-2 ml-2 relative inline-block">
                        <img src={photo.preview} alt={T.photoToSend} className="h-20 w-20 object-cover rounded-[1.3rem]" />
                        <button aria-label={T.removePhoto} onClick={() => setPhoto(null)} className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-slate-900 text-white flex items-center justify-center"><X size={12} /></button>
                    </div>
                )}
                <input ref={photoInput} type="file" accept="image/*" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) setPhoto({ file: f, preview: URL.createObjectURL(f) }); e.target.value = ''; }} />
                <div className="w-full relative rounded-[2rem] flex items-end p-2 min-h-[4rem] bg-white">
                    <textarea
                        ref={chatBox}
                        value={chatInput}
                        onChange={(e) => { setChatInput(e.target.value); belluh.key(); }}
                        onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSendMessage(); } }}
                        placeholder={isConflictMode && !blank ? ch.conflictPlaceholder : ch.placeholder}
                        className="one-line w-full bg-transparent border-none px-5 py-[.7rem] resize-none focus:outline-none text-slate-900 placeholder:text-slate-500 text-[17px] leading-[1.45]"
                        rows={1}
                    />
                    {mode === 'agent' && (
                        <button aria-label={T.addPhoto} title={T.showPhoto} onClick={() => photoInput.current?.click()} disabled={isTyping}
                            className="w-12 h-12 rounded-full flex items-center justify-center shrink-0 hover:opacity-65">
                            <ImagePlus size={24} />
                        </button>
                    )}
                    <button
                        aria-label={T.send}
                        onClick={handleSendMessage}
                        disabled={(!chatInput.trim() && !photo) || isTyping}
                        className={`w-12 h-12 rounded-full flex items-center justify-center transition-all duration-200 shrink-0 ml-1 ${chatInput.trim() || photo ? 'bg-slate-900 text-white hover:bg-black belluh-bounce-in' : 'bg-slate-100 text-slate-400'}`}
                    >
                        <ArrowUp size={20} strokeWidth={2.5} />
                    </button>
                </div>

                <p className="text-center text-[13px] leading-snug text-slate-700 mt-2.5 w-full [text-wrap:balance]">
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
         <Page title={T.memoryTitle} onClose={() => setMemories(null)}>
           <p className="text-[16px] leading-[1.45] text-slate-600 [text-wrap:pretty]">{memories.length ? T.memoryNote : T.memoryEmpty}</p>
           <ul className="mt-5 space-y-2.5">
             {memories.map((m, i) => (
               <li key={m.id} className="flex items-center justify-between gap-3 rounded-[1.5rem] pl-5 pr-2 py-3" style={{ background: MEMO[i % MEMO.length] }}>
                 <p className="text-[16.5px] text-slate-900 leading-snug">{m.fact}</p>
                 <button
                   aria-label={T.forget}
                   onClick={async () => { if (await belluhAgent.forget(m.id)) setMemories(prev => prev?.filter(x => x.id !== m.id) ?? null); }}
                   className="shrink-0 w-12 h-12 flex items-center justify-center hover:opacity-60"
                 >
                   <Trash2 size={20} />
                 </button>
               </li>
             ))}
           </ul>
         </Page>
       )}
    </div>
  );
};

export default AICoach;
