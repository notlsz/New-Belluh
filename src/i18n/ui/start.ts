// The first cards someone is dealt after signing up (src/pages/Onboarding.tsx): how they met, day 1, a name, one line.
// The rest of what those cards say is in onboarding.ts and deck.ts.
import type { UiTable } from '../ui';

const en = {
  headline: 'You found each other. Now keep it.', met: 'How did you two meet?',
  ways: { app: 'On an app', friends: 'Through friends', school: 'At school or work', out: 'Out in the world', other: 'It’s a long story' },
  one: 'The day you matched, or the day you met. Your call.', skip: 'Skip', line: 'One small thing {name} did lately.', lineNoName: 'One small thing they did lately.', step: '{n} of {total}',
};
const start: UiTable<typeof en> = {
  en,
  ja: {
    headline: 'ふたりは出会えた。あとは、大切にするだけ。', met: 'ふたりの出会いは？', ways: { app: 'アプリで', friends: '友だちの紹介で', school: '学校や職場で', out: '街のどこかで', other: '話すと長くなる' },
    one: 'マッチした日でも、初めて会った日でも。ふたりで決めて。', skip: 'スキップ', line: '最近、{name}さんがしてくれた小さなこと。', lineNoName: '最近、相手がしてくれた小さなこと。', step: '{total}枚中{n}枚目',
  },
  ko: {
    headline: '두 사람은 만났어요. 이제 지킬 차례예요.', met: '두 사람은 어떻게 만났나요?', ways: { app: '앱에서', friends: '친구 소개로', school: '학교나 직장에서', out: '밖에서 우연히', other: '이야기가 길어요' },
    one: '매칭된 날도, 처음 만난 날도 좋아요.', skip: '건너뛰기', line: '요즘 {name}님이 해 준 작은 일 하나.', lineNoName: '요즘 상대가 해 준 작은 일 하나.', step: '{total}장 중 {n}번째',
  },
  zh: {
    headline: '你们已经找到彼此。接下来，好好珍惜。', met: '你们是怎么认识的？', ways: { app: '在交友软件上', friends: '朋友介绍', school: '学校或公司', out: '在外面偶遇', other: '说来话长' },
    one: '配对那天，或者见面那天，你们说了算。', skip: '跳过', line: '{name}最近做的一件小事。', lineNoName: 'TA 最近做的一件小事。', step: '第 {n} 张，共 {total} 张',
  },
  fr: {
    headline: 'Vous vous êtes trouvés. Maintenant, gardez ça.', met: 'Comment vous êtes-vous rencontrés ?', ways: { app: 'Sur une appli', friends: 'Par des amis', school: 'À l’école ou au travail', out: 'Dehors, par hasard', other: 'C’est une longue histoire' },
    one: 'Le jour du match ou celui de la rencontre. À vous de voir.', skip: 'Passer', line: 'Une petite chose que {name} a faite récemment.', lineNoName: 'Une petite chose que l’autre a faite récemment.', step: '{n} sur {total}',
  },
  it: {
    headline: 'Vi siete trovati. Ora tenetevi stretti.', met: 'Come vi siete conosciuti?', ways: { app: 'Su un’app', friends: 'Tramite amici', school: 'A scuola o al lavoro', out: 'In giro, per caso', other: 'È una lunga storia' },
    one: 'Il giorno del match o quello dell’incontro. Decidete voi.', skip: 'Salta', line: 'Una piccola cosa che {name} ha fatto di recente.', lineNoName: 'Una piccola cosa che ha fatto di recente.', step: '{n} di {total}',
  },
  de: {
    headline: 'Ihr habt euch gefunden. Jetzt haltet es fest.', met: 'Wie habt ihr euch kennengelernt?', ways: { app: 'Über eine App', friends: 'Über Freunde', school: 'Schule oder Arbeit', out: 'Draußen, per Zufall', other: 'Lange Geschichte' },
    one: 'Der Tag des Matches oder der des Treffens. Ihr entscheidet.', skip: 'Überspringen', line: 'Eine Kleinigkeit, die {name} neulich gemacht hat.', lineNoName: 'Eine Kleinigkeit, die dein Lieblingsmensch neulich gemacht hat.', step: '{n} von {total}',
  },
  es: {
    headline: 'Ya os habéis encontrado. Ahora, cuidadlo.', met: '¿Cómo os conocisteis?', ways: { app: 'En una app', friends: 'Por amigos', school: 'En clase o en el trabajo', out: 'Por ahí, de casualidad', other: 'Es una larga historia' },
    one: 'El día del match o el día que os visteis. Vosotros decidís.', skip: 'Saltar', line: 'Un detalle que {name} ha tenido hace poco.', lineNoName: 'Un detalle que ha tenido hace poco.', step: '{n} de {total}',
  },
  pt: {
    headline: 'Vocês se encontraram. Agora é cuidar.', met: 'Como vocês se conheceram?', ways: { app: 'Num app', friends: 'Por amigos', school: 'Na escola ou no trabalho', out: 'Por aí, por acaso', other: 'É uma longa história' },
    one: 'O dia do match ou o dia em que se viram. Vocês decidem.', skip: 'Pular', line: 'Uma coisinha que {name} fez esses dias.', lineNoName: 'Uma coisinha que a pessoa fez esses dias.', step: '{n} de {total}',
  },
  'es-MX': {
    headline: 'Ya se encontraron. Ahora, cuídenlo.', met: '¿Cómo se conocieron?', ways: { app: 'En una app', friends: 'Por amigos', school: 'En la escuela o el trabajo', out: 'Por ahí, de casualidad', other: 'Es una larga historia' },
    one: 'El día del match o el día que se vieron. Ustedes deciden.', line: 'Un detalle que {name} tuvo hace poco.', lineNoName: 'Un detalle que tuvo hace poco.',
  },
  'pt-PT': {
    headline: 'Encontraram-se. Agora é cuidar.', met: 'Como se conheceram?', ways: { app: 'Numa app', friends: 'Por amigos', school: 'Na escola ou no trabalho', out: 'Por aí, por acaso', other: 'É uma longa história' },
    skip: 'Saltar', line: 'Uma coisinha que {name} fez há pouco.', lineNoName: 'Uma coisinha que a pessoa fez há pouco.',
  },
};
export default start;
