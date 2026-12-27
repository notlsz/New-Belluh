import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import { Copy, Check } from 'lucide-react';
import { belluhAgent } from '../services/belluhAgent';
import { useI18n, useUi } from '../i18n';
import deviceSettings from '../i18n/ui/deviceSettings';
import works from '../i18n/ui/works';
import SettingCard, { PRESS, PRESS_QUIET, PRESS_SOFT } from './SettingCard';
import { trackEvent } from '../services/analytics';

// The other way round: their own calendar, read by Bella for when they're taken, so she can find an evening that's free for both. She keeps the link and
// nothing out of the calendar, and the other one only ever hears "taken" (docs/belluh-agent.md, "When you're both free").
const ForBella: React.FC<{ partnerName: string | null; onShowToast: (m: string, t: 'success' | 'error' | 'info') => void }> = ({ partnerName, onShowToast }) => {
  const C = useUi(works).cal, { f, d } = useI18n(), who = partnerName?.trim().split(/\s+/)[0] || d.app.compose.yourPartner;
  const [now, setNow] = useState<{ host: string; ok: boolean } | null | undefined>(undefined), [url, setUrl] = useState(''), [busy, setBusy] = useState(false), [wrong, setWrong] = useState<string | null>(null), [open, setOpen] = useState(false);
  useEffect(() => { let off = false; void belluhAgent.calendarIn().then(r => { if (!off && r) setNow(r.calendar); }); return () => { off = true; }; }, []);
  // Until her server has this, there's nothing to connect
  if (now === undefined) return null;
  const link = async () => {
    if (!url.trim()) return; setBusy(true); setWrong(null); const r = await belluhAgent.calendarLink(url.trim()); setBusy(false);
    if (r.host) { trackEvent('calendar_linked'); setNow({ host: r.host, ok: true }); setUrl(''); setOpen(false); onShowToast(f(C.on, { host: r.host }), 'success'); } else setWrong(r.error === 'address' ? C.address : C.calendar);
  };
  const off = async () => { setBusy(true); const r = await belluhAgent.calendarUnlink(); setBusy(false); if (r) { trackEvent('calendar_unlinked'); setNow(null); } };
  return (
    <SettingCard e="🗓️" tone="mint" title={C.title}>
      <p className="font-semibold text-slate-900">{C.lead}</p>
      <p className="mt-0.5">{f(C.body, { name: who })}</p>
      {now && !open ? (
        <div className="mt-4 flex flex-wrap items-center gap-x-3" data-testid="calendar-on">
          <p className="flex-1 min-w-0 font-semibold text-slate-900 [overflow-wrap:anywhere]">{now.ok ? f(C.on, { host: now.host }) : C.lost}</p>
          {!now.ok && <button type="button" onClick={() => setOpen(true)} className={PRESS}>{C.link}</button>}
          <button type="button" disabled={busy} onClick={() => void off()} className={PRESS_QUIET}>{C.off}</button>
        </div>
      ) : (
        <form className="mt-4" onSubmit={e => { e.preventDefault(); void link(); }}>
          <label htmlFor="cal-link" className="block text-[15px] font-semibold text-slate-900">{C.label}</label>
          <input id="cal-link" type="text" inputMode="url" autoComplete="off" autoCapitalize="off" spellCheck={false} dir="ltr" value={url} onChange={e => { setUrl(e.target.value); setWrong(null); }} placeholder="https://" aria-invalid={!!wrong} aria-describedby="cal-help"
            className="mt-2 w-full h-[3.25rem] rounded-full px-5 bg-white text-[16px] text-slate-900 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-900" />
          {wrong && <p role="alert" className="mt-2.5 text-[15.5px] font-semibold text-slate-900">{wrong}</p>}
          <button type="submit" disabled={busy || !url.trim()} className={`mt-3 w-full ${PRESS}`}>{busy ? C.busy : C.link}</button>
          <div id="cal-help" className="mt-4 space-y-2 text-[15px] leading-[1.45]"><p>{C.google}</p><p>{C.apple}</p><p>{C.outlook}</p><p>{C.note}</p></div>
        </form>
      )}
    </SettingCard>
  );
};

// Subscribe once; plans you make together and the dates Belluh remembers stay in your own calendar.
const CalendarSync: React.FC<{ onShowToast: (m: string, t: 'success' | 'error' | 'info') => void; partnerName?: string | null }> = ({ onShowToast, partnerName = null }) => {
  const T = useUi(deviceSettings).calendar;
  const [feed, setFeed] = useState<{ https: string; webcal: string; google: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  // Hidden until the backend has calendars (the table answers, even if empty), so the button never fails
  const [ready, setReady] = useState(false);
  useEffect(() => { supabase.from('calendar_feeds').select('user_id').limit(1).then(({ error }) => setReady(!error)); }, []);

  const load = async (reset = false) => {
    setBusy(true);
    const f = await belluhAgent.calendarFeed(reset);
    setBusy(false);
    if (!f) { onShowToast(T.failed, 'error'); return; }
    setFeed(f);
    if (reset) onShowToast(T.reset, 'success');
  };
  const copy = async () => {
    if (!feed) return;
    try { await navigator.clipboard.writeText(feed.https); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* the link is visible to select */ }
  };

  if (!ready) return null;

  return (
    <><ForBella partnerName={partnerName} onShowToast={onShowToast} />
    <SettingCard e="📅" tone="sky" title={T.title}>
      {!feed ? (
        <>
          <p className="font-semibold text-slate-900">{T.lead}</p>
          <p className="mt-0.5">{T.body}</p>
          <button disabled={busy} onClick={() => load()} className={`mt-4 w-full ${PRESS}`}>{T.add}</button>
        </>
      ) : (
        <>
          <div className="mt-3 flex flex-wrap gap-2">
            <a href={feed.google} target="_blank" rel="noreferrer" className={PRESS_SOFT}>{T.google}</a>
            <a href={feed.webcal} className={PRESS_SOFT}>{T.apple}</a>
            <button onClick={copy} className={PRESS_SOFT}>{copied ? <Check size={20} /> : <Copy size={20} />} {T.copyOutlook}</button>
          </div>
          <p className="mt-3 text-[14px] text-slate-600 break-all select-all">{feed.https}</p>
          <p className="mt-2 text-[14.5px]">{T.privateBefore} <button onClick={() => load(true)} className="font-semibold text-slate-900 underline underline-offset-4">{T.makeNew}</button> {T.privateAfter}</p>
        </>
      )}
    </SettingCard></>
  );
};

export default CalendarSync;
