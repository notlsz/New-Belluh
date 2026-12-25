import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import { Copy, Check } from 'lucide-react';
import { belluhAgent } from '../services/belluhAgent';
import { useUi } from '../i18n';
import deviceSettings from '../i18n/ui/deviceSettings';
import SettingCard, { PRESS, PRESS_SOFT } from './SettingCard';

// Subscribe once; plans you make together and the dates Belluh remembers stay in your own calendar.
const CalendarSync: React.FC<{ onShowToast: (m: string, t: 'success' | 'error' | 'info') => void }> = ({ onShowToast }) => {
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
    </SettingCard>
  );
};

export default CalendarSync;
