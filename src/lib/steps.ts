// What Bella is at, as lines to read: which words and which picture go with a tool, and side by side things of one kind as one line
// (src/components/works/Steps.tsx draws them). Pure, tested in tests/moretools.test.ts.
export interface Step { name: string; detail: string | null; state: 'start' | 'done' | 'failed' }
/** The words for it are in src/i18n/ui/works.ts, `steps` */
export type Sort = 'back' | 'sky' | 'read' | 'know' | 'free' | 'places' | 'ready' | 'set' | 'words' | 'ask' | 'deal' | 'day' | 'think' | 'study' | 'keep' | 'more';
/** What isn't here is "working on it" */
export const SORTS: Record<string, [Sort, string]> = {
  look_back: ['back', '📖'], look_in_photos: ['back', '📸'], look_outside: ['sky', '☀️'], read_link: ['read', '🔗'], look_up: ['know', '🧭'], when_free: ['free', '📅'], find_spots: ['places', '📍'], find_research: ['study', '🔬'], take_time: ['think', '💭'], lay_out: ['day', '🗺️'],
  find_table: ['ready', '🍽️'], plan_trip: ['ready', '✈️'], send_flowers: ['ready', '💐'], gift_ideas: ['ready', '🎁'], buy_item: ['ready', '🎁'], shop_style: ['ready', '🛋️'], order_food: ['ready', '🍜'], order_groceries: ['ready', '🛒'], book_ride: ['ready', '🚕'], find_experience: ['ready', '🎟️'], mood_playlist: ['ready', '🎶'],
  remind_me: ['set', '⏰'], do_later: ['set', '⏰'], stop_doing: ['set', '⏰'], save_date: ['set', '📅'], set_goal: ['set', '🎯'], log_goal: ['set', '🎯'], watch_for: ['set', '👀'], undo: ['set', '↩️'], draft_note_to_partner: ['words', '💌'], write_entry: ['words', '✍️'],
  plan_with_partner: ['ask', '💬'], date_night: ['day', '🎟️'], settle: ['deal', '🃏'], remember_fact: ['keep', '🧠'],
};
export interface Line { key: string; e: string; say: string; detail: string; state: Step['state'] }
/** The same kind of thing done side by side is one line: "Finding real places  ramen, wine bar" */
export function linesOf(steps: Step[], say: (s: Sort) => string): Line[] {
  const out: (Line & { sort: string; open: number; ok: number })[] = [];
  for (const s of steps) {
    const [sort, e] = SORTS[s.name] ?? ['more', '✨'], at = [...out].reverse().find(l => l.sort === sort && (l === out[out.length - 1] || l.open > 0)), d = (s.detail ?? '').trim();
    if (s.state === 'start') { if (at) { at.open++; if (d && !at.detail.split(', ').includes(d)) at.detail = at.detail ? `${at.detail}, ${d}` : d; } else out.push({ key: `${out.length}`, sort, e, say: say(sort), detail: d, state: 'start', open: 1, ok: 0 }); }
    else if (at) { at.open--; if (s.state === 'done') at.ok++; if (at.open <= 0) at.state = at.ok ? 'done' : 'failed'; }
  }
  return out;
}
