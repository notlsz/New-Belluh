import React, { useState } from 'react';
import { Check } from 'lucide-react';
import { belluhAgent, type CheckinStatus, type WeekView } from '../services/belluhAgent';
import type { AgentMessage } from '../services/belluhAgent';
import { trackEvent } from '../services/analytics';
import { useI18n, useUi } from '../i18n';
import storyUi from '../i18n/ui/story';
import { TONES } from '../lib/deck';


// This week's one thing to try together. Shown on the home feed and under Belluh's Sunday message.
const WeeklyCard: React.FC<{
  week: WeekView;
  onChange: (week: WeekView, messages: AgentMessage[]) => void;
  compact?: boolean;
}> = ({ week, onChange, compact }) => {
  const [busy, setBusy] = useState<CheckinStatus | null>(null);
  const [failed, setFailed] = useState(false);
  const [editing, setEditing] = useState(false);
  const { f } = useI18n();
  const T = useUi(storyUi);
  const OPTIONS: { status: CheckinStatus; label: string }[] = [
    { status: 'done', label: T.optDone },
    { status: 'not_yet', label: T.optNotYet },
    { status: 'skipped', label: T.optSkip },
  ];
  const WORDS: Record<CheckinStatus, string> = { done: T.done, not_yet: T.notYet, skipped: T.skipped };

  const answer = async (status: CheckinStatus) => {
    if (busy) return;
    setBusy(status);
    setFailed(false);
    const res = await belluhAgent.checkin(week.id, status);
    setBusy(null);
    if (!res?.week) { setFailed(true); return; }
    trackEvent('weekly_checkin', { status });
    setEditing(false);
    onChange(res.week, res.messages ?? []);
  };

  const partnerLine = week.partner_name
    ? (week.partner ? f(T.statusOf, { name: week.partner_name, status: WORDS[week.partner] }) : f(T.notCheckedIn, { name: week.partner_name }))
    : null;

  // Once you've answered, the card folds down to one line so it stays out of the way
  if ((week.mine === 'done' || week.mine === 'skipped') && !editing) {
    return (
      <div className="w-full rounded-[1.7rem] pl-5 pr-3 py-4 flex items-center gap-3" style={{ background: TONES.mint.bg }}>
        <Check size={26} className={`shrink-0 ${week.mine === 'done' ? '' : 'grayscale opacity-40'}`} />
        <div className="min-w-0 flex-1">
          <p className="text-[16.5px] font-semibold text-slate-900 truncate">{week.action}</p>
          <p className="text-[14px] text-slate-700 mt-0.5">{partnerLine ? f(T.andThen, { a: f(T.statusOf, { name: T.you, status: WORDS[week.mine] }), b: partnerLine }) : f(T.statusOf, { name: T.you, status: WORDS[week.mine] })}</p>
        </div>
        <button onClick={() => setEditing(true)} className="h-11 px-2 text-[15px] font-semibold text-slate-700 hover:text-slate-900 shrink-0">{T.change}</button>
      </div>
    );
  }

  return (
    <div className={`w-full rounded-[1.9rem] ${compact ? 'p-5 md:p-6' : 'p-6 md:p-8'}`} style={{ background: TONES.mint.bg }}>
      <p className="text-[15px] font-semibold" style={{ color: TONES.mint.ink }}>
        {week.partner_name ? T.thisWeekTogether : T.thisWeek}
      </p>
      <h3 className={`font-display text-slate-900 leading-[1.08] mt-2 [text-wrap:balance] ${compact ? 'text-[1.6rem]' : 'text-[1.9rem] md:text-[2.4rem]'}`}>{week.action}</h3>
      {week.why && <p className="text-[16px] text-slate-700 leading-[1.45] mt-2 [text-wrap:pretty]">{week.why}</p>}

      <div className="mt-4 flex flex-wrap items-center gap-1.5">
        {OPTIONS.map(o => {
          const on = week.mine === o.status;
          return (
            <button
              key={o.status}
              disabled={!!busy}
              onClick={() => answer(o.status)}
              aria-pressed={on}
              className={`h-12 ${on || o.status === 'done' ? 'px-5' : 'px-3'} whitespace-nowrap rounded-full text-[16px] font-semibold transition-colors flex items-center gap-1.5 disabled:opacity-60 ${
                on ? 'bg-slate-900 text-white' : o.status === 'done' ? 'bg-white text-slate-900' : 'text-slate-700 hover:text-slate-900'
              }`}
            >
              {on && <Check size={18} />}{busy === o.status ? T.saving : o.status === 'done' && week.partner_name ? T.weDidIt : o.label}
            </button>
          );
        })}
      </div>

      {(partnerLine || failed) && (
        <p className="mt-3 text-[15px] text-slate-700">{failed ? T.saveFailed : partnerLine}</p>
      )}
    </div>
  );
};

export default WeeklyCard;
