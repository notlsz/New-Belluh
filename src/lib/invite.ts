// The link one partner sends the other. It opens an invitation (belluh.com/invite), carries the sender's first name so
// the page can greet them, and keeps its one-time token through signing up, on this device or the next one.
import { pathIn, type Locale } from '../i18n/locale.ts';

const WAITING = 'pending_invite_id';

/** A first name that's safe to show from a link: letters, spaces, hyphens, apostrophes and dots, short */
export function nameFrom(raw: string | null | undefined): string {
  const s = (raw ?? '').normalize('NFC').replace(/\s+/g, ' ').trim();
  return s.length <= 24 && /^[\p{L}\p{M}][\p{L}\p{M}\p{Zs}'’.-]*$/u.test(s) && !/\.\p{L}{2,}/u.test(s) ? s : '';
}

/** What the invitation calls the sender. Someone who signed up with an email starts out named after its first half, so
 *  that counts only when it reads as a name ("maya", not "mayar1992x"). */
export function senderName(fullName: string | null | undefined, email: string | null | undefined): string {
  const first = String(fullName ?? '').trim().split(/\s+/)[0] ?? '', local = String(email ?? '').split('@')[0];
  if (first && first.toLowerCase() === local.toLowerCase()) return /^[a-z]{2,9}$/i.test(first) ? first[0].toUpperCase() + first.slice(1) : '';
  return nameFrom(first);
}

/** belluh.com/ja/invite?invite=...&from=Yuki. The address is in the sender's language, which is the one the link's
 *  preview shows in the chat; the page itself opens in the reader's own (src/boot/head.ts). */
export function inviteLink(origin: string, token: string, from: string, locale: Locale, evening = false): string {
  const q = new URLSearchParams({ invite: token });
  if (nameFrom(from)) q.set('from', nameFrom(from));
  if (evening) q.set('date', '1');                              // it asks them out: the page looks up the day and what it is
  return `${origin}${pathIn('/invite', locale)}?${q}`;
}

/** The invite in this address, if there is one */
export function inviteIn(search: string): { token: string; from: string; evening?: true } | null {
  const q = new URLSearchParams(search), token = q.get('invite') ?? '';
  return /^[\w-]{6,128}$/.test(token) ? { token, from: nameFrom(q.get('from')), ...(q.get('date') === '1' ? { evening: true as const } : {}) } : null;
}

/** Keeps the token on this device while they sign up or log in */
export const holdInvite = (token: string) => { try { localStorage.setItem(WAITING, token); } catch { /* storage blocked */ } };
export const heldInvite = (): string | null => { try { return localStorage.getItem(WAITING); } catch { return null; } };
export const dropInvite = () => { try { localStorage.removeItem(WAITING); } catch { /* storage blocked */ } };

/** "I'm in", said on the invitation. It's their answer once the two of them are connected (src/components/dates/DateNight.tsx). */
const SAID_YES = 'belluh_im_in';
export const sayYes = () => { try { localStorage.setItem(SAID_YES, '1'); } catch { /* storage blocked: they say it inside */ } };
export const saidYes = (): boolean => { try { const y = localStorage.getItem(SAID_YES) === '1'; localStorage.removeItem(SAID_YES); return y; } catch { return false; } };

/** The invitation they've said yes to just now, on this very page: they're connected as soon as they're in, and not asked twice */
let yesTo: string | null = null;
export const sayYesTo = (token: string) => { yesTo = token; };
export const isYesTo = (token: string | null | undefined): boolean => !!token && token === yesTo;

/** Where the confirmation email brings them back to: with the invite still in hand, whichever browser opens it */
export const backWithInvite = (origin: string, invite: { token: string; from: string } | null): string =>
  invite ? `${origin}/?${new URLSearchParams({ invite: invite.token, ...(invite.from ? { from: invite.from } : {}) })}` : origin;
