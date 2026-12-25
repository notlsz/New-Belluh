// Makes the link a couple's first partner sends the second: a one-time token from the server, the sender's first name,
// and the sender's language, so the preview in the chat reads the way the two of them talk (src/lib/invite.ts).
import { supabase } from '../lib/supabaseClient';
import { inviteLink, senderName } from '../lib/invite';
import { localeFor, type Country, type Lang } from '../i18n/locale';

/** `evening`: the link asks them out, so the page says which day and what for */
export async function makeInviteLink(lang: Lang, country: Country, evening = false): Promise<string | null> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const [{ data: token, error }, { data: profile }] = await Promise.all([
    supabase.rpc('create_partner_invite'),
    supabase.from('profiles').select('full_name').eq('id', user.id).maybeSingle(),
  ]);
  // Before the invite system is installed on a server, the link carries the account id and asks for a request instead
  const legacy = !!error && /could not find the function|PGRST202/i.test(`${error.message} ${(error as { code?: string }).code ?? ''}`);
  if (!legacy && (error || !token)) return null;
  const name = senderName((profile as { full_name?: string } | null)?.full_name || (user.user_metadata?.full_name as string | undefined), user.email);
  return inviteLink(window.location.origin, legacy ? user.id : String(token), name, localeFor(lang, country), evening);
}
