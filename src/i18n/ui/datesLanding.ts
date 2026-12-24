// The landing page's first promise, and the card that keeps it: three evenings the way Bella would plan them where the
// reader lives. The first is a night out, the second stays in, the third costs nothing. {name} is the partner in the
// sample couple (src/i18n/*.ts, common.partner). Places are described, never a business's name.
import type { UiTable } from '../ui';

interface Sample { title: string; how: string; why: string; ask: string; stops: { n: string; k: string; e: string }[] }
const en = {
  title1: 'A date every week.', title2: 'Neither of you planned it.',
  sub: 'Bella reads what you two share, finds a real place that’s open that night, and asks you both. Two yeses, and it’s on.',
  far: 'Two cities? One evening, in both.',
  cta: 'Plan our first date', note: 'We plan your first two for free.', done: 'That’s all either of you had to do.', again: 'See another evening',
  evenings: [
    { title: 'Ramen, then the last bookshop open', how: 'Two seats at the counter, then find each other a book.', why: 'You both wrote about rainy nights this week.', ask: 'What did you almost tell me this year?', stops: [{ n: 'The ramen counter on Valencia', k: 'Ramen', e: '🍜' }, { n: 'The bookshop on the corner', k: 'Bookshop', e: '📚' }] },
    { title: 'Dumplings by hand, phones in a drawer', how: 'One fold, one story each, until the flour runs out.', why: '{name} has brought up his grandmother’s kitchen three times since October.', ask: 'Which meal from when you were small do you still miss?', stops: [] },
    { title: 'Sunset from the very top', how: 'One thermos. Walk up, sit down, say nothing until it’s gone.', why: 'Your three best days this year were all outdoors.', ask: 'Where would you live if nobody else got a say?', stops: [{ n: 'The hill behind the park', k: 'Viewpoint', e: '🌇' }] },
  ] as Sample[],
};
const datesLanding: UiTable<typeof en> = {
  en,
  ja: {
    title1: '毎週のデート。', title2: '考えるのは、Bella。',
    sub: 'ふたりが共有したことを読んで、その夜に本当に開いているお店を見つけて、ふたりに聞きます。ふたりが「行く」と言えば、決まり。',
    far: '離れて暮らしていても。ひとつの夜を、ふたつの街で。',
    cta: '最初のデートを考えてもらう', note: '最初の2回は、プランづくりが無料です。', done: 'ふたりがしたのは、これだけ。', again: '別の夜を見る',
    evenings: [
      { title: '居酒屋のカウンター、そのあと夜の本屋', how: '並んで座って、そのあと、お互いに一冊ずつ選ぶ。', why: '今週、ふたりとも雨の夜のことを書いていました。', ask: '今年、言いかけてやめたことは？', stops: [{ n: '中目黒の小さな居酒屋', k: '居酒屋', e: '🍺' }, { n: '川沿いの本屋', k: '本屋', e: '📚' }] },
      { title: '餃子を包む夜。スマホは引き出しへ', how: 'ひとつ包むたびに、ひとつ話す。皮がなくなるまで。', why: '{name}さんは10月から3回、おばあちゃんの台所の話をしています。', ask: '子どものころのごはんで、いちばん恋しいのは？', stops: [] },
      { title: '夕日を見に、丘のいちばん上まで', how: '水筒をひとつ持って登って、沈みきるまで黙って見る。', why: '今年の「いい日」は、3日とも外でした。', ask: '誰にも遠慮しなくていいなら、どこに住みたい？', stops: [{ n: '公園の裏の丘', k: '見晴らしのいい場所', e: '🌇' }] },
    ],
  },
  ko: {
    title1: '매주 데이트.', title2: '계획은 벨라가 해요.',
    sub: '두 사람이 나눈 글을 읽고, 그날 밤 진짜로 문 연 곳을 찾아, 둘에게 물어봐요. 둘 다 좋다고 하면 확정이에요.',
    far: '떨어져 있어도 괜찮아요. 두 도시에서, 같은 저녁을.',
    cta: '첫 데이트 부탁하기', note: '처음 두 번은 무료로 계획해 드려요.', done: '두 사람이 한 건 이게 다예요.', again: '다른 저녁 보기',
    evenings: [
      { title: '성수동 국숫집, 그다음 늦게까지 여는 책방', how: '바 자리에 나란히 앉았다가, 서로에게 책 한 권씩 골라 주기.', why: '이번 주에 둘 다 비 오는 밤 이야기를 썼어요.', ask: '올해 나한테 말하려다 만 거 있어?', stops: [{ n: '성수동 칼국숫집', k: '칼국수', e: '🍜' }, { n: '골목 끝 책방', k: '책방', e: '📚' }] },
      { title: '만두 빚는 밤, 휴대폰은 서랍에', how: '하나 빚을 때마다 이야기 하나씩, 만두피가 떨어질 때까지.', why: '{name}님이 10월부터 할머니 부엌 이야기를 세 번 했어요.', ask: '어릴 때 먹던 것 중에 제일 그리운 건 뭐야?', stops: [] },
      { title: '노을 보러 언덕 꼭대기까지', how: '보온병 하나 들고 올라가서, 해가 다 질 때까지 말없이 앉아 있기.', why: '올해 가장 좋았다고 쓴 날 셋이 모두 밖이었어요.', ask: '아무 눈치 안 봐도 된다면 어디 살고 싶어?', stops: [{ n: '공원 뒤 언덕', k: '전망 좋은 곳', e: '🌇' }] },
    ],
  },
  zh: {
    title1: '每周一次约会。', title2: '谁都不用安排。',
    sub: 'Bella 读你们俩分享的内容，找到那晚真的开着的地方，再问你们俩。两个人都说去，就定了。',
    far: '住在两座城市？同一个晚上，两边一起过。',
    cta: '安排第一次约会', note: '前两次，免费为你们安排。', done: '你们俩要做的，就这些。', again: '看看别的晚上',
    evenings: [
      { title: '一碗面，再去还亮着灯的书店', how: '并排坐在吧台吃面，然后给对方挑一本书。', why: '这周你们俩都写到了下雨的晚上。', ask: '今年有什么话，你差点就跟我说了？', stops: [{ n: '安福路的小面馆', k: '面馆', e: '🍜' }, { n: '转角的书店', k: '书店', e: '📚' }] },
      { title: '一起包饺子，手机放抽屉', how: '包一个，讲一件事，包到皮用完。', why: '{name}从十月起提了三次外婆的厨房。', ask: '小时候的哪顿饭，你到现在还想？', stops: [] },
      { title: '去最高的地方看日落', how: '带一壶热茶，坐到太阳完全下去，谁也别说话。', why: '今年你们写下的三个好日子，都在户外。', ask: '要是不用管任何人，你想住在哪儿？', stops: [{ n: '公园后面的小山', k: '观景点', e: '🌇' }] },
    ],
  },
  fr: {
    title1: 'Une sortie chaque semaine.', title2: 'Aucun de vous ne l’a prévue.',
    sub: 'Bella lit ce que vous partagez tous les deux, trouve un vrai endroit ouvert ce soir-là, et vous demande à chacun. Deux oui, et c’est dit.',
    far: 'Dans deux villes ? Une seule soirée, des deux côtés.',
    cta: 'Prévoir notre première sortie', note: 'On organise les deux premières gratuitement.', done: 'Vous n’avez rien eu d’autre à faire.', again: 'Voir une autre soirée',
    evenings: [
      { title: 'Un bar à vins, puis la librairie encore ouverte', how: 'Deux places au comptoir, puis chacun choisit un livre pour l’autre.', why: 'Cette semaine, vous avez tous les deux écrit sur les soirs de pluie.', ask: 'Qu’est-ce que tu as failli me dire cette année ?', stops: [{ n: 'Le bar à vins de la rue Oberkampf', k: 'Bar à vins', e: '🍷' }, { n: 'La librairie du coin', k: 'Librairie', e: '📚' }] },
      { title: 'Des raviolis à quatre mains, les téléphones au tiroir', how: 'Un pli, une histoire chacun, jusqu’au bout de la farine.', why: 'Depuis octobre, {name} a parlé trois fois de la cuisine de sa grand-mère.', ask: 'Quel plat de ton enfance te manque encore ?', stops: [] },
      { title: 'Le coucher du soleil, tout en haut', how: 'Un thermos. Vous montez, vous vous asseyez, et pas un mot jusqu’à la dernière lumière.', why: 'Vos trois meilleurs jours de l’année, vous les avez passés dehors.', ask: 'Où vivrais-tu si personne n’avait son mot à dire ?', stops: [{ n: 'La butte derrière le parc', k: 'Point de vue', e: '🌇' }] },
    ],
  },
  it: {
    title1: 'Un’uscita ogni settimana.', title2: 'Nessuno dei due l’ha organizzata.',
    sub: 'Bella legge quello che condividete, trova un posto vero aperto quella sera e lo chiede a tutti e due. Due sì, ed è deciso.',
    far: 'In due città? Una sola serata, da tutte e due le parti.',
    cta: 'Organizza la nostra prima uscita', note: 'Le prime due le organizziamo gratis.', done: 'Non avete dovuto fare altro.', again: 'Vedi un’altra serata',
    evenings: [
      { title: 'Un calice al banco, poi la libreria ancora aperta', how: 'Due posti al banco, poi ognuno sceglie un libro per l’altro.', why: 'Questa settimana avete scritto tutti e due delle sere di pioggia.', ask: 'Cosa stavi per dirmi quest’anno, e poi no?', stops: [{ n: 'L’enoteca di Trastevere', k: 'Enoteca', e: '🍷' }, { n: 'La libreria all’angolo', k: 'Libreria', e: '📚' }] },
      { title: 'Ravioli fatti in casa, telefoni nel cassetto', how: 'Un raviolo, una storia a testa, finché finisce la farina.', why: 'Da ottobre {name} ha parlato tre volte della cucina di sua nonna.', ask: 'Quale piatto della tua infanzia ti manca ancora?', stops: [] },
      { title: 'Il tramonto dal punto più alto', how: 'Un thermos. Salite, vi sedete, e nemmeno una parola finché c’è luce.', why: 'I vostri tre giorni più belli dell’anno erano tutti all’aperto.', ask: 'Dove vivresti se non dovessi chiedere a nessuno?', stops: [{ n: 'La collina dietro il parco', k: 'Belvedere', e: '🌇' }] },
    ],
  },
  de: {
    title1: 'Jede Woche ein Date.', title2: 'Geplant hat es keiner von euch.',
    sub: 'Bella liest, was ihr beide teilt, findet einen echten Ort, der an dem Abend offen hat, und fragt euch beide. Zwei Ja, und es steht.',
    far: 'In zwei Städten? Ein Abend, auf beiden Seiten.',
    cta: 'Unser erstes Date planen', note: 'Die ersten zwei planen wir euch gratis.', done: 'Mehr musste keiner von euch tun.', again: 'Einen anderen Abend zeigen',
    evenings: [
      { title: 'Ramen, dann der letzte offene Buchladen', how: 'Zwei Plätze am Tresen, danach sucht ihr euch gegenseitig ein Buch aus.', why: 'Ihr habt diese Woche beide über Regenabende geschrieben.', ask: 'Was hättest du mir dieses Jahr fast gesagt?', stops: [{ n: 'Der Ramen-Tresen in Neukölln', k: 'Ramen', e: '🍜' }, { n: 'Der Buchladen an der Ecke', k: 'Buchladen', e: '📚' }] },
      { title: 'Maultaschen falten, Handys in die Schublade', how: 'Eine Tasche, eine Geschichte, bis der Teig alle ist.', why: '{name} hat seit Oktober dreimal von Omas Küche erzählt.', ask: 'Welches Essen aus deiner Kindheit fehlt dir noch?', stops: [] },
      { title: 'Sonnenuntergang von ganz oben', how: 'Eine Thermoskanne. Hochlaufen, hinsetzen, kein Wort, bis sie weg ist.', why: 'Eure drei besten Tage dieses Jahr waren alle draußen.', ask: 'Wo würdest du wohnen, wenn niemand mitreden dürfte?', stops: [{ n: 'Der Hügel hinterm Park', k: 'Aussicht', e: '🌇' }] },
    ],
  },
  es: {
    title1: 'Una cita cada semana.', title2: 'Ninguno la ha planeado.',
    sub: 'Bella lee lo que compartís, encuentra un sitio de verdad que abre esa noche y os pregunta a los dos. Dos síes, y hecho.',
    far: '¿En dos ciudades? Una sola noche, en las dos.',
    cta: 'Planear nuestra primera cita', note: 'Las dos primeras las planeamos gratis.', done: 'No habéis tenido que hacer nada más.', again: 'Ver otra noche',
    evenings: [
      { title: 'Tapas en la barra y la librería que cierra tarde', how: 'Dos sitios en la barra y luego cada uno elige un libro para el otro.', why: 'Esta semana los dos habéis escrito sobre noches de lluvia.', ask: '¿Qué estuviste a punto de decirme este año?', stops: [{ n: 'La taberna de La Latina', k: 'Tapas', e: '🥘' }, { n: 'La librería de la esquina', k: 'Librería', e: '📚' }] },
      { title: 'Croquetas a cuatro manos y los móviles en un cajón', how: 'Una croqueta, una historia cada uno, hasta que se acabe la masa.', why: 'Desde octubre, {name} ha hablado tres veces de la cocina de su abuela.', ask: '¿Qué plato de tu infancia echas de menos?', stops: [] },
      { title: 'El atardecer desde lo más alto', how: 'Un termo. Subís, os sentáis y ni una palabra hasta que se vaya.', why: 'Vuestros tres mejores días del año fueron al aire libre.', ask: '¿Dónde vivirías si nadie más opinara?', stops: [{ n: 'El cerro detrás del parque', k: 'Mirador', e: '🌇' }] },
    ],
  },
  pt: {
    title1: 'Um encontro toda semana.', title2: 'Nenhum dos dois planejou.',
    sub: 'A Bella lê o que vocês compartilham, acha um lugar de verdade aberto naquela noite e pergunta pros dois. Dois sins, e tá fechado.',
    far: 'Em duas cidades? Uma noite só, nas duas.',
    cta: 'Planejar nosso primeiro encontro', note: 'Os dois primeiros a gente planeja de graça.', done: 'Foi só isso que vocês fizeram.', again: 'Ver outra noite',
    evenings: [
      { title: 'Boteco no balcão, depois a livraria que fecha tarde', how: 'Dois lugares no balcão e depois cada um escolhe um livro pro outro.', why: 'Essa semana vocês dois escreveram sobre noites de chuva.', ask: 'O que você quase me contou este ano?', stops: [{ n: 'O boteco da Vila Madalena', k: 'Boteco', e: '🍺' }, { n: 'A livraria da esquina', k: 'Livraria', e: '📚' }] },
      { title: 'Pastel feito em casa, celular na gaveta', how: 'Um pastel, uma história de cada um, até acabar a massa.', why: 'Desde outubro, {name} falou três vezes da cozinha da avó.', ask: 'Que comida da sua infância ainda faz falta?', stops: [] },
      { title: 'O pôr do sol lá do alto', how: 'Uma garrafa térmica. Vocês sobem, sentam, e nenhuma palavra até ele sumir.', why: 'Os três melhores dias de vocês este ano foram ao ar livre.', ask: 'Onde você moraria se ninguém mais desse palpite?', stops: [{ n: 'O morro atrás do parque', k: 'Mirante', e: '🌇' }] },
    ],
  },
  'es-MX': {
    title2: 'Ninguno la planeó.',
    sub: 'Bella lee lo que comparten los dos, encuentra un lugar de verdad que abre esa noche y les pregunta a ambos. Dos síes, y ya quedó.',
    note: 'Las dos primeras las planeamos gratis.', done: 'No tuvieron que hacer nada más.',
    evenings: [
      { title: 'Tacos en la barra y la librería que cierra tarde', how: 'Dos lugares en la barra y luego cada quien elige un libro para el otro.', why: 'Esta semana los dos escribieron sobre noches de lluvia.', ask: '¿Qué estuviste a punto de decirme este año?', stops: [{ n: 'La taquería de la Roma', k: 'Tacos', e: '🌮' }, { n: 'La librería de la esquina', k: 'Librería', e: '📚' }] },
      { title: 'Tamales a cuatro manos y los celulares en un cajón', how: 'Un tamal, una historia cada quien, hasta que se acabe la masa.', why: 'Desde octubre, {name} ha hablado tres veces de la cocina de su abuela.', ask: '¿Qué platillo de tu infancia extrañas?', stops: [] },
      { title: 'El atardecer desde lo más alto', how: 'Un termo. Suben, se sientan y ni una palabra hasta que se vaya.', why: 'Sus tres mejores días del año fueron al aire libre.', ask: '¿Dónde vivirías si nadie más opinara?', stops: [{ n: 'El cerro detrás del parque', k: 'Mirador', e: '🌇' }] },
    ],
  },
  'pt-PT': {
    title1: 'Um encontro todas as semanas.', title2: 'Nenhum dos dois o planeou.',
    sub: 'A Bella lê o que os dois partilham, encontra um sítio a sério aberto nessa noite e pergunta aos dois. Dois sins, e está combinado.',
    far: 'Em duas cidades? Uma só noite, nas duas.',
    cta: 'Planear o nosso primeiro encontro', note: 'Os dois primeiros planeamos nós, grátis.', done: 'Não tiveram de fazer mais nada.',
    evenings: [
      { title: 'Petiscos ao balcão, depois a livraria que fecha tarde', how: 'Dois lugares ao balcão e depois cada um escolhe um livro para o outro.', why: 'Esta semana escreveram os dois sobre noites de chuva.', ask: 'O que é que quase me disseste este ano?', stops: [{ n: 'A tasca de Campo de Ourique', k: 'Petiscos', e: '🥘' }, { n: 'A livraria da esquina', k: 'Livraria', e: '📚' }] },
      { title: 'Rissóis feitos a dois, telemóveis na gaveta', how: 'Um rissol, uma história de cada um, até acabar a massa.', why: 'Desde outubro, o {name} falou três vezes da cozinha da avó.', ask: 'De que prato da tua infância ainda tens saudades?', stops: [] },
      { title: 'O pôr do sol lá do alto', how: 'Um termo. Sobem, sentam-se, e nem uma palavra até ele desaparecer.', why: 'Os vossos três melhores dias do ano foram ao ar livre.', ask: 'Onde viverias se mais ninguém tivesse uma palavra a dizer?', stops: [{ n: 'A colina atrás do parque', k: 'Miradouro', e: '🌇' }] },
    ],
  },
};
export default datesLanding;
