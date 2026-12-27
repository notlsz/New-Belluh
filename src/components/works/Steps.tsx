// What Bella is doing, while she does it (docs/belluh-agent.md): a line for each thing, with a tick when it's done. Nothing she does is out of sight.
import React, { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { useI18n, useUi } from '../../i18n';
import works from '../../i18n/ui/works';
import type { BellaStep } from '../../services/belluhAgent';
import { Emoji } from '../../lib/emoji3d';

type Sort = keyof ReturnType<typeof useWords>['steps'];
const useWords = () => useUi(works);
/** Which words and which picture go with a tool. What isn't here is "working on it". */
const OF: Record<string, [Sort, string]> = {
  look_back: ['back', '📖'], look_in_photos: ['back', '📸'], look_outside: ['sky', '☀️'], read_link: ['read', '🔗'], look_up: ['know', '🧭'], when_free: ['free', '📅'], find_spots: ['places', '📍'], find_research: ['study', '🔬'], take_time: ['think', '💭'], lay_out: ['day', '🗺️'],
  find_table: ['ready', '🍽️'], plan_trip: ['ready', '✈️'], send_flowers: ['ready', '💐'], gift_ideas: ['ready', '🎁'], buy_item: ['ready', '🎁'], shop_style: ['ready', '🛋️'], order_food: ['ready', '🍜'], order_groceries: ['ready', '🛒'], book_ride: ['ready', '🚕'], find_experience: ['ready', '🎟️'], mood_playlist: ['ready', '🎶'],
  remind_me: ['set', '⏰'], do_later: ['set', '⏰'], stop_doing: ['set', '⏰'], save_date: ['set', '📅'], set_goal: ['set', '🎯'], log_goal: ['set', '🎯'], watch_for: ['set', '👀'], undo: ['set', '↩️'], draft_note_to_partner: ['words', '💌'], write_entry: ['words', '✍️'],
  plan_with_partner: ['ask', '💬'], date_night: ['day', '🎟️'], settle: ['deal', '🃏'], remember_fact: ['keep', '🧠'],
};
export interface Line { key: string; e: string; say: string; detail: string; state: BellaStep['state'] }
/** The same kind of thing done side by side is one line: "Finding real places  ramen, wine bar" */
export function linesOf(steps: BellaStep[], say: (s: Sort) => string): Line[] {
  const out: (Line & { sort: string; open: number; ok: number })[] = [];
  for (const s of steps) {
    const [sort, e] = OF[s.name] ?? ['more', '✨'], at = [...out].reverse().find(l => l.sort === sort && (l === out[out.length - 1] || l.open > 0)), d = (s.detail ?? '').trim();
    if (s.state === 'start') { if (at) { at.open++; if (d && !at.detail.split(', ').includes(d)) at.detail = at.detail ? `${at.detail}, ${d}` : d; } else out.push({ key: `${out.length}`, sort, e, say: say(sort), detail: d, state: 'start', open: 1, ok: 0 }); }
    else if (at) { at.open--; if (s.state === 'done') at.ok++; if (at.open <= 0) at.state = at.ok ? 'done' : 'failed'; }
  }
  return out;
}

const Steps: React.FC<{ steps: BellaStep[]; name: string | null }> = ({ steps, name }) => {
  const W = useWords(), { f, d } = useI18n(), lines = linesOf(steps, s => f(W.steps[s], { name: name ?? d.app.compose.yourPartner })), [long, setLong] = useState(false);
  // It's going to take a while: they don't have to stand there
  useEffect(() => { const t = setTimeout(() => setLong(true), 9000); return () => clearTimeout(t); }, []);
  return (
    <div className="pb-1.5 min-w-0 flex-1" role="status" data-testid="steps">
      <ul className="space-y-2">
        {lines.slice(-7).map(l => (
          <li key={l.key} className="flex items-center gap-2.5 text-[16px] leading-[1.3] animate-fade-in" data-state={l.state}>
            <span className="w-6 shrink-0 flex justify-center" aria-hidden="true"><Emoji e={l.e} size={22} now /></span>
            <span className={`min-w-0 ${l.state === 'start' ? 'font-semibold text-slate-900 step-on' : l.state === 'failed' ? 'text-slate-600' : 'text-slate-800'}`}>
              <span className="[text-wrap:pretty]">{l.say}</span>{l.detail && <span className="text-slate-600 font-medium break-words">{'  '}{l.detail.length > 64 ? `${l.detail.slice(0, 62).trimEnd()}…` : l.detail}</span>}
            </span>
            {l.state === 'done' && <Check size={18} strokeWidth={2.6} className="shrink-0 text-slate-900" aria-hidden="true" />}
          </li>
        ))}
      </ul>
      {long && <p className="mt-3 text-[15px] text-slate-700 [text-wrap:pretty]" data-testid="steps-away">{W.away}</p>}
    </div>
  );
};
export default Steps;
