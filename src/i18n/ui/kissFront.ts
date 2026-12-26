// The one thing all of Belluh leads to, on the front page (docs/kiss.md): right under the first screen, and in one sentence on it. Where a kiss isn't talked
// about it's a hug or a hand, three of a kind like in kiss.ts.
import type { UiTable } from '../ui';

const en = {
  what: ['The app for couples. Once a day, both your phones say when to kiss.', 'The app for couples. Once a day, both your phones say when to hug.', 'The app for couples. Once a day, both your phones say: now.'],
  look: ['What does your kiss sound like?', 'What does your hug sound like?', 'What does holding hands sound like?'],
  title: ['Write a song by kissing.', 'Write a song by hugging.', 'Write a song by holding hands.'],
  lead: 'Once a day, at a time nobody knows, both your phones say: now. One thumb each on the same phone, and it plays until one of you lets go. Tomorrow it goes on where it stopped. A month of that is a whole song, and nobody else has it.',
  go: 'Hear yours', hear: 'Hear this one', off: 'Sound off',
};
const t: UiTable<typeof en> = {
  en,
  ja: {
    what: ['カップルのためのアプリ。一日一回、ふたりのスマホが、キスの合図を出します。', 'カップルのためのアプリ。一日一回、ふたりのスマホが、ハグの合図を出します。', 'カップルのためのアプリ。一日一回、ふたりのスマホが言います。「いまです」。'], look: ['ふたりのキスは、どんな形？', 'ふたりのハグは、どんな形？', '手をつなぐと、どんな形？'],
    title: ['ぜんぶ、キスで終わる。', 'ぜんぶ、ハグで終わる。', 'ぜんぶ、手をつないで終わる。'], lead: '一日一回、誰も知らない時間に、ふたりのスマホが言います。「いまです」。一台に、親指をひとつずつ。終わったら、離す。1秒ごとに輪がひとつ増えて、同じ絵は二度とできません。', go: 'ふたりのを見る',
  },
  ko: {
    what: ['커플을 위한 앱. 하루에 한 번, 두 사람의 휴대폰이 뽀뽀할 시간을 알려줘요.', '커플을 위한 앱. 하루에 한 번, 두 사람의 휴대폰이 포옹할 시간을 알려줘요.', '커플을 위한 앱. 하루에 한 번, 두 사람의 휴대폰이 말해요. 지금.'], look: ['우리 뽀뽀는 어떤 모양일까?', '우리 포옹은 어떤 모양일까?', '우리가 손잡으면 어떤 모양일까?'],
    title: ['모든 게 뽀뽀로 끝나요.', '모든 게 포옹으로 끝나요.', '모든 게 손잡기로 끝나요.'], lead: '하루에 한 번, 아무도 모르는 시간에 두 사람의 휴대폰이 말해요. 지금이에요. 휴대폰 하나에 엄지를 하나씩, 끝나면 떼요. 1초마다 고리가 하나씩 그려지고, 똑같은 그림은 없어요.', go: '우리 것 보기',
  },
  zh: {
    what: ['给情侣的 App。每天一次，手机会告诉你们俩，什么时候该亲一个。', '给情侣的 App。每天一次，手机会告诉你们俩，什么时候该抱一个。', '给情侣的 App。每天一次，你们俩的手机会说：就现在。'], look: ['你们的吻，长什么样？', '你们的拥抱，长什么样？', '你们牵手，长什么样？'],
    title: ['到最后，都是一个吻。', '到最后，都是一个拥抱。', '到最后，都牵着手。'], lead: '每天一次，在谁也不知道的时间，你们俩的手机会同时说：就现在。同一部手机，一人一个大拇指，结束了就松手。每一秒画一圈，没有两幅是一样的。', go: '看看你们的',
  },
  fr: {
    what: ['L’appli des couples. Une fois par jour, vos deux téléphones vous disent quand vous embrasser.', 'L’appli des couples. Une fois par jour, vos deux téléphones vous disent quand vous serrer fort.', 'L’appli des couples. Une fois par jour, vos deux téléphones disent : maintenant.'], look: ['À quoi ressemble votre baiser ?', 'À quoi ressemble votre câlin ?', 'Et vous, main dans la main ?'],
    title: ['Ici, tout finit par un baiser.', 'Ici, tout finit par un câlin.', 'Ici, tout finit main dans la main.'], lead: 'Une fois par jour, à une heure que personne ne connaît, vos deux téléphones disent : maintenant. Un pouce par personne sur le même téléphone. Lâchez quand c’est fini. Chaque seconde dessine un anneau, et il n’y en a pas deux pareils.', go: 'Voir le vôtre',
  },
  it: {
    what: ['L’app per le coppie. Una volta al giorno, i vostri due telefoni vi dicono quando baciarvi.', 'L’app per le coppie. Una volta al giorno, i vostri due telefoni vi dicono quando abbracciarvi.', 'L’app per le coppie. Una volta al giorno, i vostri due telefoni dicono: adesso.'], look: ['Com’è fatto il vostro bacio?', 'Com’è fatto il vostro abbraccio?', 'Com’è darsi la mano?'],
    title: ['Qui finisce tutto con un bacio.', 'Qui finisce tutto con un abbraccio.', 'Qui finisce tutto mano nella mano.'], lead: 'Una volta al giorno, a un’ora che nessuno sa, i vostri due telefoni dicono: adesso. Un pollice a testa sullo stesso telefono. Staccate quando è finito. Ogni secondo disegna un anello, e non ce ne sono due uguali.', go: 'Guarda il vostro',
  },
  de: {
    what: ['Die App für Paare. Einmal am Tag sagen euch beide Handys, wann ihr euch küsst.', 'Die App für Paare. Einmal am Tag sagen euch beide Handys, wann ihr euch umarmt.', 'Die App für Paare. Einmal am Tag sagen eure beiden Handys: jetzt.'], look: ['Wie sieht euer Kuss aus?', 'Wie sieht eure Umarmung aus?', 'Wie sieht Händchenhalten aus?'],
    title: ['Hier endet alles mit einem Kuss.', 'Hier endet alles mit einer Umarmung.', 'Hier endet alles Hand in Hand.'], lead: 'Einmal am Tag, zu einer Uhrzeit, die niemand kennt, sagen eure beiden Handys: jetzt. Je ein Daumen auf dasselbe Handy. Loslassen, wenn es vorbei ist. Jede Sekunde zeichnet einen Ring, und keine zwei Bilder sind gleich.', go: 'Und bei euch?',
  },
  es: {
    what: ['La app para parejas. Una vez al día, vuestros dos móviles os dicen cuándo besaros.', 'La app para parejas. Una vez al día, vuestros dos móviles os dicen cuándo abrazaros.', 'La app para parejas. Una vez al día, vuestros dos móviles dicen: ahora.'], look: ['¿Cómo es vuestro beso?', '¿Cómo es vuestro abrazo?', '¿Cómo es ir de la mano?'],
    title: ['Aquí todo acaba en un beso.', 'Aquí todo acaba en un abrazo.', 'Aquí todo acaba de la mano.'], lead: 'Una vez al día, a una hora que nadie sabe, vuestros dos móviles dicen: ahora. Un pulgar por persona en el mismo móvil. Soltad cuando acabe. Cada segundo dibuja un anillo, y no hay dos iguales.', go: 'Ver el vuestro',
  },
  'es-MX': {
    what: ['La app para parejas. Una vez al día, sus dos celulares les dicen cuándo besarse.', 'La app para parejas. Una vez al día, sus dos celulares les dicen cuándo abrazarse.', 'La app para parejas. Una vez al día, sus dos celulares dicen: ahora.'], look: ['¿Cómo es su beso?', '¿Cómo es su abrazo?', '¿Cómo es ir de la mano?'],
    title: ['Aquí todo termina en un beso.', 'Aquí todo termina en un abrazo.', 'Aquí todo termina de la mano.'], lead: 'Una vez al día, a una hora que nadie sabe, sus dos celulares dicen: ahora. Un pulgar por persona en el mismo celular. Suelten cuando termine. Cada segundo dibuja un anillo, y no hay dos iguales.', go: 'Ver el de ustedes',
  },
  pt: {
    what: ['O app dos casais. Uma vez por dia, os dois celulares dizem a hora do beijo.', 'O app dos casais. Uma vez por dia, os dois celulares dizem a hora do abraço.', 'O app dos casais. Uma vez por dia, os dois celulares dizem: agora.'], look: ['Como é o beijo de vocês?', 'Como é o abraço de vocês?', 'Como é ficar de mãos dadas?'],
    title: ['Aqui tudo acaba em beijo.', 'Aqui tudo acaba em abraço.', 'Aqui tudo acaba de mãos dadas.'], lead: 'Uma vez por dia, numa hora que ninguém sabe, os dois celulares dizem: agora. Um polegar de cada no mesmo celular. Soltem quando acabar. Cada segundo desenha um anel, e não existem dois iguais.', go: 'Ver o de vocês',
  },
  'pt-PT': {
    what: ['A app dos casais. Uma vez por dia, os vossos dois telemóveis dizem a hora do beijo.', 'A app dos casais. Uma vez por dia, os vossos dois telemóveis dizem a hora do abraço.', 'A app dos casais. Uma vez por dia, os vossos dois telemóveis dizem: agora.'], look: ['Como é o vosso beijo?', 'Como é o vosso abraço?', 'Como é andar de mãos dadas?'],
    lead: 'Uma vez por dia, a uma hora que ninguém sabe, os vossos dois telemóveis dizem: agora. Um polegar de cada no mesmo telemóvel. Larguem quando acabar. Cada segundo desenha um anel, e não há dois iguais.', go: 'Ver o vosso',
  },
};
export default t;
