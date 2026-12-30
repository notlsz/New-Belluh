// A letter for a later day (docs/day.md): written now, sealed on the phone, and held back by the server until its day. Nobody can open it before then: not whoever it's for, not whoever
// wrote it, and not us, who can't read it at all. Pure but for the browser's cryptography, so it's tested (tests/everybody.test.ts).
import { seal, unseal } from '../ask/quiz.ts';
import { dateKey } from '../deck.ts';
import { ahead, type Big } from './count.ts';

export const LONGEST = 1500;
/** The days it can be for: the ones worth looking forward to, and none so far off that nobody can promise we'll be there */
export const forWhich = (one: Date, now = new Date(), place: string | null = null): Big[] => ahead(one, now, 7, place).filter(b => +b.on - +now < 4000 * 86_400_000);
export const sealLetter = (text: string, key: string): Promise<string> => seal({ t: text.slice(0, LONGEST) }, key, 'day-letter');
export const openLetter = async (shut: string, key: string): Promise<string | null> => { const x: any = await unseal(shut, key, 'day-letter'); return typeof x?.t === 'string' ? x.t.slice(0, LONGEST) : null; };
/** Whole days until it opens; 0 or less, and it's time */
export function until(on: string, now = new Date()): number { const [y, m, d] = on.split('-').map(Number); return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 86_400_000); }
export const opensOn = (b: Big): string => dateKey(b.on);
