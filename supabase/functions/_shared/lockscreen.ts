// What a lock screen may say where two people can be in danger for who they love (docs/growth/global-decisions.md, "Discreet mode is mandatory in 22 criminalising
// markets"): that there's something, never from whom or what about. Everybody there gets the same, so having it says nothing about anybody. What it was is in the app.
import { wordsIdOf, type WordsId } from './datewords.ts';

/** The same 22 as src/lib/discreet.ts (tests/kiss.test.ts holds the two together) */
export const DISCREET = new Set(['AE', 'SA', 'MY', 'ID', 'EG', 'QA', 'KW', 'BD', 'PK', 'UZ', 'NG', 'OM', 'DZ', 'MA', 'IQ', 'LK', 'GH', 'KE', 'TN', 'JM', 'LB', 'BN']);
/** Their clocks: somebody who's there on a visit is there as well, and somebody who never said where they live has a clock */
export const DISCREET_ZONES = new Set(['Asia/Dubai', 'Asia/Riyadh', 'Asia/Kuala_Lumpur', 'Asia/Kuching', 'Asia/Jakarta', 'Asia/Pontianak', 'Asia/Makassar', 'Asia/Jayapura', 'Africa/Cairo', 'Asia/Qatar', 'Asia/Kuwait', 'Asia/Dhaka', 'Asia/Karachi', 'Asia/Tashkent', 'Asia/Samarkand', 'Africa/Lagos', 'Asia/Muscat', 'Africa/Algiers', 'Africa/Casablanca', 'Asia/Baghdad', 'Asia/Colombo', 'Africa/Accra', 'Africa/Nairobi', 'Africa/Tunis', 'America/Jamaica', 'Asia/Beirut', 'Asia/Brunei']);
export const discreetAt = (country: string | null | undefined, zone: string | null | undefined): boolean => DISCREET.has(String(country ?? '').toUpperCase()) || DISCREET_ZONES.has(String(zone ?? ''));
export const NEUTRAL: Record<WordsId, string> = {
  en: 'There’s something new.', ja: '新しいお知らせがあります。', ko: '새 소식이 있어요.', zh: '有新消息。', fr: 'Il y a du nouveau.', it: 'C’è una novità.', de: 'Es gibt etwas Neues.',
  es: 'Hay algo nuevo.', 'es-MX': 'Hay algo nuevo.', pt: 'Tem novidade.', 'pt-PT': 'Há novidades.',
};
export interface Push { title: string; body: string; url?: string; tag?: string }
/** "Now." stays (docs/kiss.md): it names nobody and says nothing of what for */
export function onLock(m: Push, who: { country?: string | null; timezone?: string | null; lang?: string | null } | null): Push {
  if (!discreetAt(who?.country, who?.timezone)) return m;
  return m.tag === 'kiss' ? { ...m, body: '' } : { ...m, title: 'Belluh', body: NEUTRAL[wordsIdOf(who?.lang)] };
}
