// What a search result, a browser tab and a shared link say about Belluh, in every language: the title and the sentence
// under it. The picture beside them is public/og/<language>.jpg (scripts/og-cards.mjs, in the front page's own words).
import type { UiTable } from '../ui';

const en = {
  title: 'Belluh, the app for couples',
  description: 'Dating apps find love. Belluh keeps it: once a day both your phones say when to kiss, every week there’s a date neither of you had to plan, and all of it hangs in a museum of the two of you.',
};

const t: UiTable<typeof en> = {
  en,
  ja: {
    title: 'Belluh、カップルのためのアプリ',
    description: '出会いは、アプリ。その先は、Belluh。一日一回、ふたりのスマホにキスの合図。毎週のデートは、ふたりとも考えなくていい。その全部が、ふたりだけの美術館に飾られます。',
  },
  ko: {
    title: 'Belluh, 커플을 위한 앱',
    description: '만남은 앱에서, 사랑은 Belluh에서. 하루에 한 번 두 사람의 휴대폰이 뽀뽀할 시간을 알려주고, 매주 데이트는 둘 다 계획하지 않아도 되고, 그 모든 순간이 두 사람의 미술관에 걸려요.',
  },
  zh: {
    title: 'Belluh，给情侣的 App',
    description: '交友软件负责相遇，Belluh 负责未来：每天一次，手机告诉你们俩什么时候该亲一个；每周一次，谁都不用安排的约会；你们的一切，都挂在你们自己的美术馆里。',
  },
  fr: {
    title: 'Belluh, l’appli des couples',
    description: 'L’appli, c’est la rencontre. Belluh, c’est la suite : une fois par jour, vos deux téléphones vous disent quand vous embrasser, chaque semaine il y a une sortie que vous n’avez pas eu à prévoir, et tout est accroché dans votre musée.',
  },
  it: {
    title: 'Belluh, l’app per le coppie',
    description: 'Le app vi fanno incontrare. Belluh vi fa restare: una volta al giorno i vostri due telefoni vi dicono quando baciarvi, ogni settimana c’è un’uscita che nessuno dei due ha dovuto organizzare, e tutto resta appeso nel vostro museo.',
  },
  de: {
    title: 'Belluh, die App für Paare',
    description: 'Dating-Apps finden Liebe. Belluh hält sie: Einmal am Tag sagen euch beide Handys, wann ihr euch küsst, jede Woche gibt es ein Date, das keiner von euch planen musste, und alles hängt in eurem Museum.',
  },
  es: {
    title: 'Belluh, la app para parejas',
    description: 'Las apps encuentran el amor. Belluh lo cuida: una vez al día, vuestros dos móviles os dicen cuándo besaros, cada semana hay una cita que ninguno tuvo que planear, y todo queda colgado en vuestro museo.',
  },
  'es-MX': {
    description: 'Las apps encuentran el amor. Belluh lo cuida: una vez al día, sus dos celulares les dicen cuándo besarse, cada semana hay una cita que ninguno tuvo que planear, y todo queda colgado en su museo.',
  },
  pt: {
    title: 'Belluh, o app dos casais',
    description: 'Os apps encontram o amor. Belluh cuida dele: uma vez por dia, os dois celulares dizem a hora do beijo, toda semana tem um encontro que nenhum dos dois precisou planejar, e tudo fica pendurado no museu de vocês.',
  },
  'pt-PT': {
    title: 'Belluh, a app dos casais',
    description: 'As apps encontram o amor. Belluh cuida dele: uma vez por dia, os vossos dois telemóveis dizem a hora do beijo, todas as semanas há um encontro que nenhum dos dois teve de planear, e tudo fica pendurado no vosso museu.',
  },
};
export default t;
