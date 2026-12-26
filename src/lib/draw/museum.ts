// From the link into the museum (docs/draw-me.md). "Start our museum" is the same button for both of them, so it has to end in the same place:
// whoever gets there first leaves the way in behind the link, sealed like the drawings, and the other one is let straight in.
import { holdInvite, inviteIn, sayYesTo } from '../invite';
import { draws } from './api';
import { dropPair, heldPair, holdPair, type Pair } from './keep';
import { open, seal } from './work';

const behind = async (id: string, key: string, owner?: string): Promise<string | null> => {
  const r = owner ? await draws.look(id, owner) : await draws.open(id), x = await open(r.data?.invite, key, 'invite'); return typeof x?.t === 'string' && /^[\w-]{6,128}$/.test(x.t) ? x.t : null;
};
/** Is the other one in already? Then this is a yes to them: the next screen connects the two (src/App.tsx). */
export async function wayIn(id: string, key: string, owner?: string): Promise<boolean> { const token = await behind(id, key, owner); if (!token) return false; holdInvite(token); sayYesTo(token); return true; }
/** The way in, for whoever comes second */
export async function leaveWayIn(id: string, key: string, invite: () => Promise<string | null>): Promise<boolean> {
  const url = await invite().catch(() => null), token = url ? inviteIn(new URL(url).search)?.token : null; if (!token) return false;
  return (await draws.invite(id, await seal({ t: token }, key, 'invite'))).status === 200;
}
/** Hangs what this browser was holding, as soon as there's a museum to hang it in; nothing is let go of before it hangs. If the two of them
 *  started at the same moment, each has a Belluh and neither the other: `token` is the way into the other one's. */
let busy = false;
export async function hangHeld(day: string, x: { solo: boolean; invite: () => Promise<string | null> }): Promise<{ token: string | null; name: string } | null> {
  const p = heldPair(); if (!p || busy) return null; busy = true;
  try {
    const { museum } = await import('../../services/museum'); if (!(await museum.hang(day, p))) return null; dropPair(); const name = p.mine.muse; if (!x.solo || !p.key) return { token: null, name };
    const token = await behind(p.id, p.key); if (!token) void leaveWayIn(p.id, p.key, x.invite); return { token, name };
  } finally { busy = false; }
}
export { holdPair, type Pair };
