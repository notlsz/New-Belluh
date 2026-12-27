// The one thing all of Belluh leads to, on the front page (docs/kiss.md): right under the first screen, and in one sentence on it. Where a kiss isn't talked
// about it's a hug or a hand, three of a kind like in kiss.ts.
import type { UiTable } from '../ui';

const en = {
  what: ['The app for couples. Once a day, both your phones say when to kiss.', 'The app for couples. Once a day, both your phones say when to hug.', 'The app for couples. Once a day, both your phones say: now.'],
  all: 'Or try the whole app first',
  look: ['What does your kiss sound like?', 'What does your hug sound like?', 'What does holding hands sound like?'],
  title: ['Write a song by kissing.', 'Write a song by hugging.', 'Write a song by holding hands.'],
  lead: 'Once a day, at a time nobody knows, both your phones say: now. One thumb each on the same phone, and it plays until one of you lets go. Tomorrow it goes on where it stopped. A month of that is a whole song.',
  go: 'Hear yours', hear: 'Hear this one', off: 'Sound off',
};
const t: UiTable<typeof en> = {
  en,
  ja: {
    what: ['カップルのためのアプリ。一日一回、ふたりのスマホが、キスの合図を出します。', 'カップルのためのアプリ。一日一回、ふたりのスマホが、ハグの合図を出します。', 'カップルのためのアプリ。一日一回、ふたりのスマホが言います。「いまです」。'],
    all: 'まずは、まるごと試してみる',
    look: ['ふたりのキスは、どんな音？', 'ふたりのハグは、どんな音？', '手をつなぐと、どんな音？'], title: ['キスで、ふたりの曲を書く。', 'ハグで、ふたりの曲を書く。', '手をつないで、ふたりの曲を書く。'], lead: '一日一回、誰も知らない時間に、ふたりのスマホが言います。「いまです」。一台に親指をひとつずつ。どちらかが離すまで、曲が流れます。明日は、その続きから。ひと月で、一曲になります。', go: 'ふたりのを聴く', hear: '音を出す', off: '音を消す',
  },
  ko: {
    what: ['커플을 위한 앱. 하루에 한 번, 두 사람의 휴대폰이 뽀뽀할 시간을 알려줘요.', '커플을 위한 앱. 하루에 한 번, 두 사람의 휴대폰이 포옹할 시간을 알려줘요.', '커플을 위한 앱. 하루에 한 번, 두 사람의 휴대폰이 말해요. 지금.'],
    all: '먼저 앱을 통째로 써 보기',
    look: ['우리 뽀뽀는 어떤 소리일까?', '우리 포옹은 어떤 소리일까?', '우리가 손잡으면 어떤 소리일까?'], title: ['뽀뽀로 노래를 써요.', '포옹으로 노래를 써요.', '손잡고 노래를 써요.'], lead: '하루에 한 번, 아무도 모르는 시간에 두 사람의 휴대폰이 말해요. 지금이에요. 휴대폰 하나에 엄지를 하나씩 올리면, 한 사람이 뗄 때까지 노래가 흘러요. 내일은 멈춘 데서 이어지고, 한 달이면 한 곡이 돼요.', go: '우리 것 듣기', hear: '소리 듣기', off: '소리 끄기',
  },
  zh: {
    what: ['给情侣的 App。每天一次，手机会告诉你们俩，什么时候该亲一个。', '给情侣的 App。每天一次，手机会告诉你们俩，什么时候该抱一个。', '给情侣的 App。每天一次，你们俩的手机会说：就现在。'],
    all: '先把整个 App 试一遍',
    look: ['你们的吻，是什么声音？', '你们的拥抱，是什么声音？', '你们牵手，是什么声音？'], title: ['用吻，写一首歌。', '用拥抱，写一首歌。', '牵着手，写一首歌。'], lead: '每天一次，在谁也不知道的时间，你们俩的手机会同时说：就现在。同一部手机，一人一个大拇指，有人松手才会停。明天从停下的地方接着弹。一个月，就是一整首歌。', go: '听听你们的', hear: '打开声音', off: '关掉声音',
  },
  fr: {
    what: ['L’appli des couples. Une fois par jour, vos deux téléphones vous disent quand vous embrasser.', 'L’appli des couples. Une fois par jour, vos deux téléphones vous disent quand vous serrer fort.', 'L’appli des couples. Une fois par jour, vos deux téléphones disent : maintenant.'],
    all: 'Ou essayer toute l’appli d’abord',
    look: ['Quel son fait votre baiser ?', 'Quel son fait votre câlin ?', 'Quel son ça fait, main dans la main ?'], title: ['Écrivez une chanson à coups de baisers.', 'Écrivez une chanson à coups de câlins.', 'Écrivez une chanson main dans la main.'], lead: 'Une fois par jour, à une heure que personne ne connaît, vos deux téléphones disent : maintenant. Un pouce chacun sur le même téléphone, et ça joue jusqu’à ce que l’un de vous lâche. Demain, ça reprend là. En un mois, ça fait une chanson entière.', go: 'Écouter la vôtre', hear: 'Avec le son', off: 'Couper le son',
  },
  it: {
    what: ['L’app per le coppie. Una volta al giorno, i vostri due telefoni vi dicono quando baciarvi.', 'L’app per le coppie. Una volta al giorno, i vostri due telefoni vi dicono quando abbracciarvi.', 'L’app per le coppie. Una volta al giorno, i vostri due telefoni dicono: adesso.'],
    all: 'O provare prima tutta l’app',
    look: ['Che suono fa il vostro bacio?', 'Che suono fa il vostro abbraccio?', 'Che suono fa darsi la mano?'], title: ['Scrivete una canzone a forza di baci.', 'Scrivete una canzone a forza di abbracci.', 'Scrivete una canzone mano nella mano.'], lead: 'Una volta al giorno, a un’ora che nessuno sa, i vostri due telefoni dicono: adesso. Un pollice a testa sullo stesso telefono, e suona finché uno dei due non stacca. Domani riprende da lì. In un mese è una canzone intera.', go: 'Ascolta la vostra', hear: 'Ascolta questo', off: 'Togli l’audio',
  },
  de: {
    what: ['Die App für Paare. Einmal am Tag sagen euch beide Handys, wann ihr euch küsst.', 'Die App für Paare. Einmal am Tag sagen euch beide Handys, wann ihr euch umarmt.', 'Die App für Paare. Einmal am Tag sagen eure beiden Handys: jetzt.'],
    all: 'Oder erst die ganze App ausprobieren',
    look: ['Wie klingt euer Kuss?', 'Wie klingt eure Umarmung?', 'Wie klingt Händchenhalten?'], title: ['Küsst euch ein Lied.', 'Umarmt euch ein Lied.', 'Schreibt ein Lied, Hand in Hand.'], lead: 'Einmal am Tag, zu einer Uhrzeit, die niemand kennt, sagen eure beiden Handys: jetzt. Je ein Daumen auf dasselbe Handy, und es spielt, bis jemand loslässt. Morgen geht es da weiter. Nach einem Monat ist es ein ganzes Lied.', go: 'Eures hören', hear: 'Mit Ton', off: 'Ton aus',
  },
  es: {
    what: ['La app para parejas. Una vez al día, vuestros dos móviles os dicen cuándo besaros.', 'La app para parejas. Una vez al día, vuestros dos móviles os dicen cuándo abrazaros.', 'La app para parejas. Una vez al día, vuestros dos móviles dicen: ahora.'],
    all: 'O probar antes toda la app',
    look: ['¿Cómo suena vuestro beso?', '¿Cómo suena vuestro abrazo?', '¿Cómo suena ir de la mano?'], title: ['Escribid una canción a besos.', 'Escribid una canción a abrazos.', 'Escribid una canción de la mano.'], lead: 'Una vez al día, a una hora que nadie sabe, vuestros dos móviles dicen: ahora. Un pulgar cada uno en el mismo móvil, y suena hasta que alguien suelte. Mañana sigue desde ahí. En un mes es una canción entera.', go: 'Oír el vuestro', hear: 'Oír este', off: 'Quitar el sonido',
  },
  'es-MX': {
    what: ['La app para parejas. Una vez al día, sus dos celulares les dicen cuándo besarse.', 'La app para parejas. Una vez al día, sus dos celulares les dicen cuándo abrazarse.', 'La app para parejas. Una vez al día, sus dos celulares dicen: ahora.'],
    all: 'O probar primero toda la app',
    look: ['¿Cómo suena su beso?', '¿Cómo suena su abrazo?', '¿Cómo suena ir de la mano?'], title: ['Escriban una canción a besos.', 'Escriban una canción a abrazos.', 'Escriban una canción de la mano.'], lead: 'Una vez al día, a una hora que nadie sabe, sus dos celulares dicen: ahora. Un pulgar cada quien en el mismo celular, y suena hasta que alguien suelte. Mañana sigue desde ahí. En un mes es una canción completa.', go: 'Oír el suyo',
  },
  pt: {
    what: ['O app dos casais. Uma vez por dia, os dois celulares dizem a hora do beijo.', 'O app dos casais. Uma vez por dia, os dois celulares dizem a hora do abraço.', 'O app dos casais. Uma vez por dia, os dois celulares dizem: agora.'],
    all: 'Ou testar o app inteiro antes',
    look: ['Que som tem o beijo de vocês?', 'Que som tem o abraço de vocês?', 'Que som tem ficar de mãos dadas?'], title: ['Escrevam uma música se beijando.', 'Escrevam uma música se abraçando.', 'Escrevam uma música de mãos dadas.'], lead: 'Uma vez por dia, numa hora que ninguém sabe, os dois celulares dizem: agora. Um polegar de cada no mesmo celular, e toca até alguém soltar. Amanhã continua dali. Em um mês é uma música inteira.', go: 'Ouvir o de vocês', hear: 'Ouvir este', off: 'Tirar o som',
  },
  'pt-PT': {
    what: ['A app dos casais. Uma vez por dia, os vossos dois telemóveis dizem a hora do beijo.', 'A app dos casais. Uma vez por dia, os vossos dois telemóveis dizem a hora do abraço.', 'A app dos casais. Uma vez por dia, os vossos dois telemóveis dizem: agora.'],
    all: 'Ou experimentar primeiro a app toda',
    look: ['Que som tem o vosso beijo?', 'Que som tem o vosso abraço?', 'Que som tem dar as mãos?'], title: ['Escrevam uma canção aos beijos.', 'Escrevam uma canção aos abraços.', 'Escrevam uma canção de mãos dadas.'], lead: 'Uma vez por dia, a uma hora que ninguém sabe, os vossos dois telemóveis dizem: agora. Um polegar de cada no mesmo telemóvel, e toca até alguém largar. Amanhã continua daí. Num mês é uma canção inteira.', go: 'Ouvir o vosso',
  },
};
export default t;
