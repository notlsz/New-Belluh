// What a phone says on the day a letter opens (docs/day.md), written by hand in every language: a title and a line. Nothing of what's in it: a lock screen can be read by anybody.
import { wordsIdOf, type WordsId } from './datewords.ts';

export const LETTER_WORDS: Record<WordsId, [string, string]> = {
  en: ['{name} wrote you a letter.', 'Today is the day it opens.'], ja: ['{name}さんからの手紙があります。', '今日、封が開きます。'], ko: ['{name}님이 써 둔 편지가 있어요.', '오늘이 열리는 날이에요.'], zh: ['{name}给你写过一封信。', '今天可以拆开了。'],
  fr: ['{name} t’a écrit une lettre.', 'C’est aujourd’hui qu’elle s’ouvre.'], it: ['{name} ti ha scritto una lettera.', 'Si apre oggi.'], de: ['{name} hat dir einen Brief geschrieben.', 'Heute geht er auf.'],
  es: ['{name} te escribió una carta.', 'Se abre hoy.'], 'es-MX': ['{name} te escribió una carta.', 'Se abre hoy.'], pt: ['{name} escreveu uma carta para você.', 'Ela abre hoje.'], 'pt-PT': ['{name} escreveu-te uma carta.', 'Abre hoje.'],
};
export const letterWords = (tag: string | null | undefined): [string, string] => LETTER_WORDS[wordsIdOf(tag)];
