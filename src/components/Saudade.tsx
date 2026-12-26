import React, { useCallback, useEffect, useRef, useState } from 'react';
import BelluhOrb from './BelluhOrb';
import { belluhAgent } from '../services/belluhAgent';
import { trackEvent } from '../services/analytics';
import { useI18n, useUi } from '../i18n';
import ui from '../i18n/ui/saudade';
import { intentOf, instant, speechLang, REVIEW_SECONDS, type Tab } from '../lib/saudade';

/**
 * Saudade: Bella's orb, always within reach. Tap it and talk (or type): what you say is read as you say it
 * (src/lib/saudade.ts) and done before the sentence ends. "I miss you" is a note to your partner, waiting for your
 * Send; "write this down" opens the journal with your words in it; "we had a fight" opens Bella as a mediator; "show
 * me our map" goes there; anything else is asked of Bella once you finish. A tap sends a note at once; a spoken
 * "send it" waits three seconds first, with Don't send beside it. "Stop", Esc or a tap on Bella stops everything.
 * Voice needs a browser with a speech engine; where there is none, typing does the same.
 */
type Props = {
  partnerName?: string | null;
  hasPartner: boolean;
  currentTab: string;
  onGo: (tab: Tab) => void;
  onWrite: (text: string) => void;
  onFight: () => void;
  onAsk: (text: string) => void;
};

