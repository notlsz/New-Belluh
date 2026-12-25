// What an invitation that asks someone out says before they've signed up: the day and what the evening is, never where
// (public.invite_date gives exactly that, to whoever holds the link). One plain request, so the page stays light.
import { supabaseKey, supabaseUrl } from './supabaseUrl';
import { whenText, wordsIdOf } from '../../supabase/functions/_shared/datewords';

export interface Evening { when: string; title: string | null }

export async function eveningOf(token: string, tag: string): Promise<Evening | null> {
  try {
    const r = await fetch(`${supabaseUrl}/rest/v1/rpc/invite_date`, { method: 'POST', headers: { apikey: supabaseKey, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_token: token }) });
    const e = r.ok ? await r.json() : null;
    if (typeof e?.starts_at !== 'string') return null;
    const words = (e.words ?? {}) as Record<string, { title?: string | null }>, title = (words[wordsIdOf(tag)] ?? words[e.lang])?.title;
    let tz = 'America/New_York'; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { /* none */ }
    return { when: whenText(e.starts_at, tz, tag), title: typeof title === 'string' && title ? title : null };
  } catch { return null; }
}
