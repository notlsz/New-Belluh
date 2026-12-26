// What a phone says about the word of the day (docs/dont-say-it.md), written by hand in every language: a title and a line. Never the word, and never
// what somebody was caught saying, since a lock screen can be read by anybody.
import { wordsIdOf, type WordsId } from './datewords.ts';

export interface WordPush { /** The other one heard you say it */ caught: [string, string]; /** The other one has looked, you haven't */ looked: [string, string]; /** The morning, for two who've been playing */ out: [string, string] }
export const WORD_PUSH: Record<WordsId, WordPush> = {
  en: { caught: ['{name} caught you.', 'See what you said.'], looked: ['{name} has seen today’s word.', 'Look at it before you say anything.'], out: ['Today’s word is out.', 'Look at it before you say anything to {name}.'] },
  ja: { caught: ['{name}さんに、聞かれました。', '何て言ったか、見てみて。'], looked: ['{name}さんは、今日の言葉を見ました。', '何か言う前に、見ておいて。'], out: ['今日の言葉が出ました。', '{name}さんと話す前に、見ておいて。'] },
  ko: { caught: ['{name}님한테 걸렸어요.', '뭐라고 했는지 봐요.'], looked: ['{name}님이 오늘의 금지어를 봤어요.', '무슨 말이든 하기 전에 먼저 봐요.'], out: ['오늘의 금지어가 나왔어요.', '{name}님한테 말 걸기 전에 먼저 봐요.'] },
  zh: { caught: ['被{name}抓到了。', '看看你说了什么。'], looked: ['{name}已经看了今天的词。', '开口之前，先看一眼。'], out: ['今天的词出来了。', '跟{name}说话之前，先看一眼。'] },
  fr: { caught: ['Flagrant délit.', '{name} a tout entendu.'], looked: ['{name} a vu le mot du jour.', 'Regarde-le avant de dire quoi que ce soit.'], out: ['Le mot du jour est sorti.', 'Regarde-le avant de parler à {name}.'] },
  it: { caught: ['In flagrante.', '{name} ha sentito tutto.'], looked: ['{name} ha visto la parola di oggi.', 'Guardala prima di dire qualsiasi cosa.'], out: ['È uscita la parola di oggi.', 'Guardala prima di parlare con {name}.'] },
  de: { caught: ['Erwischt.', '{name} hat’s gehört.'], looked: ['{name} hat das Wort von heute gesehen.', 'Schau’s dir an, bevor du irgendwas sagst.'], out: ['Das Wort von heute ist da.', 'Schau’s dir an, bevor du mit {name} redest.'] },
  es: { caught: ['{name} te ha pillado.', 'Mira lo que has dicho.'], looked: ['{name} ya ha visto la palabra de hoy.', 'Mírala antes de decir nada.'], out: ['Ya ha salido la palabra de hoy.', 'Mírala antes de hablar con {name}.'] },
  'es-MX': { caught: ['{name} te cachó.', 'Mira lo que dijiste.'], looked: ['{name} ya vio la palabra de hoy.', 'Mírala antes de decir nada.'], out: ['Ya salió la palabra de hoy.', 'Mírala antes de hablar con {name}.'] },
  pt: { caught: ['{name} te pegou.', 'Olha o que você falou.'], looked: ['{name} já viu a palavra de hoje.', 'Olha antes de falar qualquer coisa.'], out: ['Saiu a palavra de hoje.', 'Olha antes de falar com {name}.'] },
  'pt-PT': { caught: ['{name} apanhou-te.', 'Vê o que disseste.'], looked: ['{name} já viu a palavra de hoje.', 'Vê-a antes de dizeres seja o que for.'], out: ['Já saiu a palavra de hoje.', 'Vê-a antes de falares com {name}.'] },
};
export const wordPush = (tag: string | null | undefined): WordPush => WORD_PUSH[wordsIdOf(tag)];