const Saudade: React.FC<Props> = ({ partnerName, hasPartner, currentTab, onGo, onWrite, onFight, onAsk }) => {
  const { lang, country } = useI18n();
  const T = useUi(ui);
  const [open, setOpen] = useState(false);
  const [listening, setListening] = useState(false);
  const [heard, setHeard] = useState('');
  const [status, setStatus] = useState('');
  const [draft, setDraft] = useState<string | null>(null);
  const [count, setCount] = useState<number | null>(null);
  const [typed, setTyped] = useState('');
  const rec = useRef<any>(null), wantOn = useRef(false), draftRef = useRef<string | null>(null), before = useRef<string | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null), tabRef = useRef(currentTab);
  tabRef.current = currentTab;
  const name = partnerName || T.partner;
  const say = (s: string, vars: Record<string, string | number> = {}) => Object.entries(vars).reduce((x, [k, v]) => x.replace(`{${k}}`, String(v)), s);
  const setNote = (text: string | null) => { draftRef.current = text; setDraft(text); };
  const noCount = () => { if (timer.current) clearInterval(timer.current); timer.current = null; setCount(null); };

  const hush = useCallback(() => {
    wantOn.current = false;
    try { rec.current?.stop(); } catch { /* not started */ }
    rec.current = null;
    setListening(false);
  }, []);
  const close = useCallback(() => { hush(); noCount(); setNote(null); setHeard(''); setStatus(''); setOpen(false); }, [hush]);

  const send = useCallback(async () => {
    noCount();
    const text = draftRef.current;
    if (!text) return;
    if (!hasPartner) { setStatus(T.noPartner); return; }
    setNote(null);
    try { await belluhAgent.usSend(text, false); setStatus(say(T.sent, { name })); trackEvent('saudade', { did: 'note_sent' }); }
    catch { setNote(text); setStatus(T.notSent); }
  }, [hasPartner, name, T]);

  /** What was just heard or typed, acted on. `final` is the end of a sentence; `key` keeps one sentence to one action. */
  const done = useRef(new Set<string>());
  const act = useCallback((said: string, final: boolean, key: string, spoken: boolean) => {
    const i = intentOf(said, lang, { final, drafting: !!draftRef.current });
    if (!i || (!final && !instant(i))) return;
    if (i.kind === 'note') { noCount(); setNote(i.text); setStatus(hasPartner ? '' : T.noPartner); return; }
    const once = `${key}:${i.kind}`;
    if (done.current.has(once)) return;
    done.current.add(once);
    trackEvent('saudade', { did: i.kind, spoken });
    if (i.kind === 'stop') { noCount(); setNote(null); hush(); setStatus(T.stopped); }
    else if (i.kind === 'send') {
      if (!spoken) { send(); return; }
      let n = REVIEW_SECONDS;
      setCount(n);
      timer.current = setInterval(() => { n -= 1; if (n <= 0) send(); else setCount(n); }, 1000);
    }
    else if (i.kind === 'undo') { if (before.current) { onGo(before.current as Tab); before.current = null; setStatus(T.undone); } }
    else if (i.kind === 'go') { before.current = tabRef.current; onGo(i.tab); setStatus(T.went); }
    else if (i.kind === 'fight') { close(); onFight(); }
    else if (i.kind === 'write') { close(); onWrite(i.text); }
    else if (i.kind === 'ask') { close(); onAsk(i.text); }
  }, [lang, hasPartner, T, hush, close, send, onGo, onFight, onWrite, onAsk]);

  const listen = useCallback(() => {
    const Rec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!Rec) { setStatus(T.noVoice); return; }
    const r = new Rec();
    r.lang = speechLang(lang, country); r.continuous = true; r.interimResults = true;
    const session = Date.now();
    r.onresult = (ev: any) => {
      for (let k = ev.resultIndex; k < ev.results.length; k++) {
        const said = String(ev.results[k][0].transcript || '').trim();
        setHeard(said);
        act(said, !!ev.results[k].isFinal, `${session}:${k}`, true);
      }
    };
    r.onerror = (e: any) => { if (e.error === 'not-allowed' || e.error === 'service-not-allowed') { wantOn.current = false; setListening(false); setStatus(T.micBlocked); } else if (e.error === 'network') { wantOn.current = false; setListening(false); setStatus(T.noVoice); } };
    r.onend = () => { if (wantOn.current && rec.current === r) { try { r.start(); } catch { /* already on */ } } else setListening(false); };
    rec.current = r; wantOn.current = true;
    try { r.start(); setListening(true); setStatus(''); } catch { setListening(false); }
  }, [lang, country, T, act]);

  const tapOrb = () => {
    if (!open) { setOpen(true); listen(); return; }
    if (listening) hush(); else listen();
  };
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, close]);
  useEffect(() => () => { wantOn.current = false; try { rec.current?.stop(); } catch { /* gone */ } if (timer.current) clearInterval(timer.current); }, []);

  const submit = (text: string) => { const t = text.trim(); if (!t) return; setHeard(t); setTyped(''); act(t, true, `typed:${Date.now()}`, false); };

  return (
    <div className="bella-fab fixed right-4 bottom-28 z-[56] flex flex-col items-end gap-3 lg:right-8 lg:bottom-8" data-saudade={open ? 'open' : ''}>
      {open && (
        <div className="w-[min(360px,calc(100vw-2rem))] bg-white rounded-3xl shadow-2xl shadow-slate-900/10 border border-slate-100 p-5 flex flex-col gap-3 animate-slide-up" role="dialog" aria-label={T.title}>
          <div className="flex items-center justify-between">
            <p className="font-serif text-[19px] leading-none text-slate-900">{T.title}</p>
            <button onClick={close} className="text-[13px] font-semibold text-slate-400 hover:text-slate-700 leading-none">{T.close}</button>
          </div>
          <p className="text-[13px] leading-snug text-slate-500">{T.sub}</p>

          <p className="font-serif text-[17px] leading-snug text-slate-900 min-h-[1.4em]" aria-live="polite">{heard || <span className="text-slate-300">{listening ? T.listening : T.talk}</span>}</p>

          {draft !== null && (
            <div className="rounded-2xl bg-[#fdf0f8] p-4 flex flex-col gap-3">
              <p className="text-[12px] font-bold text-[#c2569b] leading-none">{say(T.noteTo, { name })}</p>
              <p className="font-serif text-[17px] leading-snug text-slate-900">{draft}</p>
              <div className="flex items-center gap-2">
                <button onClick={send} className="flex-1 h-11 rounded-full bg-slate-900 text-white text-[14px] font-semibold border border-slate-900">{count !== null ? say(T.sendingIn, { n: count }) : T.send}</button>
                <button onClick={() => { noCount(); setNote(null); setStatus(''); }} className="flex-1 h-11 rounded-full bg-white text-slate-700 text-[14px] font-semibold border border-slate-200">{T.dontSend}</button>
              </div>
            </div>
          )}

          {status && <p className="text-[13px] font-semibold text-slate-600" role="status">{status}</p>}

          {draft === null && !heard && (
            <div className="flex flex-wrap gap-2">
              {T.tries.map(x => <button key={x} onClick={() => submit(x)} className="h-9 px-3.5 rounded-full bg-slate-50 text-[13px] font-semibold text-slate-700 hover:bg-slate-100">{x}</button>)}
            </div>
          )}

          <form onSubmit={e => { e.preventDefault(); submit(typed); }} className="flex items-center gap-2">
            <input value={typed} onChange={e => setTyped(e.target.value)} placeholder={T.type} aria-label={T.type} className="flex-1 min-w-0 h-11 rounded-full bg-slate-50 px-4 text-[15px] text-slate-900 placeholder:text-slate-400 outline-none focus:bg-slate-100" />
            <button type="submit" disabled={!typed.trim()} className="h-11 px-4 rounded-full bg-slate-900 text-white text-[14px] font-semibold disabled:opacity-30">{T.go}</button>
          </form>
        </div>
      )}
      <BelluhOrb size={56} thinking={listening} onTap={tapOrb} label={T.open} className="shadow-xl shadow-slate-900/10 rounded-full" />
    </div>
  );
};

export default Saudade;
