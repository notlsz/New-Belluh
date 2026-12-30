// belluh.com/wedding: the book (docs/day.md, dayBook.ts), for the day most people first need it. Nobody is a bride or a groom, he or she. `pairs` are people who could be in that room, the
// two who've been together the longest first.
import type { UiTable } from '../ui';

const en = {
  docTitle: 'A wedding guest book that opens for the rest of your life', docLine: 'Every couple at your wedding writes you one line. It opens on the day you two get to where they are now. A code for the tables, a big screen for the room, and no app for anybody.',
  h1: 'Every couple at your wedding writes you one line.', sub: 'It opens on the day you two get to where they are now.', go: 'Make yours', easy: 'Your guests point a phone at a card. No app, no account.',
  old: 'Some of these you’ll read with gray hair.', oldB: 'Your grandparents have been together for 56 years? Theirs opens 56 years from now. Not a day sooner, and for nobody but you two.', oldLine: 'Let the other one sleep. Whatever it is, it can wait until there’s coffee.',
  room: 'Until two are left standing.', roomB: 'Put it on the big screen. Everybody gets up, the number climbs, and whoever it passes sits down. The last two have been together the longest. Ask them how.', pairs: 'Rosa & Joe|Helen & Ray|Mom & Dad|Priya & Omar|Tess & Will|Maya & Dan|Ana & Sofia|Kofi & June|Leo & Mia',
  day: 'And a line every morning.', dayB: 'Whoever isn’t ahead of you gets a morning. You wake up to one line a day, starting the day after.', dayLine: 'I still have your drill.',
  asks: 'Before you ask', q: [['Who can read them?', 'Only you two, and each one only from its day on.'], ['What if we can’t wait?', 'You can break every seal at once. It takes a week, so it’s never because of one long evening.'], ['What if Belluh isn’t there by then?', 'Then they open early. If Belluh ever closes, every seal breaks at least 60 days before, and you can save every line.'], ['Does it have to be a wedding?', 'No. A birthday, New Year’s Eve, or a message to your family tonight.']] as [string, string][],
};
export type WeddingWords = typeof en;
const wedding: UiTable<typeof en> = {
  en,
  ja: {
    docTitle: '一生かけて開いていく、結婚式の芳名帳', docLine: '結婚式に来てくれたふたりたちが、ひとことずつ。開くのは、おふたりがその人たちのいまの日数に追いついた日。テーブルのカードと、会場の大きな画面つき。アプリは要りません。',
    h1: '結婚式に来たふたりが、ひとことずつ書いてくれる。', sub: '開くのは、おふたりがその人たちのいまの日数に追いついた日。', go: 'つくってみる', easy: 'ゲストは、カードにスマホを向けるだけ。アプリも登録もいりません。',
    old: '白髪になってから読むものもあります。', oldB: 'おじいちゃんとおばあちゃんは、いっしょになって56年？そのひとことが開くのは、56年後。一日も早くは開かず、読めるのはおふたりだけです。', oldLine: '寝ているほうは、寝かせておくこと。たいていのことは、お茶のあとでいい。',
    room: '最後のふたりになるまで。', roomB: '会場の大きな画面に出します。全員が立ち、数字が上がり、越えられたら座る。最後まで立っているのが、いちばん長いふたり。秘訣を聞いてみてください。', pairs: '和子 & 茂|洋子 & 隆|お母さん & お父さん|由美 & 誠|美咲 & 健太|さくら & 蓮|葵 & 楓|結衣 & 大輝|陽菜 & 湊',
    day: 'そして毎朝、ひとつ。', dayB: 'まだ先を行っていない人には、朝をひとつ。式の翌日から、一日にひとつずつ開きます。', dayLine: 'あのドリル、まだ借りてる。',
    asks: '聞かれる前に', q: [['だれが読めますか？', 'おふたりだけ。それも、その日が来てからです。'], ['待てなくなったら？', '封をぜんぶ切ることもできます。ただし1週間かかるので、長い夜のはずみで、ということにはなりません。'], ['そのころBelluhがなくなっていたら？', '早めに開きます。もしBelluhを閉じることになったら、遅くとも60日前にすべての封を切り、ぜんぶ保存できるようにします。'], ['結婚式でなくてもいい？', 'もちろん。誕生日でも、大みそかでも、今夜の家族のグループでも。']],
  },
  ko: {
    docTitle: '평생에 걸쳐 열리는 결혼식 방명록', docLine: '결혼식에 온 커플마다 한 줄씩. 두 사람이 그 커플의 오늘을 따라잡는 날에 열려요. 테이블에 놓는 카드와 큰 화면도 함께. 앱은 필요 없어요.',
    h1: '결혼식에 온 커플마다 한 줄씩 써 줘요.', sub: '두 사람이 그 커플의 오늘을 따라잡는 날에 열려요.', go: '만들어 보기', easy: '하객은 카드에 휴대폰만 대면 돼요. 앱도, 가입도 없어요.',
    old: '어떤 건 흰머리가 나서야 읽어요.', oldB: '할머니 할아버지가 함께한 지 56년? 그 한 줄은 56년 뒤에 열려요. 하루도 먼저는 안 되고, 두 사람만 읽을 수 있어요.', oldLine: '자고 있으면 깨우지 마라. 웬만한 일은 커피 마시고 해도 늦지 않다.',
    room: '마지막 둘이 남을 때까지.', roomB: '큰 화면에 띄우세요. 모두 일어서고, 숫자가 올라가고, 지나간 사람은 앉아요. 끝까지 서 있는 두 사람이 제일 오래된 커플이에요. 비결을 물어보세요.', pairs: '순자 & 영수|영희 & 철수|엄마 & 아빠|수진 & 태호|지은 & 민준|서연 & 도윤|하은 & 지우|유나 & 현우|소희 & 준서',
    day: '그리고 아침마다 한 줄.', dayB: '앞서 있지 않은 사람에게는 아침을 하나씩. 결혼식 다음 날부터 하루에 한 줄씩 열려요.', dayLine: '네 드릴 아직 내가 갖고 있어.',
    asks: '물어보기 전에', q: [['누가 읽을 수 있어요?', '두 사람만요. 그것도 그날이 되어야 해요.'], ['못 기다리겠으면요?', '모든 봉인을 한 번에 뜯을 수 있어요. 일주일이 걸리니까, 긴 밤에 충동으로 그러는 일은 없어요.'], ['그때 Belluh가 없으면요?', '그럼 먼저 열려요. Belluh가 문을 닫게 되면 늦어도 60일 전에 모든 봉인을 풀고, 전부 저장할 수 있게 할게요.'], ['꼭 결혼식이어야 해요?', '아니요. 생일이든, 새해 전날이든, 오늘 밤 가족 단톡방이든.']],
  },
  zh: {
    docTitle: '一本用一辈子慢慢打开的婚礼签到册', docLine: '来参加婚礼的每一对，都给你们写一句话。等你们走到他们现在的天数，那天才会打开。桌上有卡片，现场有大屏幕，谁都不用装应用。',
    h1: '来参加婚礼的每一对，都给你们写一句话。', sub: '等你们走到他们现在的天数，那天才会打开。', go: '做一本', easy: '客人拿手机扫一下卡片就行，不用装应用，也不用注册。',
    old: '有些话，要等头发白了才读得到。', oldB: '爷爷奶奶在一起56年了？他们那句，56年后才打开。一天都不会早，也只有你们俩能看。', oldLine: '另一个睡着了，就别叫醒。天大的事，喝完早茶再说。',
    room: '直到只剩两个人站着。', roomB: '放到大屏幕上。所有人起立，数字往上走，超过谁，谁就坐下。最后还站着的，就是在一起最久的两个人。问问他们是怎么做到的。', pairs: '桂芳 & 国强|秀英 & 建华|妈妈 & 爸爸|晓丽 & 俊杰|雅婷 & 志明|子涵 & 浩然|思琪 & 若曦|雨欣 & 宇航|佳怡 & 梓轩',
    day: '每天早上，还有一句。', dayB: '还没走在你们前面的人，每人分到一个早晨。从婚礼第二天起，一天打开一句。', dayLine: '你的电钻还在我这儿。',
    asks: '你们可能想问', q: [['谁能看到？', '只有你们俩，而且要到那一天。'], ['等不及了怎么办？', '可以一次拆开所有封口。要等一个星期，所以不会因为哪个晚上睡不着就拆了。'], ['到那时候 Belluh 不在了呢？', '那就提前打开。如果 Belluh 有一天要关门，至少提前60天拆开所有封口，每一句都能保存下来。'], ['一定要是婚礼吗？', '不用。生日、跨年夜，或者今晚的家庭群都行。']],
  },
  fr: {
    docTitle: 'Le livre d’or de mariage qui s’ouvre toute la vie', docLine: 'Chaque couple invité vous écrit une ligne. Elle s’ouvre le jour où vous arrivez là où il en est. Un code pour les tables, un grand écran pour la salle, et aucune application.',
    h1: 'Chaque couple à votre mariage vous écrit une ligne.', sub: 'Elle s’ouvre le jour où vous arrivez là où il en est aujourd’hui.', go: 'Créer le vôtre', easy: 'Un téléphone pointé sur une carte suffit. Pas d’application, pas de compte.',
    old: 'Certaines, vous les lirez avec des cheveux gris.', oldB: 'Vos grands-parents sont ensemble depuis 56 ans ? La leur s’ouvre dans 56 ans. Pas un jour plus tôt, et pour personne d’autre que vous deux.', oldLine: 'Laissez dormir l’autre. Quoi que ce soit, ça peut attendre le café.',
    room: 'Jusqu’aux deux derniers debout.', roomB: 'Mettez-le sur grand écran. Tout le monde se lève, le nombre grimpe, et quand il vous dépasse, on s’assoit. Les deux derniers sont ensemble depuis le plus longtemps. Demandez-leur comment.', pairs: 'Josette & Marcel|Monique & Alain|Maman & Papa|Claire & Julien|Samira & Karim|Léa & Hugo|Chloé & Inès|Aya & Malik|Emma & Louis',
    day: 'Et une ligne chaque matin.', dayB: 'Pour qui n’a pas d’avance sur vous, un matin. Vous vous réveillez avec une ligne par jour, dès le lendemain.', dayLine: 'J’ai toujours ta perceuse.',
    asks: 'Avant que vous demandiez', q: [['Qui peut les lire ?', 'Vous deux, et chacune seulement à partir de son jour.'], ['Et si on ne tient plus ?', 'Vous pouvez briser tous les sceaux d’un coup. Il faut une semaine, alors ce n’est jamais à cause d’une longue soirée.'], ['Et si Belluh n’existe plus d’ici là ?', 'Alors elles s’ouvrent plus tôt. Si Belluh ferme un jour, tous les sceaux se brisent au moins 60 jours avant, et vous gardez chaque ligne.'], ['Faut-il que ce soit un mariage ?', 'Non. Un anniversaire, le réveillon, ou un message à la famille ce soir.']],
  },
  it: {
    docTitle: 'Il libro degli ospiti che si apre per tutta la vita', docLine: 'Ogni coppia al vostro matrimonio vi scrive una riga. Si apre il giorno in cui arrivate dove è lei adesso. Un codice per i tavoli, uno schermo per la sala, e nessuna app.',
    h1: 'Ogni coppia al vostro matrimonio vi scrive una riga.', sub: 'Si apre il giorno in cui arrivate dove è lei adesso.', go: 'Fate il vostro', easy: 'Basta puntare il telefono su un cartoncino. Niente app, niente account.',
    old: 'Alcune le leggerete con i capelli grigi.', oldB: 'I vostri nonni stanno insieme da 56 anni? La loro si apre tra 56 anni. Non un giorno prima, e per nessun altro che voi due.', oldLine: 'Chi dorme, lasciatelo dormire. Qualunque cosa sia, può aspettare il caffè.',
    room: 'Finché non ne restano in piedi due.', roomB: 'Mettetelo sullo schermo grande. Tutti si alzano, il numero sale, e chi viene superato si siede. Gli ultimi due stanno insieme da più tempo di tutti. Chiedete come si fa.', pairs: 'Rosa & Gino|Carla & Franco|Mamma & Papà|Elena & Paolo|Giulia & Marco|Sara & Luca|Marta & Chiara|Amina & Youssef|Sofia & Matteo',
    day: 'E una riga ogni mattina.', dayB: 'Chi non è più avanti di voi riceve una mattina. Vi svegliate con una riga al giorno, dal giorno dopo.', dayLine: 'Ho ancora il tuo trapano.',
    asks: 'Prima che lo chiediate', q: [['Chi può leggerle?', 'Solo voi due, e ognuna solo dal suo giorno in poi.'], ['E se non resistiamo?', 'Potete rompere tutti i sigilli in una volta. Ci vuole una settimana, così non succede mai per colpa di una serata lunga.'], ['E se per allora Belluh non c’è più?', 'Allora si aprono prima. Se mai Belluh chiuderà, tutti i sigilli si romperanno almeno 60 giorni prima, e potrete salvare ogni riga.'], ['Deve essere un matrimonio?', 'No. Un compleanno, Capodanno, o un messaggio alla famiglia stasera.']],
  },
  de: {
    docTitle: 'Das Gästebuch zur Hochzeit, das ein Leben lang aufgeht', docLine: 'Jedes Paar auf eurer Hochzeit schreibt euch eine Zeile. Sie geht an dem Tag auf, an dem ihr da seid, wo die beiden heute sind. Ein Code für die Tische, eine Leinwand für den Saal, und niemand braucht eine App.',
    h1: 'Jedes Paar auf eurer Hochzeit schreibt euch eine Zeile.', sub: 'Sie geht an dem Tag auf, an dem ihr da seid, wo die beiden heute sind.', go: 'Macht eures', easy: 'Handy auf eine Karte halten, das ist alles. Keine App, kein Konto.',
    old: 'Manche lest ihr erst mit grauen Haaren.', oldB: 'Eure Großeltern sind seit 56 Jahren zusammen? Ihre Zeile geht in 56 Jahren auf. Keinen Tag früher, und nur für euch zwei.', oldLine: 'Wer schläft, den weckt man nicht. Was es auch ist, es hat Zeit bis nach dem Kaffee.',
    room: 'Bis noch zwei stehen.', roomB: 'Auf die große Leinwand damit. Alle stehen auf, die Zahl steigt, und wen sie überholt, der setzt sich. Die letzten zwei sind am längsten zusammen. Fragt sie, wie.', pairs: 'Helga & Werner|Ursula & Dieter|Mama & Papa|Katrin & Jens|Aylin & Emre|Lena & Paul|Mia & Hannah|Amira & Noah|Clara & Ben',
    day: 'Und jeden Morgen eine Zeile.', dayB: 'Wer euch nicht voraus ist, bekommt einen Morgen. Ihr wacht mit einer Zeile am Tag auf, vom Tag danach an.', dayLine: 'Deine Bohrmaschine ist noch bei mir.',
    asks: 'Bevor ihr fragt', q: [['Wer kann sie lesen?', 'Nur ihr zwei, und jede erst ab ihrem Tag.'], ['Und wenn wir es nicht aushalten?', 'Ihr könnt alle Siegel auf einmal brechen. Das dauert eine Woche, also passiert es nie wegen eines langen Abends.'], ['Und wenn es Belluh bis dahin nicht mehr gibt?', 'Dann gehen sie früher auf. Falls Belluh je schließt, brechen alle Siegel mindestens 60 Tage vorher, und ihr könnt jede Zeile sichern.'], ['Muss es eine Hochzeit sein?', 'Nein. Ein Geburtstag, Silvester, oder heute Abend die Familiengruppe.']],
  },
  es: {
    docTitle: 'El libro de firmas de boda que se abre toda la vida', docLine: 'Cada pareja en vuestra boda os escribe una línea. Se abre el día en que llegáis a donde está ella ahora. Un código para las mesas, una pantalla para la sala y ninguna aplicación.',
    h1: 'Cada pareja en vuestra boda os escribe una línea.', sub: 'Se abre el día en que llegáis a donde está ella ahora.', go: 'Haced el vuestro', easy: 'Basta con apuntar el móvil a una tarjeta. Sin aplicación y sin cuenta.',
    old: 'Algunas las leeréis con canas.', oldB: '¿Vuestros abuelos llevan 56 años juntos? La suya se abre dentro de 56 años. Ni un día antes, y para nadie más que vosotros.', oldLine: 'Si duerme, silencio. Sea lo que sea, puede esperar al café.',
    room: 'Hasta que queden dos en pie.', roomB: 'Ponedlo en la pantalla grande. Todo el mundo se levanta, el número sube, y a quien pasa, se sienta. Los dos últimos son los que más tiempo llevan. Preguntadles cómo.', pairs: 'Carmen & Antonio|Pilar & Manolo|Mamá & Papá|Laura & Sergio|Fátima & Omar|Lucía & Pablo|Alba & Nerea|Marta & Iván|Julia & Hugo',
    day: 'Y una línea cada mañana.', dayB: 'Quien no os lleva ventaja recibe una mañana. Os despertáis con una línea al día, desde el día siguiente.', dayLine: 'Todavía tengo tu taladro.',
    asks: 'Antes de que preguntéis', q: [['¿Quién puede leerlas?', 'Solo vosotros dos, y cada una a partir de su día.'], ['¿Y si no aguantamos?', 'Podéis romper todos los sellos a la vez. Tarda una semana, así que nunca es culpa de una noche larga.'], ['¿Y si para entonces Belluh ya no existe?', 'Entonces se abren antes. Si Belluh cierra algún día, todos los sellos se romperán al menos 60 días antes, y podréis guardar cada línea.'], ['¿Tiene que ser una boda?', 'No. Un cumpleaños, Nochevieja, o un mensaje a la familia esta noche.']],
  },
  'es-MX': {
    docLine: 'Cada pareja en su boda les escribe una línea. Se abre el día en que llegan a donde está ella ahora. Un código para las mesas, una pantalla para el salón y ninguna app.', h1: 'Cada pareja en su boda les escribe una línea.', sub: 'Se abre el día en que llegan a donde está ella ahora.', go: 'Hagan el suyo', easy: 'Basta con apuntar el celular a una tarjeta. Sin app y sin cuenta.',
    old: 'Algunas las leerán con canas.', oldB: '¿Sus abuelos llevan 56 años juntos? La suya se abre dentro de 56 años. Ni un día antes, y para nadie más que ustedes.', roomB: 'Pónganlo en la pantalla grande. Todos se paran, el número sube, y a quien pasa, se sienta. Los dos últimos son los que llevan más tiempo. Pregúntenles cómo.', pairs: 'Lupita & Chuy|Socorro & Beto|Mamá & Papá|Paola & Memo|Ana & Toño|Fernanda & Diego|Valeria & Renata|Karla & Luis|Sofía & Emilio',
    dayB: 'Quien no les lleva ventaja recibe una mañana. Se despiertan con una línea al día, desde el día siguiente.', asks: 'Antes de que pregunten', q: [['¿Quién puede leerlas?', 'Solo ustedes dos, y cada una a partir de su día.'], ['¿Y si no aguantamos?', 'Pueden romper todos los sellos a la vez. Tarda una semana, así que nunca es culpa de una noche larga.'], ['¿Y si para entonces Belluh ya no existe?', 'Entonces se abren antes. Si Belluh cierra algún día, todos los sellos se romperán al menos 60 días antes, y podrán guardar cada línea.'], ['¿Tiene que ser una boda?', 'No. Un cumpleaños, Año Nuevo, o un mensaje a la familia esta noche.']],
  },
  pt: {
    docTitle: 'O livro de visitas de casamento que se abre a vida inteira', docLine: 'Cada casal no seu casamento escreve uma linha para vocês. Ela abre no dia em que vocês chegam onde ele está agora. Um código para as mesas, um telão para a festa e nenhum aplicativo.',
    h1: 'Cada casal no seu casamento escreve uma linha para vocês.', sub: 'Ela abre no dia em que vocês chegam onde ele está agora.', go: 'Fazer o de vocês', easy: 'Basta apontar o celular para um cartão. Sem aplicativo e sem conta.',
    old: 'Algumas vocês vão ler de cabelo branco.', oldB: 'Seus avós estão juntos há 56 anos? A linha deles abre daqui a 56 anos. Nem um dia antes, e só para vocês.', oldLine: 'Se estiver dormindo, deixe dormir. Seja o que for, pode esperar o café.',
    room: 'Até sobrarem dois em pé.', roomB: 'Ponham no telão. Todo mundo fica em pé, o número sobe, e quem ele ultrapassa senta. Os dois últimos estão juntos há mais tempo. Perguntem como.', pairs: 'Dona Cida & Seu Zé|Lourdes & Raimundo|Mãe & Pai|Juliana & Rafael|Tainá & Caio|Camila & Bruno|Bia & Duda|Larissa & Thiago|Ana & Gabriel',
    day: 'E uma linha toda manhã.', dayB: 'Quem não está na frente de vocês ganha uma manhã. Vocês acordam com uma linha por dia, a partir do dia seguinte.', dayLine: 'Sua furadeira ainda está comigo.',
    asks: 'Antes que perguntem', q: [['Quem pode ler?', 'Só vocês, e cada uma só a partir do dia dela.'], ['E se a gente não aguentar esperar?', 'Vocês podem romper todos os lacres de uma vez. Leva uma semana, então nunca é por causa de uma noite longa.'], ['E se até lá o Belluh não existir mais?', 'Aí elas abrem antes. Se um dia o Belluh fechar, todos os lacres se rompem pelo menos 60 dias antes, e vocês guardam cada linha.'], ['Precisa ser um casamento?', 'Não. Um aniversário, o Réveillon, ou uma mensagem para a família hoje à noite.']],
  },
  'pt-PT': {
    docLine: 'Cada casal no vosso casamento escreve-vos uma linha. Abre no dia em que chegam onde ele está agora. Um código para as mesas, um ecrã para a sala e nenhuma aplicação.', h1: 'Cada casal no vosso casamento escreve-vos uma linha.', sub: 'Abre no dia em que chegam onde ele está agora.', go: 'Façam o vosso', easy: 'Basta apontar o telemóvel a um cartão. Sem aplicação e sem conta.',
    old: 'Algumas vão lê-las de cabelo branco.', oldB: 'Os vossos avós estão juntos há 56 anos? A linha deles abre daqui a 56 anos. Nem um dia antes, e só para vocês.', oldLine: 'Se estiver a dormir, deixem dormir. Seja o que for, pode esperar pelo café.', room: 'Até ficarem dois de pé.', roomB: 'Ponham-no no ecrã grande. Toda a gente se levanta, o número sobe, e quem ele ultrapassa senta-se. Os dois últimos estão juntos há mais tempo. Perguntem-lhes como.', pairs: 'Fernanda & Joaquim|Lurdes & Américo|Mãe & Pai|Catarina & Nuno|Neuza & Edson|Inês & Tiago|Rita & Joana|Marta & Rui|Leonor & Duarte',
    day: 'E uma linha todas as manhãs.', dayB: 'Quem não vai à vossa frente recebe uma manhã. Acordam com uma linha por dia, a partir do dia seguinte.', dayLine: 'Ainda tenho o teu berbequim.', asks: 'Antes de perguntarem', q: [['Quem as pode ler?', 'Só vocês, e cada uma só a partir do seu dia.'], ['E se não aguentarmos esperar?', 'Podem quebrar todos os selos de uma vez. Demora uma semana, por isso nunca é por causa de uma noite longa.'], ['E se até lá o Belluh já não existir?', 'Então abrem mais cedo. Se um dia o Belluh fechar, todos os selos se quebram pelo menos 60 dias antes, e podem guardar cada linha.'], ['Tem de ser um casamento?', 'Não. Um aniversário, a passagem de ano, ou uma mensagem à família hoje à noite.']],
  },
};
export default wedding;
