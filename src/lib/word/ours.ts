// From a link into Belluh (docs/dont-say-it.md). "Start our Belluh" is the same button for both of them, so it has to end in the same place: whoever gets
// there first leaves the way in behind the link, sealed like everything else, and the other one is let straight in. What they said comes along.
import { holdInvite, inviteIn, sayYesTo } from '../invite';
import { seal, unseal } from '../ask/quiz';
import { words } from './api';
import { dropHeld, held, hold, satAt, type Sat } from './keep';
import { counts, type Table } from './table';

export function holdOurs(s: Pick<Sat, 'id' | 'key'>, t: Table, me: string, them: string): void { hold({ id: s.id, key: s.key, list: t.list, me, them, slips: t.slips.filter(x => counts(x) && /^\d+$/.test(x.k)).slice(-300).map(x => ({ k: x.k, day: x.day, mine: x.who === t.me, own: x.by === x.who, quote: x.quote, plea: x.plea, at: x.at })) }); }
const token = async (sealed: string | null | undefined, key: string): Promise<string | null> => { const x = await unseal(sealed, key, 'door'); return typeof x?.t === 'string' && /^[\w-]{6,128}$/.test(x.t) ? x.t : null; };
/** Is the other one in already? Then this is a yes to them: the next screen connects the two (src/App.tsx). */
export async function wayIn(s: Pick<Sat, 'id' | 'key'>, sealed: string | null): Promise<boolean> { const fresh = (await words.see(s.id, null)).data?.table?.invite ?? sealed, t = await token(fresh, s.key); if (!t) return false; holdInvite(t); sayYesTo(t); return true; }
/** The way in, for whoever comes second */
export async function leaveWayIn(id: string, key: string, mine: string, invite: () => Promise<string | null>): Promise<boolean> { const url = await invite().catch(() => null), t = url ? inviteIn(new URL(url).search)?.token : null; return !!t && (await words.door(id, mine, await seal({ t }, key, 'door'))).data === true; }

/** Puts what this browser was holding into their Belluh, as soon as there is one; nothing is let go of before it's there */
let busy = false;
export async function bringHeld(x: { solo: boolean; invite: () => Promise<string | null> }): Promise<{ token: string | null; name: string } | null> {
  const h = held(); if (!h || busy) return null; busy = true;
  try {
    const [{ ours }, { loadList }, { wordOf }] = await Promise.all([import('../../services/word'), import('../../components/word/Game'), import('./day')]), list = await loadList(h.list);
    if (h.slips.length && !(await ours.bring(h.id, h.slips.map(s => ({ ...s, lang: h.list, word: wordOf(list, s.day)[0] }))))) return null; dropHeld();
    const s = satAt(h.id); if (!x.solo || !h.key || !s) return { token: null, name: h.them }; const t = await token((await words.see(h.id, null)).data?.table?.invite, h.key); if (!t) void leaveWayIn(h.id, h.key, s.mine, x.invite); return { token: t, name: h.them };
  } finally { busy = false; }
}
