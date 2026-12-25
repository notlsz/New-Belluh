// In with one tap (docs/one-tap.md). Nobody fills in a form to find out what Belluh is: the last of the first cards, or a yes to an
// invitation, makes an account that this browser holds and nothing else opens. It's theirs like any other, and an email or a Google
// account can be added to it any time (src/components/KeepIt.tsx). When the server can't do it, the form is still there.
import { supabase } from './supabaseClient';
import { avatarFor } from './avatar';

let going: Promise<boolean> | null = null, made: string | null = null;
/** Did this page make that account a moment ago? Then there's nothing of theirs to fetch yet. True once: whoever asks reads it all the next time. */
export function justMade(id: string): boolean { const yes = made === 'now' || made === id; made = null; return yes; }
/** True once somebody is signed in here. Asked twice at once, it goes once. */
export function comeIn(name?: string | null): Promise<boolean> {
  return (going ??= (async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (session) return true;
    made = 'now';   // the app hears that they're in before this line does
    const { data, error } = await supabase.auth.signInAnonymously(name ? { options: { data: { full_name: name } } } : undefined);
    if (error || !data.session || !data.user) { made = null; console.warn('one tap', error?.message); return false; }
    // Their name is on the account itself already, so nothing waits for this row. One who was invited has none yet: joining gives them
    // the one their partner uses.
    if (name) void supabase.from('profiles').upsert({ id: data.user.id, full_name: name, avatar_url: avatarFor(data.user.id) }, { onConflict: 'id' }).then(({ error: e }) => { if (e) console.warn('one tap', e.message); });
    return true;
  })().catch(() => false).finally(() => { going = null; }));
}

/** Only this browser can open it, so far */
export const isGuest = (u: { is_anonymous?: boolean } | null | undefined): boolean => u?.is_anonymous === true;

/** Back from Google or from the link in the email: what for, and what went wrong. Read once, before anything tidies the address. */
export interface Kept { by: 'google' | 'email'; error: string | null }
export function keptIn(search: string, hash: string): Kept | null {
  const q = new URLSearchParams(search), h = new URLSearchParams(hash.replace(/^#/, '')), by = q.get('kept');
  return by === 'google' || by === 'email' ? { by, error: q.get('error_code') ?? h.get('error_code') ?? q.get('error') ?? h.get('error') } : null;
}
const back = (by: Kept['by']) => `${window.location.origin}/?kept=${by}`;

/** 'gone' to Google; or why not */
export async function keepWithGoogle(): Promise<'gone' | 'failed'> {
  const { error } = await supabase.auth.linkIdentity({ provider: 'google', options: { redirectTo: back('google') } });
  return error ? 'failed' : 'gone';
}
/** 'sent': the link is on its way. 'kept': no link needed. */
export async function keepWithEmail(email: string): Promise<'sent' | 'kept' | 'taken' | 'busy' | 'failed'> {
  const { data, error } = await supabase.auth.updateUser({ email }, { emailRedirectTo: back('email') });
  if (error) return error.code === 'email_exists' || /already (been )?registered/i.test(error.message) ? 'taken' : error.status === 429 ? 'busy' : 'failed';
  return data.user?.is_anonymous === false && data.user.email === email ? 'kept' : 'sent';
}
