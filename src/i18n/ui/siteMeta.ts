// What a search result, a browser tab and a shared link say about Belluh, in every language: the title and the sentence
// under it. The picture beside them is public/og/<language>.jpg (scripts/og-cards.mjs, in the front page's own words).
import type { UiTable } from '../ui';

const en = {
  title: 'Belluh, the AI journal for couples',
  description: 'Dating apps find love. Belluh keeps it: a date every week that neither of you had to plan, one question a day for you both, and your story kept in one place.',
};

const t: UiTable<typeof en> = {
  en,
  ja: {
    title: 'Belluh、カップルのためのAI日記',
    description: '出会いは、アプリ。その先は、Belluh。ふたりとも考えなくていい毎週のデート、一日ひとつの質問、そしてふたりの物語をひとつの場所に。',
  },
  ko: {
    title: 'Belluh, 커플을 위한 AI 다이어리',
    description: '만남은 앱에서, 사랑은 Belluh에서. 둘 다 계획하지 않아도 되는 매주 데이트, 하루 한 가지 질문, 그리고 한곳에 남는 두 사람의 이야기.',
  },
  zh: {
    title: 'Belluh，写给情侣的 AI 日记',
    description: '交友软件负责相遇，Belluh 负责未来：每周一次谁都不用安排的约会，每天一个问你们俩的问题，还有留在一处的你们的故事。',
  },
  fr: {
    title: 'Belluh, le journal à deux avec une IA',
    description: 'L’appli, c’est la rencontre. Belluh, c’est la suite : une sortie par semaine que vous n’avez pas à prévoir, une question par jour pour vous deux, et votre histoire gardée au même endroit.',
  },
  it: {
    title: 'Belluh, il diario con l’AI per le coppie',
    description: 'Le app vi fanno incontrare. Belluh vi fa restare: un’uscita a settimana che nessuno dei due ha dovuto organizzare, una domanda al giorno per tutti e due e la vostra storia in un solo posto.',
  },
  de: {
    title: 'Belluh, das KI-Tagebuch für Paare',
    description: 'Dating-Apps finden Liebe. Belluh hält sie: jede Woche ein Date, das keiner von euch planen musste, jeden Tag eine Frage für euch beide und eure Geschichte an einem Ort.',
  },
  es: {
    title: 'Belluh, el diario con IA para parejas',
    description: 'Las apps encuentran el amor. Belluh lo cuida: una cita cada semana que ninguno tuvo que planear, una pregunta al día para los dos y vuestra historia guardada en un solo sitio.',
  },
  'es-MX': {
    description: 'Las apps encuentran el amor. Belluh lo cuida: una cita cada semana que ninguno tuvo que planear, una pregunta al día para los dos y su historia guardada en un solo lugar.',
  },
  pt: {
    title: 'Belluh, o diário com IA para casais',
    description: 'Os apps encontram o amor. Belluh cuida dele: um encontro por semana que nenhum dos dois precisou planejar, uma pergunta por dia para vocês dois e a história de vocês guardada num só lugar.',
  },
  'pt-PT': {
    description: 'As apps encontram o amor. Belluh cuida dele: um encontro por semana que nenhum dos dois teve de planear, uma pergunta por dia para os dois e a vossa história guardada num só sítio.',
  },
};
export default t;
