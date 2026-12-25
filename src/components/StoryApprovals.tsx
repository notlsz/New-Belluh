// The partner's yes. When one of them brings their "how we met" from a dating app, the lines that may be the other's
// words wait here: the partner reads them and approves (they join the shared story) or declines (they're forgotten).
// The one who brought them sees that they're waiting. Shown at the top of the journal while anything is pending.
import React, { useEffect, useState } from 'react';
import { useI18n, useUi } from '../i18n';
import ui from '../i18n/ui/howWeMet';
import { Emoji } from '../lib/emoji3d';
import { TONES } from '../lib/deck';
import { approvalsFor, type StoryApproval } from '../lib/storyApproval';

interface Props {
  me: string;
  partnerId: string | null;
  partnerName?: string;
  /** After an approval, so the new entry shows */
  onChanged?: () => void;
  /** For the dev harness: the rows and the decision instead of the database */
  load?: () => Promise<StoryApproval[]>;
  decideFn?: (id: string, approve: boolean) => Promise<unknown>;
}

const StoryApprovals: React.FC<Props> = ({ me, partnerId, partnerName, onChanged, load, decideFn }) => {
  const T = useUi(ui);
  const { f, num } = useI18n();
  const [rows, setRows] = useState<StoryApproval[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const partner = (partnerName || '').trim().split(' ')[0];
  useEffect(() => {
    let live = true;
    (load ?? (() => import('../services/storyApprovals').then(m => m.listApprovals())))().then(r => { if (live) setRows(r); }).catch(() => {});
    return () => { live = false; };
  }, [load, me]);
  const { toDecide, waiting } = approvalsFor(rows, me, owner => (owner === partnerId ? me : null));
  if (!toDecide.length && !waiting.length) return null;

  const decide = async (id: string, approve: boolean) => {
    setBusy(id);
    try {
      await (decideFn ?? ((i: string, a: boolean) => import('../services/storyApprovals').then(m => m.decideApproval(i, a))))(id, approve);
      setRows(list => list.filter(r => r.id !== id));
      if (approve) onChanged?.();
    } catch { /* stays, so they can try again */ }
    setBusy(null);
  };
  const waitingLines = waiting.reduce((n, a) => n + a.lines.length, 0);

  return (
    <div className="space-y-3" data-testid="story-approvals">
      {toDecide.map(a => (
        <section key={a.id} className="rounded-[1.9rem] p-5 md:p-6" style={{ background: TONES.rose.bg }}>
          <div className="flex items-center gap-3">
            <Emoji e="💞" size={44} className="shrink-0" />
            <h3 className="font-display text-[1.75rem] leading-[1.06] text-slate-900 [text-wrap:balance]">{partner ? f(T.approveTitle, { name: partner }) : T.approveTitleNoName}</h3>
          </div>
          <p className="mt-2.5 text-[16px] leading-[1.45] text-slate-700">{T.approveBody}</p>
          <ul className="mt-3 space-y-2">
            {a.lines.map((l, i) => <li key={i} className="rounded-[1.4rem] bg-white px-5 py-3.5 text-[17px] text-slate-900 leading-[1.4]">“{l}”</li>)}
          </ul>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <button type="button" disabled={busy === a.id} onClick={() => decide(a.id, true)} className="min-h-[3.25rem] px-3 rounded-full bg-slate-900 hover:bg-black text-white text-[16.5px] leading-tight font-semibold disabled:opacity-50">{T.yes}</button>
            <button type="button" disabled={busy === a.id} onClick={() => decide(a.id, false)} className="min-h-[3.25rem] px-3 rounded-full bg-white text-slate-900 text-[16.5px] leading-tight font-semibold disabled:opacity-50">{T.no}</button>
          </div>
        </section>
      ))}
      {waitingLines > 0 && (
        <p className="flex items-center gap-2.5 px-2 text-[15.5px] leading-snug text-slate-700"><Emoji e="⏳" size={24} className="shrink-0" />
          {partner ? (waitingLines === 1 ? f(T.waiting1, { name: partner }) : f(T.waiting, { name: partner, n: num(waitingLines) })) : f(T.waitingNoName, { n: num(waitingLines) })}
        </p>
      )}
    </div>
  );
};

export default StoryApprovals;
