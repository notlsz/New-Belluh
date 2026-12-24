// The landing page's words about Clarity (the private check-in), apart from the feature's own (clarity.ts) so a visitor
// downloads only these.
import type { UiTable } from '../ui';

const en = {
  kicker: 'Clarity, private to each of you',
  title: 'Years can pass while you wait to feel sure.',
  body: 'Feeling unheard. The same fight coming back. Wanting different lives. Clarity quietly notices what you keep writing about, shows you your own words with the dates, and asks what you want. It never tells you to stay or go.',
  private: 'Your partner never sees yours, and you never see theirs. It is off until you turn it on, and turning it off deletes it.',
  sources: 'Built on relationship research: Gottman and Levenson, 2000; Joel et al., PNAS, 2020. No scores, no predictions.',
};

const t: UiTable<typeof en> = {
  en,
  ja: {
    kicker: 'クラリティ、ふたりそれぞれに非公開',
    title: '確信を待つうちに、何年も過ぎてしまうことがある。',
    body: '聞いてもらえない気持ち。くり返す同じけんか。望む人生の違い。クラリティはあなたがくり返し書いていることにそっと気づき、日付つきであなた自身の言葉を見せ、あなたの望みを問いかけます。別れるか続けるかを勧めることはありません。',
    private: 'パートナーにあなたのものは見えず、あなたにも相手のものは見えません。オンにするまではオフで、オフにすると削除されます。',
    sources: 'カップル研究にもとづいています：Gottman と Levenson、2000年。Joel ほか、PNAS、2020年。点数も予測もありません。',
  },
  ko: {
    kicker: '클래리티, 각자에게만 비공개',
    title: '확신이 들 때까지 기다리다 몇 년이 지나기도 해요.',
    body: '내 말을 안 들어준다는 느낌. 다시 돌아오는 같은 싸움. 서로 다른 삶을 원하는 마음. 클래리티는 내가 계속 쓰는 이야기를 조용히 알아차리고, 날짜와 함께 내 말을 보여주고, 내가 무엇을 원하는지 물어요. 헤어지라거나 남으라고 말하지 않아요.',
    private: '상대는 내 것을 절대 볼 수 없고, 나도 상대의 것을 볼 수 없어요. 켜기 전까지는 꺼져 있고, 끄면 삭제돼요.',
    sources: '연애 연구에 기반해요: Gottman과 Levenson, 2000; Joel 외, PNAS, 2020. 점수도 예측도 없어요.',
  },
  zh: {
    kicker: '看清，对你们每个人都私密',
    title: '等着确定的时候，好几年可能就过去了。',
    body: '觉得没被倾听。同样的争吵一再回来。想要不同的人生。看清会安静地留意你反复写到的事，带着日期给你看你自己的原话，并问你想要什么。它从不劝你留下或离开。',
    private: '伴侣永远看不到你的，你也看不到对方的。不开启就不会运行，关闭后即删除。',
    sources: '基于伴侣关系研究：Gottman 与 Levenson，2000；Joel 等，PNAS，2020。不打分，不预测。',
  },
  fr: {
    kicker: 'Clarté, privée pour chacun',
    title: 'Des années peuvent passer pendant qu\'on attend d\'être sûr.',
    body: 'Ne pas se sentir écouté. La même dispute qui revient. Vouloir des vies différentes. Clarté remarque discrètement ce dont tu parles souvent, te montre tes propres mots avec leurs dates et te demande ce que tu veux. Elle ne te dit jamais de rester ou de partir.',
    private: 'Ton partenaire ne voit jamais la tienne, et tu ne vois jamais la sienne. Elle reste désactivée jusqu\'à ce que tu l\'actives, et la désactiver la supprime.',
    sources: 'Fondée sur la recherche sur les couples : Gottman et Levenson, 2000 ; Joel et al., PNAS, 2020. Ni note, ni prédiction.',
  },
  it: {
    kicker: 'Chiarezza, privata per ciascuno',
    title: 'Possono passare anni mentre aspetti di esserne sicuro.',
    body: 'Non sentirsi ascoltati. La stessa litigata che torna. Volere vite diverse. Chiarezza nota in silenzio ciò di cui continui a scrivere, ti mostra le tue parole con le date e ti chiede cosa vuoi. Non ti dice mai di restare o di andare.',
    private: 'Il tuo partner non vede mai la tua, e tu non vedi mai la sua. È spenta finché non la attivi, e disattivarla la cancella.',
    sources: 'Basata sulla ricerca sulle coppie: Gottman e Levenson, 2000; Joel et al., PNAS, 2020. Niente punteggi, niente previsioni.',
  },
  de: {
    kicker: 'Klarheit, privat für jeden von euch',
    title: 'Jahre können vergehen, während man darauf wartet, sicher zu sein.',
    body: 'Sich nicht gehört fühlen. Derselbe Streit, der wiederkommt. Verschiedene Leben wollen. Klarheit bemerkt still, worüber du immer wieder schreibst, zeigt dir deine eigenen Worte mit Datum und fragt, was du willst. Sie sagt dir nie, ob du bleiben oder gehen sollst.',
    private: 'Dein Partner sieht deine nie, und du siehst seine nie. Sie ist aus, bis du sie einschaltest, und Ausschalten löscht sie.',
    sources: 'Gestützt auf Paarforschung: Gottman und Levenson, 2000; Joel et al., PNAS, 2020. Keine Punktzahlen, keine Vorhersagen.',
  },
  es: {
    kicker: 'Claridad, privada para cada uno',
    title: 'Pueden pasar años mientras esperas a estar seguro.',
    body: 'Sentirte no escuchado. La misma pelea que vuelve. Querer vidas distintas. Claridad nota en silencio de qué sigues escribiendo, te enseña tus propias palabras con sus fechas y te pregunta qué quieres. Nunca te dice que te quedes o te vayas.',
    private: 'Tu pareja nunca ve la tuya, y tú nunca ves la suya. Está desactivada hasta que la activas, y al desactivarla se borra.',
    sources: 'Basada en la investigación sobre parejas: Gottman y Levenson, 2000; Joel et al., PNAS, 2020. Sin puntuaciones, sin predicciones.',
  },
  'es-MX': {
    kicker: 'Claridad, privada para cada uno',
    title: 'Pueden pasar años mientras esperas a estar seguro.',
    body: 'Sentirte no escuchado. La misma pelea que vuelve. Querer vidas distintas. Claridad nota en silencio de qué sigues escribiendo, te enseña tus propias palabras con sus fechas y te pregunta qué quieres. Nunca te dice que te quedes o te vayas.',
    private: 'Tu pareja nunca ve la tuya, y tú nunca ves la suya. Está desactivada hasta que la activas, y al desactivarla se borra.',
    sources: 'Basada en la investigación sobre parejas: Gottman y Levenson, 2000; Joel et al., PNAS, 2020. Sin calificaciones, sin predicciones.',
  },
  pt: {
    kicker: 'Clareza, privada para cada um',
    title: 'Anos podem passar enquanto você espera ter certeza.',
    body: 'Sentir que não é ouvido. A mesma briga voltando. Querer vidas diferentes. A Clareza percebe em silêncio sobre o que você continua escrevendo, mostra suas próprias palavras com as datas e pergunta o que você quer. Nunca diz para ficar ou ir embora.',
    private: 'Seu par nunca vê a sua, e você nunca vê a dele. Fica desativada até você ativar, e ao desativar ela é apagada.',
    sources: 'Baseada na pesquisa sobre casais: Gottman e Levenson, 2000; Joel et al., PNAS, 2020. Sem notas, sem previsões.',
  },
  'pt-PT': {
    kicker: 'Clareza, privada para cada um',
    title: 'Podem passar anos enquanto esperas ter a certeza.',
    body: 'Sentir que não és ouvido. A mesma discussão a voltar. Querer vidas diferentes. A Clareza repara em silêncio naquilo sobre que continuas a escrever, mostra as tuas próprias palavras com as datas e pergunta o que queres. Nunca te diz para ficares ou ires embora.',
    private: 'O teu par nunca vê a tua, e tu nunca vês a dele. Fica desativada até a ativares, e ao desativar é apagada.',
    sources: 'Baseada na investigação sobre casais: Gottman e Levenson, 2000; Joel et al., PNAS, 2020. Sem notas, sem previsões.',
  },
};
export default t;
