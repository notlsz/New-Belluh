// What a phone says about a question put to the two of them (settle.ts), by hand in every language Belluh writes to people in. The question
// is in the words of whoever asked; what the other one wants is never in it.
import { tagFor, wordsIdOf, type WordsId } from './datewords.ts';

type Words = { asked: string; both: string; none: string };
export const SETTLE: Record<WordsId, Words> = {
  en: { asked: '{question} Swipe yours. Only what you both want comes out.', both: 'You both want {what}.', none: 'Nothing you both wanted this time. Shall I deal again?' },
  ja: { asked: '{question} カードをスワイプしてね。ふたりとも「いい」と思ったものだけがわかるよ。', both: 'ふたりとも、{what}。', none: '今回は、ふたりとも「いい」と思ったものがなかったみたい。もう一度配ろうか?' },
  ko: { asked: '{question} 카드를 넘겨 봐요. 둘 다 고른 것만 알려 줄게요.', both: '둘 다 골랐어요: {what}', none: '이번엔 둘 다 고른 게 없어요. 다시 나눠 줄까요?' },
  zh: { asked: '{question} 来滑卡片吧。只有你们俩都想要的才会揭晓。', both: '你们俩都选了{what}。', none: '这次没有你们俩都选中的。要我再发一轮吗？' },
  fr: { asked: '{question} À toi de swiper. On ne voit que ce qui vous va à vous deux.', both: "Vous êtes d'accord : {what}.", none: 'Rien en commun cette fois. Je redistribue ?' },
  it: { asked: "{question} Tocca a te. Viene fuori solo quello su cui siete d'accordo.", both: "Siete d'accordo: {what}.", none: 'Stavolta niente in comune. Ridò le carte?' },
  de: { asked: '{question} Wisch du auch. Raus kommt nur, was ihr beide wollt.', both: 'Ihr wollt beide: {what}.', none: 'Diesmal war nichts dabei, was ihr beide wollt. Soll ich neu geben?' },
  es: { asked: '{question} Te toca deslizar. Solo sale en lo que coincidís.', both: 'Coincidís: {what}.', none: 'Esta vez no habéis coincidido en nada. ¿Reparto otra vez?' },
  'es-MX': { asked: '{question} Te toca deslizar. Solo sale en lo que coinciden.', both: 'Coinciden: {what}.', none: 'Esta vez no coincidieron en nada. ¿Reparto otra vez?' },
  pt: { asked: '{question} Sua vez de deslizar. Só aparece o que der match.', both: 'Deu match: {what}.', none: 'Dessa vez não deu match em nada. Quer que eu dê as cartas de novo?' },
  'pt-PT': { asked: '{question} É a tua vez de deslizar. Só aparece aquilo em que concordam.', both: 'Estão de acordo: {what}.', none: 'Desta vez não concordaram em nada. Queres que dê as cartas outra vez?' },
};
export function settleWords(tag: string | null | undefined) {
  const w = SETTLE[wordsIdOf(tag)], list = (x: string[]) => { try { return new Intl.ListFormat(tagFor(tag), { type: 'conjunction' }).format(x); } catch { return x.join(', '); } };
  return { asked: (_name: string, question: string) => w.asked.replace('{question}', question), both: (titles: string[]) => w.both.replace('{what}', list(titles)), none: (_question: string) => w.none };
}
