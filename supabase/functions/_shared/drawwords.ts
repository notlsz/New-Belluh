// What a phone says about the museum (docs/draw-me.md), written by hand in every language: a title and a line. Nothing in them says what was drawn
// or what for, since a lock screen can be read by anybody.
import { wordsIdOf, type WordsId } from './datewords.ts';

export interface DrawWords { /** The other one has drawn you */ drew: [string, string]; /** Both have: it can be unveiled */ ready: [string, string]; /** Yours was bought */ bought: [string, string]; /** The evening, and nobody has drawn yet */ empty: [string, string] }
export const DRAW_WORDS: Record<WordsId, DrawWords> = {
  en: { drew: ['{name} has drawn you.', 'Ten seconds, your turn. Then the cloth comes off.'], ready: ['It’s ready.', '{name} has drawn you too. Pull the cloth.'], bought: ['Sold.', '{name} has bought your work. Go and collect.'], empty: ['Ten seconds for {name}.', 'Today’s frame is still empty.'] },
  ja: { drew: ['{name}さんが、あなたを描きました。', '次はあなたの番。10秒描けば、布がはずれます。'], ready: ['除幕の時間です。', '{name}さんも描き終わりました。布を引きましょう。'], bought: ['売約済み。', '{name}さんがあなたの作品を買いました。代金の受け取りを忘れずに。'], empty: ['{name}さんに、10秒。', '今日の額縁は、まだ空っぽです。'] },
  ko: { drew: ['{name}님이 나를 그렸어요.', '이제 내 차례, 10초면 돼요. 그럼 천이 내려가요.'], ready: ['공개할 시간.', '{name}님도 다 그렸어요. 천을 내려요.'], bought: ['팔렸어요.', '{name}님이 내 작품을 샀어요. 값 받으러 가요.'], empty: ['{name}님을 위한 10초.', '오늘 액자가 아직 비어 있어요.'] },
  zh: { drew: ['{name}画了你。', '轮到你了，十秒就好，画完布就揭开。'], ready: ['可以揭幕了。', '{name}也画完了，去把布揭开吧。'], bought: ['成交。', '{name}买下了你的画，记得去收账。'], empty: ['留十秒给{name}。', '今天的画框还空着。'] },
  fr: { drew: ['{name} a fait ton portrait.', 'À toi, dix secondes. Et le drap tombe.'], ready: ['C’est prêt.', '{name} a fini aussi. Tire le drap.'], bought: ['Vendu.', '{name} a acheté ton œuvre. Va te faire payer.'], empty: ['Dix secondes pour {name}.', 'Le cadre du jour est encore vide.'] },
  it: { drew: ['{name} ti ha fatto il ritratto.', 'Tocca a te, dieci secondi. Poi il telo cade.'], ready: ['È pronto.', 'Ha finito anche {name}. Tira il telo.'], bought: ['Venduto.', '{name} ha comprato la tua opera. Vai a riscuotere.'], empty: ['Dieci secondi per {name}.', 'La cornice di oggi è ancora vuota.'] },
  de: { drew: ['{name} hat dich gemalt.', 'Du bist dran, zehn Sekunden. Dann fällt das Tuch.'], ready: ['Es ist so weit.', '{name} ist auch fertig. Weg mit dem Tuch.'], bought: ['Verkauft.', '{name} hat dein Werk gekauft. Hol dir den Preis ab.'], empty: ['Zehn Sekunden für {name}.', 'Der Rahmen von heute ist noch leer.'] },
  es: { drew: ['{name} te ha dibujado.', 'Te toca, diez segundos. Y cae la tela.'], ready: ['Ya está.', '{name} también ha terminado. Tira de la tela.'], bought: ['Vendido.', '{name} ha comprado tu obra. Ve a cobrar.'], empty: ['Diez segundos para {name}.', 'El marco de hoy sigue vacío.'] },
  'es-MX': { drew: ['{name} te dibujó.', 'Te toca, diez segundos. Y cae la tela.'], ready: ['Ya está.', '{name} también terminó. Jala la tela.'], bought: ['Vendido.', '{name} compró tu obra. Ve a cobrar.'], empty: ['Diez segundos para {name}.', 'El marco de hoy sigue vacío.'] },
  pt: { drew: ['{name} desenhou você.', 'Sua vez, dez segundos. Aí o pano cai.'], ready: ['Está pronto.', '{name} também terminou. Puxe o pano.'], bought: ['Vendido.', '{name} comprou a sua obra. Vá cobrar.'], empty: ['Dez segundos para {name}.', 'A moldura de hoje ainda está vazia.'] },
  'pt-PT': { drew: ['{name} desenhou-te.', 'É a tua vez, dez segundos. Depois o pano cai.'], ready: ['Está pronto.', '{name} também já acabou. Puxa o pano.'], bought: ['Vendido.', '{name} comprou a tua obra. Vai cobrar.'], empty: ['Dez segundos para {name}.', 'A moldura de hoje ainda está vazia.'] },
};
export const drawWords = (tag: string | null | undefined): DrawWords => DRAW_WORDS[wordsIdOf(tag)];
