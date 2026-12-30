// What a phone says on the day a letter opens (docs/day.md), written by hand in every language: a title and a line. Nothing of what's in it: a lock screen can be read by anybody.
import { wordsIdOf, type WordsId } from './datewords.ts';

export const LETTER_WORDS: Record<WordsId, [string, string]> = {
  en: ['{name} wrote you a letter.', 'Today is the day it opens.'], ja: ['{name}さんからの手紙があります。', '今日、封が開きます。'], ko: ['{name}님이 써 둔 편지가 있어요.', '오늘이 열리는 날이에요.'], zh: ['{name}给你写过一封信。', '今天可以拆开了。'],
  fr: ['{name} t’a écrit une lettre.', 'C’est aujourd’hui qu’elle s’ouvre.'], it: ['{name} ti ha scritto una lettera.', 'Si apre oggi.'], de: ['{name} hat dir einen Brief geschrieben.', 'Heute geht er auf.'],
  es: ['{name} te escribió una carta.', 'Se abre hoy.'], 'es-MX': ['{name} te escribió una carta.', 'Se abre hoy.'], pt: ['{name} escreveu uma carta para você.', 'Ela abre hoje.'], 'pt-PT': ['{name} escreveu-te uma carta.', 'Abre hoje.'],
};
/** A line out of their book (docs/day.md, "The book"): that there's one, and not whose */
export const LINE_WORDS: Record<WordsId, [string, string]> = {
  en: ['A line has opened for you two.', 'Somebody wrote it for today.'], ja: ['ひとことが、今日開きました。', '誰かが、今日のために書いたものです。'], ko: ['두 사람 앞으로 온 한 줄이 열렸어요.', '누군가 오늘을 위해 써 둔 거예요.'], zh: ['今天有一句话可以打开了。', '是有人为今天写下的。'],
  fr: ['Une ligne s’est ouverte pour vous.', 'Quelqu’un l’a écrite pour aujourd’hui.'], it: ['Si è aperta una riga per voi.', 'Qualcuno l’ha scritta per oggi.'], de: ['Eine Zeile ist für euch aufgegangen.', 'Jemand hat sie für heute geschrieben.'],
  es: ['Se ha abierto una línea para vosotros.', 'Alguien la escribió para hoy.'], 'es-MX': ['Se abrió una línea para ustedes.', 'Alguien la escribió para hoy.'], pt: ['Abriu uma linha para vocês.', 'Alguém escreveu para hoje.'], 'pt-PT': ['Abriu-se uma linha para vocês.', 'Alguém a escreveu para hoje.'],
};
/** Whoever runs Belluh has answered what they wrote (docs/numbers.md) */
export const TALK_WORDS: Record<WordsId, [string, string]> = {
  en: ['The people who make Belluh wrote back.', 'They read what you wrote.'], ja: ['Belluhをつくっている人から、返事が来ました。', '書いてくれたことを、読みました。'], ko: ['Belluh를 만드는 사람이 답장을 보냈어요.', '써 준 글을 읽었어요.'], zh: ['做 Belluh 的人给你回信了。', '你写的，他们都看了。'],
  fr: ['Les gens qui font Belluh t’ont répondu.', 'Ils ont lu ce que tu as écrit.'], it: ['Le persone che fanno Belluh ti hanno risposto.', 'Hanno letto quello che hai scritto.'], de: ['Die Leute, die Belluh machen, haben dir geantwortet.', 'Sie haben gelesen, was du geschrieben hast.'],
  es: ['Las personas que hacen Belluh te han respondido.', 'Han leído lo que escribiste.'], 'es-MX': ['Las personas que hacen Belluh te respondieron.', 'Leyeron lo que escribiste.'], pt: ['As pessoas que fazem o Belluh responderam para você.', 'Elas leram o que você escreveu.'], 'pt-PT': ['As pessoas que fazem o Belluh responderam-te.', 'Leram o que escreveste.'],
};
export const talkWords = (tag: string | null | undefined): [string, string] => TALK_WORDS[wordsIdOf(tag)];
export const lineWords = (tag: string | null | undefined): [string, string] => LINE_WORDS[wordsIdOf(tag)];
export const letterWords = (tag: string | null | undefined): [string, string] => LETTER_WORDS[wordsIdOf(tag)];
