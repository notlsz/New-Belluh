import { useI18n, useUi } from '../i18n';
import planActions from '../i18n/ui/planActions';
import React, { useEffect, useState } from 'react';
import { CalendarPlus, Check, Clock, X } from 'lucide-react';
import { belluhAgent, type Plan } from '../services/belluhAgent';
import { formatOption, googleCalendarUrl, icsCalendar } from '../../supabase/functions/_shared/plans';
import { trackEvent } from '../services/analytics';
import { stickerFor } from '../lib/sticker';
import { Emoji } from '../lib/emoji3d';
import { TONES } from '../lib/deck';
import { DayParts } from './works/Under';

// A label like "Friday" or "Saturday evening" only repeats the date, so it's shown only when it adds something ("After work")
const extraLabel = (o: { label?: string | null; starts_at: string }) => {
  const l = (o.label ?? '').trim();
  if (!l) return '';
  const day = new Date(o.starts_at).toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();
  return /^(mon|tue|wed|thu|fri|sat|sun)/i.test(l) && l.toLowerCase().startsWith(day.slice(0, 3)) ? '' : l;
};

const tz = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { return 'America/New_York'; } };

/** Downloads one event as .ics, which Apple Calendar and Outlook open directly. */
function downloadIcs(plan: Plan, startsAt: string, minutes: number, fallbackDetails: string) {
  const ics = icsCalendar(plan.title, [{ uid: `plan-${plan.id}`, title: plan.title, starts_at: startsAt, minutes, details: plan.details ?? fallbackDetails }]);
  const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
  const a = document.createElement('a');
  a.href = url; a.download = `${plan.title.replace(/[^\w ]+/g, '').trim() || 'plan'}.ics`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

// A plan Belluh made for the two of you. The partner picks a time; then it's in both calendars.
const PlanCard: React.FC<{ planId: string; partnerName?: string | null; onChanged?: () => void }> = ({ planId, partnerName, onChanged }) => {
  const [plan, setPlan] = useState<Plan | null>(null);
  const [me, setMe] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const { d: { app: { plan: pc } }, f, tag } = useI18n();
  const T = useUi(planActions).plan;
  // Plan times the way people write them there: 11月2日(月) 19:00, lun. 2 nov. 19:00, Mon, Nov 2, 7:00 PM
  const when = (iso: string) => { try { return new Date(iso).toLocaleString(tag, { timeZone: tz(), weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }); } catch { return formatOption({ starts_at: iso }, tz()); } };
  const [calOpen, setCalOpen] = useState(false);
  const [noneOpen, setNoneOpen] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let off = false;
    Promise.all([belluhAgent.plan(planId), belluhAgent.myId()]).then(([p, id]) => { if (!off) { setPlan(p); setMe(id); } });
    return () => { off = true; };
  }, [planId]);

  if (!plan || !me) return <div className="h-28 rounded-[1.9rem] animate-pulse" style={{ background: TONES.butter.bg }} />;
  const mine = plan.created_by === me;
  const other = partnerName || T.yourPartner;
  const chosen = plan.options.find(o => o.id === plan.chosen_option);

  const respond = async (optionId: string | null) => {
    setBusy(optionId ?? 'none'); setFailed(false);
    const res = await belluhAgent.planRespond(plan.id, optionId, note);
    setBusy(null);
    if (!res?.plan) { setFailed(true); return; }
    trackEvent('plan_answered', { picked: !!optionId });
    setPlan(res.plan); onChanged?.();
  };
  const cancel = async () => {
    setBusy('cancel');
    const res = await belluhAgent.planCancel(plan.id);
    setBusy(null);
    if (res?.plan) { setPlan(res.plan); onChanged?.(); }
  };

  return (
    <div className="relative w-full rounded-[1.9rem] p-5 md:p-6" style={{ background: TONES.butter.bg }}>
      <span aria-hidden className="belluh-pop absolute -top-4 right-4 select-none drop-shadow-[0_6px_10px_rgba(15,23,42,0.18)]" style={{ ['--r' as any]: '12deg' }}><Emoji e={stickerFor(plan.title)} size={56} /></span>
      <div className="flex items-center gap-2 pr-12">
        <span className="text-[15px] font-semibold" style={{ color: TONES.butter.ink }}>
          {plan.status === 'confirmed' ? pc.itsAPlan : mine ? f(pc.planFor, { partner: other }) : f(pc.wantsToPlan, { partner: other })}
        </span>
      </div>
      <h3 className="font-display text-[1.75rem] leading-[1.08] text-slate-900 mt-2 text-balance">{plan.title}</h3>
      {/* A day Bella laid out reads part by part; its words are for the phones that only get text */}
      {plan.parts?.length ? <div className="mt-5"><DayParts parts={plan.parts} day={plan.parts[0].day} /></div> : plan.details && <p className="text-[16px] text-slate-700 mt-2 leading-[1.45] [text-wrap:pretty]">{plan.details}</p>}

      {plan.status === 'proposed' && !mine && (
        <>
          <p className="text-[15px] font-semibold text-slate-700 mt-5 mb-2.5">{pc.pickTime}</p>
          <div className="flex flex-col gap-2">
            {plan.options.map(o => (
              <button key={o.id} disabled={!!busy} onClick={() => respond(o.id)}
                className="w-full text-left min-h-[3.5rem] pl-5 pr-4 py-2.5 rounded-[1.4rem] bg-white disabled:opacity-60 flex items-center justify-between gap-3">
                <span className="flex flex-col text-[17px] leading-snug text-slate-900 font-medium">{extraLabel(o) && <span className="text-[14px] font-semibold text-slate-600">{extraLabel(o)}</span>}{when(o.starts_at)}</span>
                <span className="text-[16px] font-semibold shrink-0" style={{ color: TONES.butter.ink }}>{busy === o.id ? pc.saving : pc.pick}</span>
              </button>
            ))}
          </div>
          {!noneOpen ? (
            <button onClick={() => setNoneOpen(true)} className="mt-1 h-12 text-[16px] font-semibold text-slate-700 hover:text-slate-900">{pc.noneWork}</button>
          ) : (
            <div className="mt-3 flex gap-2">
              <input id={`plan-note-${plan.id}`} value={note} onChange={e => setNote(e.target.value)} placeholder={pc.whatWorks}
                className="flex-1 min-w-0 h-12 px-5 rounded-full bg-white text-[16px] text-slate-900 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-900" />
              <button disabled={!!busy} onClick={() => respond(null)} className="h-12 px-5 rounded-full bg-slate-900 text-white text-[16px] font-semibold disabled:opacity-60">{pc.send}</button>
            </div>
          )}
        </>
      )}

      {plan.status === 'proposed' && mine && (
        <div className="mt-4 space-y-2">
          {plan.options.map(o => <p key={o.id} className="text-[16.5px] text-slate-900 flex items-center gap-2.5"><Clock size={20} className="shrink-0" /><span>{when(o.starts_at)}{extraLabel(o) && <span className="text-slate-600"> ({extraLabel(o)})</span>}</span></p>)}
          <div className="pt-1 flex items-center justify-between gap-3">
            <p className="text-[15px] text-slate-700">{f(pc.waiting, { partner: other })}</p>
            <button disabled={!!busy} onClick={cancel} className="shrink-0 h-11 text-[15px] font-semibold text-slate-700 hover:text-slate-900">{pc.callOff}</button>
          </div>
        </div>
      )}

      {plan.status === 'confirmed' && chosen && (
        <>
          <p className="mt-3 text-[18px] font-semibold text-slate-900 flex items-center gap-2"><Check size={20} />{when(chosen.starts_at)}</p>
          {plan.partner_note && <p className="text-[16px] text-slate-700 mt-1.5">“{plan.partner_note}”</p>}
          {/* One button; the calendars appear when they ask for them */}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {!calOpen ? (
              <button onClick={() => setCalOpen(true)} aria-expanded={false}
                className="h-12 px-5 rounded-full bg-white text-[16px] font-semibold text-slate-900 inline-flex items-center gap-2"><CalendarPlus size={20} /> {pc.addCalendar}</button>
            ) : (
              <>
                <a href={googleCalendarUrl({ uid: plan.id, title: plan.title, starts_at: chosen.starts_at, minutes: chosen.minutes, details: plan.details })} target="_blank" rel="noreferrer"
                  className="h-12 px-5 rounded-full bg-slate-900 text-white text-[16px] font-semibold hover:bg-black inline-flex items-center">{pc.google}</a>
                <button onClick={() => downloadIcs(plan, chosen.starts_at, chosen.minutes, T.icsDetails)}
                  className="h-12 px-5 rounded-full bg-slate-900 text-white text-[16px] font-semibold hover:bg-black inline-flex items-center">{pc.appleOutlook}</button>
              </>
            )}
          </div>
        </>
      )}

      {plan.status === 'declined' && (
        <p className="mt-3 text-[16px] text-slate-700">{mine ? f(pc.cantMake, { partner: other }) : pc.youSaidNone}{plan.partner_note ? ` “${plan.partner_note}”` : ''}</p>
      )}
      {plan.status === 'cancelled' && <p className="mt-3 text-[16px] text-slate-700 flex items-center gap-1.5"><X size={16} /> {pc.calledOff}</p>}
      {failed && <p role="alert" className="mt-3 text-[15px] font-semibold text-slate-900">{pc.failed}</p>}
    </div>
  );
};

export default PlanCard;
