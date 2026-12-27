import React, { useEffect, useRef, useState } from 'react';
import BelluhOrb from './BelluhOrb';
import { ArrowUp, ArrowUpRight } from 'lucide-react';
import { belluhAgent, type AgentMessage, type UsMessage } from '../services/belluhAgent';
import PlanCard from './PlanCard';
import { trackEvent } from '../services/analytics';
import { useI18n, useUi } from '../i18n';
import usThread from '../i18n/ui/usThread';
import { ground, TONES } from '../lib/deck';
import { useAutosize } from '../lib/useAutosize';
import { Big } from '../lib/emoji3d';
import Under from './works/Under';

/** Each voice in the room has its own color: theirs on white, Bella's on her blue, yours in ink */
const VOICE = { me: 'rounded-br-[.6rem] bg-slate-900 text-white', partner: 'rounded-bl-[.6rem] bg-white text-slate-900', belluh: 'rounded-bl-[.6rem] text-slate-900' };
const START = [{ e: '🍜', bg: TONES.butter.bg }, { e: '📖', bg: TONES.sky.bg }, { e: '✨', bg: TONES.mint.bg }];

/** "Us": the two of you and Belluh in one conversation. Belluh only knows what you both share. */
const UsThread: React.FC<{ partnerName: string; myName?: string | null; header: React.ReactNode; inSheet?: boolean }> = ({ partnerName, myName, header, inSheet }) => {
  const { f } = useI18n();
  const T = useUi(usThread);
  const [messages, setMessages] = useState<UsMessage[] | null>(null);
  const [me, setMe] = useState<string | null>(null);
  const [text, setText] = useState('');
  const box = useAutosize(text);
  const [ask, setAsk] = useState(true);
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const lastId = useRef<string | null>(null);

  const load = async () => {
    const r = await belluhAgent.usHistory();
    if (r) setMessages(r.messages);
  };
  useEffect(() => {
    belluhAgent.myId().then(setMe);
    load();
    // New messages from your partner show up while you're here
    const iv = setInterval(() => { if (document.visibilityState === 'visible') load(); }, 5000);
    return () => clearInterval(iv);
  }, []);
  useEffect(() => {
    const last = messages?.[messages.length - 1]?.id ?? null;
    if (last && last !== lastId.current) {
      const first = lastId.current === null;
      lastId.current = last;
      const go = () => end.current?.scrollIntoView({ block: 'end', behavior: first ? 'auto' : 'smooth' });
      requestAnimationFrame(go);
      // Plan cards load their details a moment later and grow; follow them down
      const t1 = setTimeout(go, 500), t2 = setTimeout(go, 1500);
      return () => { clearTimeout(t1); clearTimeout(t2); };
    }
  }, [messages]);

  const send = async () => {
    const t = text.trim();
    if (!t || busy) return;
    setText(''); setBusy(true);
    const temp: UsMessage = { id: `tmp-${Date.now()}`, author: me, role: 'user', body: t, meta: {}, created_at: new Date().toISOString() };
    setMessages(prev => [...(prev ?? []), temp]);
    trackEvent('us_message_sent', { ask_belluh: ask });
    const r = await belluhAgent.usSend(t, ask);
    setMessages(prev => {
      const rest = (prev ?? []).filter(m => m.id !== temp.id);
      return r?.messages?.length ? [...rest, ...r.messages] : [...rest, temp, { id: `err-${Date.now()}`, author: null, role: 'belluh', body: T.sendFailed, meta: {}, created_at: new Date().toISOString() }];
    });
    setBusy(false);
  };

  const who = (m: UsMessage) => (m.role !== 'user' ? 'belluh' : m.author === me ? 'me' : 'partner');
  const myFirst = (myName || T.you).split(' ')[0];

  return (
    <div className={`flex flex-col ${inSheet ? 'h-full' : 'h-screen'} text-slate-900`} style={{ background: ground('rose') }}>
      {header}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-3xl mx-auto px-4 md:px-6 pt-5 space-y-3">
          {messages === null && <div className="h-20 rounded-[1.7rem] bg-white/50 animate-pulse" />}
          {messages !== null && messages.length === 0 && (
            <div className="pt-3 md:pt-8">
              <p className="font-display text-[2.5rem] md:text-[3.2rem] leading-[1.02] text-slate-900 [text-wrap:balance]">{f(T.emptyTitle, { partner: partnerName })}</p>
              <p className="mt-3 text-[17px] leading-[1.5] text-slate-700 max-w-[34rem] [text-wrap:pretty]">{T.emptyBody}</p>
              <div className="mt-6 grid gap-2.5 md:grid-cols-3">
                {[T.starterDate, T.starterWriting, T.starterTonight].map((s, i) => (
                  <button key={s} onClick={() => setText(s)} className="rounded-[1.7rem] p-5 text-left flex items-center gap-4 md:flex-col md:items-start md:justify-between md:min-h-[12rem]" style={{ background: START[i].bg }}>
                    <Big e={START[i].e} size={46} /><span className="min-w-0 text-[18px] leading-[1.25] font-semibold text-slate-900 [text-wrap:balance]">{s}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
          {messages?.map(m => {
            const w = who(m);
            if (m.role === 'plan') return <div key={m.id} className="pl-11"><PlanCard planId={m.meta?.plan_id} partnerName={partnerName} /></div>;
            return (
              <React.Fragment key={m.id}>
              <div className={`flex items-end gap-2.5 animate-slide-up ${w === 'me' ? 'justify-end' : ''}`}>
                {w === 'belluh' && (
                  <div className="w-9 shrink-0 pb-1 flex justify-center"><BelluhOrb size={32} /></div>
                )}
                <div className={`max-w-[80%] rounded-[1.7rem] px-5 py-3.5 ${VOICE[w]}`} style={w === 'belluh' ? { background: TONES.sky.bg } : undefined}>
                  {w === 'partner' && <p className="text-[14px] font-semibold mb-0.5" style={{ color: TONES.rose.ink }}>{partnerName}</p>}
                  <p className="whitespace-pre-wrap text-[17px] leading-[1.45]">{m.body}</p>
                  {w === 'belluh' && Array.isArray(m.meta?.links) && m.meta.links.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {m.meta.links.map((l: { label: string; url: string }) => (
                        <a key={l.url} href={l.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 min-h-[2.75rem] px-4 rounded-full bg-white text-[15px] font-semibold text-slate-900">
                          {l.label} <ArrowUpRight size={17} className="shrink-0" />
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              </div>
              {w === 'belluh' && <div className="ml-[2.9rem] max-w-[85%] md:max-w-[80%] !mt-0"><Under msg={m as unknown as AgentMessage} partnerName={partnerName} me={me} /></div>}
              </React.Fragment>
            );
          })}
          {busy && ask && (
            <div className="flex items-center gap-2.5 text-[15px] font-medium text-slate-700">
              <span className="w-9 shrink-0 flex justify-center"><BelluhOrb size={32} thinking /></span> {T.thinking}
            </div>
          )}
          <div ref={end} className="h-64" aria-hidden="true" />
        </div>
      </div>
      <div className={`fixed bottom-0 left-0 right-0 z-20 pt-3 ${inSheet ? 'pb-6' : 'pb-28 md:pb-32 lg:pb-8 lg:left-[var(--sidebar-w,16rem)]'}`} style={{ background: ground('rose') }}>
        <div className="max-w-3xl mx-auto px-4 md:px-6">
          <div className="w-full rounded-[2rem] bg-white flex items-end p-2 min-h-[4rem]">
            <button type="button" onClick={() => setAsk(!ask)} aria-pressed={ask} title={ask ? T.bellaAnswers : f(T.justTo, { partner: partnerName })}
              className={`shrink-0 h-12 pl-2.5 pr-4 rounded-full text-[15px] font-semibold flex items-center gap-2 transition-colors ${ask ? 'text-slate-900' : 'bg-slate-100 text-slate-600'}`} style={ask ? { background: TONES.sky.bg } : undefined}>
              <span className={ask ? '' : 'grayscale opacity-50'}><BelluhOrb size={26} /></span> {ask ? 'Bella' : T.off}
            </button>
            <textarea ref={box} value={text} onChange={e => setText(e.target.value)} rows={1}
              onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }}
              placeholder={ask ? T.askWith : f(T.messageTo, { partner: partnerName })}
              aria-label={f(T.inputLabel, { partner: partnerName })}
              className="one-line min-w-0 flex-1 bg-transparent border-none px-3.5 py-[.7rem] resize-none focus:outline-none text-[17px] leading-[1.45] text-slate-900 placeholder:text-slate-500" />
            <button aria-label={T.send} onClick={send} disabled={!text.trim() || busy}
              className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 ${text.trim() ? 'bg-slate-900 text-white hover:bg-black' : 'bg-slate-100 text-slate-400'}`}>
              <ArrowUp size={20} strokeWidth={2.5} />
            </button>
          </div>
          <p className="text-center text-[13px] leading-snug text-slate-700 mt-2.5 [text-wrap:balance]">{f(T.bothSee, { me: myFirst, partner: partnerName })}</p>
        </div>
      </div>
    </div>
  );
};

export default UsThread;
