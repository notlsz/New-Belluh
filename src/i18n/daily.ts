import type { Dict } from './en.ts';
import { DAILY_QUESTIONS } from './questions.ts';

/** The daily question in the reader's language. Answers are saved under the English question, so partners who read
 *  Belluh in different languages still answer the same question and unlock each other's answer. */
export function localQuestion(d: Dict, englishQuestion: string): string {
  const i = DAILY_QUESTIONS.indexOf(englishQuestion), q = i >= 0 ? d.app.daily[i] ?? englishQuestion : englishQuestion;
  // The question is a key, so it's kept with a typewriter's apostrophe; set large it gets a real one
  return q.replace(/(\p{L})'(\p{L})/gu, '$1’$2');
}
