// Don't say it on the front page (docs/dont-say-it.md): what it is, somebody slipping three times, and the two nights it was made for. {x} is the word,
// blacked out: the page can't say it either. Whose turn it is of the two nights is decided by the calendar (src/boot/head.ts).
import type { UiTable } from '../ui';

const en = {
  title: 'Don’t say it.', lead: 'One word a day that nobody can say. Slip in front of the one you love, and you owe them a kiss. Over at midnight.', go: 'Show me the word',
  says: ['“I’m {x}.”', '“No, really, I’m {x}.”', '“Everything is {x}!”'],
  eve: 'On New Year’s Eve, nobody says “year” until midnight.', eveB: 'The whole party scans one code. Slip, and you owe the room a song. At midnight, everybody shouts it.', eveGo: 'Set our table',
  love: 'On February 14, you can’t say “love”.', loveB: 'Show it instead.', loveGo: 'Play with someone',
};
const t: UiTable<typeof en> = {
  en,
  ja: {
    title: '言ったら負け。', lead: '毎日ひとつ、誰も言ってはいけない言葉。好きな人の前で口がすべったら、キス1回。0時まで。', go: '言葉を見る', says: ['「{x}」', '「ほんとに、{x}」', '「だから、{x}だってば」'],
    eve: '大晦日は、0時まで「年」が言えない。', eveB: '今年も、来年も、年越しそばも。コードを読みとったら、もう参加。言ったら1曲。0時になったら、みんなで思いっきり。', eveGo: '大晦日の席をつくる',
    love: '2月14日は、「チョコ」が言えない日。', loveB: 'だまって、渡す。', loveGo: '誰かと遊ぶ',
  },
  ko: {
    title: '말하면 진다.', lead: '하루에 하나, 아무도 하면 안 되는 말. 사랑하는 사람 앞에서 새어 나오면 뽀뽀 한 번. 자정까지예요.', go: '그 말 보기', says: ['“{x}.”', '“아니, 진짜 {x}.”', '“{x}라니까!”'],
    eve: '12월 31일엔, 자정까지 “새해”⁠를 말할 수 없어요.', eveB: '코드 하나만 찍으면 다 같이 시작. 말하면 노래 한 곡. 자정이 되면, 다 같이 외쳐요.', eveGo: '우리 테이블 만들기',
    love: '2월 14일엔 “초콜릿”⁠을 말할 수 없어요.', loveB: '말없이 건네요.', loveGo: '누구랑 할까?',
  },
  zh: {
    title: '谁说谁小狗。', lead: '每天一个词，谁都不许说。在喜欢的人面前说漏了嘴，就欠一个亲亲。零点为止。', go: '让我看看', says: ['“我{x}。”', '“真的{x}。”', '“都说了{x}！”'],
    eve: '跨年夜，零点以前谁都不许说“年”。', eveB: '扫一个码，全桌入局。说了就罚一首歌。零点一到，一起喊出来。', eveGo: '开我们这一桌',
    love: '2月14日，不许说“爱”。', loveB: '不说，用行动。', loveGo: '找个人一起玩',
  },
  fr: {
    title: 'Le premier qui le dit.', lead: 'Un mot par jour que personne ne doit dire. S’il t’échappe devant la personne que tu aimes, tu lui dois un bisou. Jusqu’à minuit.', go: 'Montre-moi le mot', says: ['« {x}. »', '« Non mais, {x}. »', '« Puisque je te dis : {x} ! »'],
    eve: 'Le 31 décembre, personne ne dit « année » avant minuit.', eveB: 'Toute la fête scanne un seul code. Le mot t’échappe ? Tu chantes. À minuit, tout le monde le crie.', eveGo: 'Préparer notre table',
    love: 'Le 14 février, interdit de dire « je t’aime ».', loveB: 'Montre-le.', loveGo: 'Jouer à deux',
  },
  it: {
    title: 'Chi lo dice, paga.', lead: 'Una parola al giorno che nessuno può dire. Se ti scappa davanti a chi ami, gli devi un bacio. Fino a mezzanotte.', go: 'Fammi vedere', says: ['«{x}.»', '«No, davvero, {x}.»', '«Ho detto {x}!»'],
    eve: 'Il 31 dicembre nessuno dice «anno» prima di mezzanotte.', eveB: 'Tutta la festa inquadra un solo codice. Ti scappa? Canti. A mezzanotte, tutti lo urlano.', eveGo: 'Prepara il nostro tavolo',
    love: 'Il 14 febbraio non si può dire «ti amo».', loveB: 'Fallo vedere.', loveGo: 'Gioca con qualcuno',
  },
  de: {
    title: 'Wer’s sagt, küsst.', lead: 'Jeden Tag ein Wort, das keiner sagen darf. Rutscht es dir vor deinem Lieblingsmenschen raus, kostet das einen Kuss. Bis Mitternacht.', go: 'Zeig mir das Wort', says: ['„{x}.“', '„Nee, wirklich, {x}.“', '„Ich hab gesagt: {x}!“'],
    eve: 'An Silvester sagt bis Mitternacht keiner „Jahr“.', eveB: 'Die ganze Party scannt einen Code. Rutscht’s raus, wird gesungen. Um Mitternacht rufen es alle.', eveGo: 'Unseren Tisch decken',
    love: 'Am 14. Februar darf keiner „ich liebe dich“ sagen.', loveB: 'Zeig’s.', loveGo: 'Mit jemandem spielen',
  },
  es: {
    title: 'Quien lo diga, paga.', lead: 'Una palabra al día que nadie puede decir. Si se te escapa delante de quien quieres, le debes un beso. Hasta medianoche.', go: 'Enséñamela', says: ['«{x}.»', '«Que no, de verdad, {x}.»', '«¡Que te digo que {x}!»'],
    eve: 'En Nochevieja, nadie dice «año» hasta medianoche.', eveB: 'Toda la fiesta escanea un código. ¿Se te escapa? Cantas. A las doce, lo gritan todos.', eveGo: 'Preparar nuestra mesa',
    love: 'El 14 de febrero no se puede decir «te quiero».', loveB: 'Demuéstralo.', loveGo: 'Jugar con alguien',
  },
  'es-MX': { title: 'El que lo diga, paga.', says: ['«{x}.»', '«No, en serio, {x}.»', '«¡Te digo que {x}!»'], eve: 'El 31 de diciembre nadie dice «año» hasta medianoche.', love: 'El 14 de febrero no se puede decir «te amo».' },
  pt: {
    title: 'Falou, perdeu.', lead: 'Uma palavra por dia que ninguém pode falar. Escapou na frente de quem você ama, você deve um beijo. Até a meia-noite.', go: 'Quero ver', says: ['“{x}.”', '“Não, sério, {x}.”', '“Já falei: {x}!”'],
    eve: 'No dia 31, ninguém fala “ano” até a meia-noite.', eveB: 'A festa inteira aponta para um código só. Escapou, canta. À meia-noite, todo mundo grita.', eveGo: 'Montar a nossa mesa',
    love: 'No Dia dos Namorados, não pode falar “eu te amo”.', loveB: 'Mostra.', loveGo: 'Jogar com alguém',
  },
  'pt-PT': {
    title: 'Disseste, perdeste.', lead: 'Uma palavra por dia que ninguém pode dizer. Se te escapar à frente de quem amas, deves-lhe um beijo. Até à meia-noite.', go: 'Mostra-me', says: ['“{x}.”', '“Não, a sério, {x}.”', '“Já disse: {x}!”'],
    eve: 'No dia 31, ninguém diz “ano” até à meia-noite.', eveB: 'A festa inteira lê um só código. Escapou-te, cantas. À meia-noite, toda a gente grita.', eveGo: 'Preparar a nossa mesa',
    love: 'A 14 de fevereiro, ninguém pode dizer “amo-te”.',
  },
};
export default t;
