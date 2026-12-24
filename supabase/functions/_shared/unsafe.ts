// The one place a partner's private words are looked at outside their own conversation, and only as a yes or no: has
// either of them written anything that signals fear, violence or a crisis? If so Bella suggests nothing for the two of
// them to do together, to either of them, and nothing anywhere records that she didn't: "spend an evening together" is
// the wrong thing to say then, and so is explaining why she isn't saying it. The text goes to no model and into no message.

import { db } from './agentdb.ts';
import { somethingWrong } from './quiet.ts';

export async function eitherMayBeUnsafe(ids: string[]): Promise<boolean> {
  const since = new Date(Date.now() - 120 * 86_400_000).toISOString();
  const [{ data: entries, error: e1 }, { data: said, error: e2 }] = await Promise.all([
    db.from('journal_entries').select('content').in('user_id', ids).gte('created_at', since).order('created_at', { ascending: false }).limit(800),
    db.from('agent_messages').select('body').in('user_id', ids).eq('role', 'user').gte('created_at', since).order('created_at', { ascending: false }).limit(800),
  ]);
  if (e1 || e2) return true; // can't tell: stay silent
  return somethingWrong([...(entries ?? []).map(x => x.content), ...(said ?? []).map(x => x.body)]);
}
