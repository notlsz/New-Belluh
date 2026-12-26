// Something said out loud, written down by somebody else: short, on one line, and never an address to go to. Whatever comes through a link is read
// as if a stranger had written it. Pure, so it's tested (tests/draw.test.ts, tests/word.test.ts).
export const QUOTE = 60;
export function quoteFrom(raw: unknown, most = QUOTE): string {
  if (typeof raw !== 'string') return ''; const s = raw.normalize('NFC').replace(/[\p{Cc}\p{Cf}]/gu, ' ').replace(/\s+/g, ' ').replace(/^[\s"“”„«»「」『』‘]+|[\s"“”«»「」『』]+$/g, '').trim();
  return /https?:|www\.|[\w-]\.(com|net|org|io|app|xyz|ru|cn|co|me|link|site|top|info|gg|tv)\b|@\w|\d{6,}/i.test(s) ? '' : [...s].slice(0, most).join('');
}
