// The words on one evening: the card at the top of Home, and the same card on the landing page. The evening's own words
// (its title, how it goes and why it suits them) come from Bella in the reader's language.
import type { UiTable } from '../ui';

const en = {
  imIn: 'I’m in', another: 'Another idea', notThis: 'Not this week', rather: 'What would you rather?', hints: { any: 'Surprise us', cheaper: 'Cheaper', closer: 'Closer', home: 'Stay in', new: 'Something new' }, noMore: 'That’s everything Bella has for this evening.',
  map: 'Map', walk: '{n} min on foot', unsure: 'Check their hours', cost: 'About {cost} for both of you', free: 'Free', atHome: 'At home', nearYou: 'You', theirTime: '{when} for {name}',
  waiting: 'Waiting for {name}', theyreIn: '{name} is in. Are you?', bothAsked: 'It’s on when you’re both in.', itsOn: 'It’s on',
  bookBella: 'Have Bella book it', book: 'Book a table', booked: 'We’ve booked it', bookedBy: '{name} booked the table', bookedByMe: 'You booked the table', bookedByBella: 'Bella booked your table', ref: 'ref {ref}', calling: 'Bella is on the phone with them', noTable: 'They couldn’t fit you in. Try online.',
  addCalendar: 'Add to calendar', askEachOther: 'Something to ask each other', cameUp: 'Something came up', credit: 'Places from OpenStreetMap',
  howWas: 'How was it?', loved: 'Loved it', fine: 'It was fine', notUs: 'Not for us', onlyBella: 'Only Bella sees this. It shapes the next one.', writeIt: 'Write a line about it',
};
const dateCard: UiTable<typeof en> = {
  en,
  ja: {
    imIn: '行く', another: '別の案', notThis: '今回はなし', rather: 'どんなのがいいですか？', hints: { any: 'おまかせ', cheaper: 'もっと手頃に', closer: 'もっと近くで', home: 'おうちで', new: '新しいこと' }, noMore: 'この日の案は、これで全部です。',
    map: '地図', walk: '徒歩{n}分', unsure: '営業時間を確認', cost: 'ふたりで{cost}くらい', free: '無料', atHome: 'おうちで', nearYou: 'あなた', theirTime: '{name}さんは{when}',
    waiting: '{name}さんの返事を待っています', theyreIn: '{name}さんは行くそうです。あなたは？', bothAsked: 'ふたりが「行く」と言ったら、決まりです。', itsOn: '決まり',
    bookBella: 'Bellaに予約してもらう', book: '席を予約する', booked: '予約しました', bookedBy: '{name}さんが予約しました', bookedByMe: 'あなたが予約しました', bookedByBella: 'Bellaが予約しました', ref: '予約番号 {ref}', calling: 'Bellaがお店に電話しています', noTable: '空きがないそうです。ネットで見てみましょう。',
    addCalendar: 'カレンダーに追加', askEachOther: 'お互いに聞いてみること', cameUp: '都合が悪くなった', credit: '場所の情報：OpenStreetMap',
    howWas: 'どうでしたか？', loved: '最高だった', fine: 'まあまあ', notUs: '合わなかった', onlyBella: '見えるのはBellaだけ。次のデートに生かします。', writeIt: 'ひとこと書く',
  },
  ko: {
    imIn: '갈래요', another: '다른 거', notThis: '이번엔 패스', rather: '어떤 게 좋아요?', hints: { any: '알아서 해 줘요', cheaper: '더 저렴하게', closer: '더 가까이', home: '집에서', new: '새로운 거' }, noMore: '이날을 위한 아이디어는 여기까지예요.',
    map: '지도', walk: '걸어서 {n}분', unsure: '영업시간 확인하기', cost: '둘이서 {cost} 정도', free: '무료', atHome: '집에서', nearYou: '나', theirTime: '{name}님은 {when}',
    waiting: '{name}님을 기다리고 있어요', theyreIn: '{name}님은 간대요. 어때요?', bothAsked: '둘 다 좋다고 하면 확정이에요.', itsOn: '정해졌어요',
    bookBella: '벨라에게 예약 맡기기', book: '자리 예약하기', booked: '예약했어요', bookedBy: '{name}님이 예약했어요', bookedByMe: '내가 예약했어요', bookedByBella: '벨라가 예약했어요', ref: '예약 번호 {ref}', calling: '벨라가 전화하고 있어요', noTable: '자리가 없대요. 온라인으로 찾아보세요.',
    addCalendar: '캘린더에 추가', askEachOther: '서로에게 물어볼 것', cameUp: '일이 생겼어요', credit: '장소 정보: OpenStreetMap',
    howWas: '어땠어요?', loved: '최고였어요', fine: '괜찮았어요', notUs: '우리랑 안 맞아요', onlyBella: '벨라만 봐요. 다음 데이트에 반영할게요.', writeIt: '한 줄 남기기',
  },
  zh: {
    imIn: '我去', another: '换一个', notThis: '这次算了', rather: '想要什么样的？', hints: { any: '你来定', cheaper: '便宜一点', closer: '近一点', home: '在家', new: '新鲜的' }, noMore: '这一晚的点子都在这儿了。',
    map: '地图', walk: '走路 {n} 分钟', unsure: '请先确认营业时间', cost: '两个人大约 {cost}', free: '免费', atHome: '在家', nearYou: '你', theirTime: '{name}那边是{when}',
    waiting: '等{name}回复', theyreIn: '{name}说去。你呢？', bothAsked: '两个人都说去，就定了。', itsOn: '定了',
    bookBella: '让 Bella 去订', book: '订位', booked: '我们订好了', bookedBy: '{name}订好位了', bookedByMe: '你订好位了', bookedByBella: 'Bella 订好位了', ref: '预订号 {ref}', calling: 'Bella 正在给餐厅打电话', noTable: '餐厅没位了，上网试试。',
    addCalendar: '加到日历', askEachOther: '可以问问对方', cameUp: '临时有事', credit: '地点来自 OpenStreetMap',
    howWas: '怎么样？', loved: '很喜欢', fine: '还行', notUs: '不适合我们', onlyBella: '只有 Bella 看得到，下次会更合适。', writeIt: '写一句',
  },
  fr: {
    imIn: 'J’en suis', another: 'Autre chose', notThis: 'Pas cette fois', rather: 'Plutôt quoi ?', hints: { any: 'Surprends-nous', cheaper: 'Moins cher', closer: 'Plus près', home: 'À la maison', new: 'Du nouveau' }, noMore: 'C’est tout ce que Bella a pour ce soir-là.',
    map: 'Plan', walk: '{n} min à pied', unsure: 'Vérifie les horaires', cost: 'Environ {cost} pour vous deux', free: 'Gratuit', atHome: 'À la maison', nearYou: 'Toi', theirTime: '{when} pour {name}',
    waiting: 'On attend {name}', theyreIn: '{name} en est. Et toi ?', bothAsked: 'C’est dit quand vous en êtes tous les deux.', itsOn: 'C’est dit',
    bookBella: 'Bella réserve', book: 'Réserver une table', booked: 'C’est réservé', bookedBy: '{name} a réservé la table', bookedByMe: 'Tu as réservé la table', bookedByBella: 'Bella a réservé votre table', ref: 'réf. {ref}', calling: 'Bella est au téléphone avec eux', noTable: 'C’est complet au téléphone. Essaie en ligne.',
    addCalendar: 'À l’agenda', askEachOther: 'Une question à vous poser', cameUp: 'Un empêchement', credit: 'Lieux : OpenStreetMap',
    howWas: 'C’était comment ?', loved: 'Adoré', fine: 'C’était bien', notUs: 'Pas pour nous', onlyBella: 'Seule Bella le voit. La prochaine en tiendra compte.', writeIt: 'En écrire un mot',
  },
  it: {
    imIn: 'Ci sto', another: 'Un’altra idea', notThis: 'Stavolta no', rather: 'Cosa preferite?', hints: { any: 'Sorprendici', cheaper: 'Meno caro', closer: 'Più vicino', home: 'A casa', new: 'Qualcosa di nuovo' }, noMore: 'Per questa sera Bella ha finito le idee.',
    map: 'Mappa', walk: '{n} min a piedi', unsure: 'Controlla gli orari', cost: 'Circa {cost} in due', free: 'Gratis', atHome: 'A casa', nearYou: 'Tu', theirTime: '{when} per {name}',
    waiting: 'Aspettiamo {name}', theyreIn: '{name} ci sta. E tu?', bothAsked: 'È deciso quando ci state tutti e due.', itsOn: 'È deciso',
    bookBella: 'Fai prenotare Bella', book: 'Prenota un tavolo', booked: 'Già prenotato', bookedBy: 'Ha prenotato {name}', bookedByMe: 'Hai prenotato tu', bookedByBella: 'Ha prenotato Bella', ref: 'rif. {ref}', calling: 'Bella è al telefono con loro', noTable: 'Non hanno posto. Prova online.',
    addCalendar: 'In calendario', askEachOther: 'Una cosa da chiedervi', cameUp: 'C’è un imprevisto', credit: 'Luoghi: OpenStreetMap',
    howWas: 'Com’è andata?', loved: 'Bellissima', fine: 'Carina', notUs: 'Non fa per noi', onlyBella: 'Lo vede solo Bella. Serve per la prossima.', writeIt: 'Scrivi una riga',
  },
  de: {
    imIn: 'Bin dabei', another: 'Andere Idee', notThis: 'Diesmal nicht', rather: 'Was wäre euch lieber?', hints: { any: 'Überrasch uns', cheaper: 'Günstiger', closer: 'Näher', home: 'Zu Hause', new: 'Etwas Neues' }, noMore: 'Mehr Ideen hat Bella für diesen Abend nicht.',
    map: 'Karte', walk: '{n} Min. zu Fuß', unsure: 'Öffnungszeiten prüfen', cost: 'Etwa {cost} für euch beide', free: 'Kostenlos', atHome: 'Zu Hause', nearYou: 'Du', theirTime: '{when} bei {name}',
    waiting: 'Warten auf {name}', theyreIn: '{name} ist dabei. Du auch?', bothAsked: 'Es steht, wenn ihr beide dabei seid.', itsOn: 'Es steht',
    bookBella: 'Bella reservieren lassen', book: 'Tisch reservieren', booked: 'Ist reserviert', bookedBy: '{name} hat den Tisch reserviert', bookedByMe: 'Du hast den Tisch reserviert', bookedByBella: 'Bella hat euren Tisch reserviert', ref: 'Nr. {ref}', calling: 'Bella telefoniert gerade mit ihnen', noTable: 'Am Telefon war nichts frei. Versucht es online.',
    addCalendar: 'In den Kalender', askEachOther: 'Etwas, das ihr euch fragen könnt', cameUp: 'Etwas ist dazwischengekommen', credit: 'Orte von OpenStreetMap',
    howWas: 'Wie war’s?', loved: 'Toll', fine: 'Ganz gut', notUs: 'Nichts für uns', onlyBella: 'Das sieht nur Bella. Es prägt das nächste.', writeIt: 'Eine Zeile dazu schreiben',
  },
  es: {
    imIn: 'Me apunto', another: 'Otra idea', notThis: 'Esta vez no', rather: '¿Qué preferís?', hints: { any: 'Sorpréndenos', cheaper: 'Más barato', closer: 'Más cerca', home: 'En casa', new: 'Algo nuevo' }, noMore: 'Es todo lo que tiene Bella para esa noche.',
    map: 'Mapa', walk: '{n} min a pie', unsure: 'Mira el horario', cost: 'Unos {cost} entre los dos', free: 'Gratis', atHome: 'En casa', nearYou: 'Tú', theirTime: '{when} para {name}',
    waiting: 'Esperando a {name}', theyreIn: '{name} se apunta. ¿Y tú?', bothAsked: 'Está hecho cuando os apuntéis los dos.', itsOn: 'Hecho',
    bookBella: 'Que reserve Bella', book: 'Reservar mesa', booked: 'Ya está reservada', bookedBy: '{name} ha reservado la mesa', bookedByMe: 'Has reservado la mesa', bookedByBella: 'Bella ha reservado vuestra mesa', ref: 'ref. {ref}', calling: 'Bella está al teléfono con ellos', noTable: 'Por teléfono no había sitio. Probad en línea.',
    addCalendar: 'Al calendario', askEachOther: 'Algo para preguntaros', cameUp: 'Ha surgido algo', credit: 'Lugares de OpenStreetMap',
    howWas: '¿Qué tal?', loved: 'Me encantó', fine: 'Estuvo bien', notUs: 'No es lo nuestro', onlyBella: 'Solo lo ve Bella. Sirve para la próxima.', writeIt: 'Escribir una línea',
  },
  pt: {
    imIn: 'Tô dentro', another: 'Outra ideia', notThis: 'Dessa vez não', rather: 'O que vocês preferem?', hints: { any: 'Surpreende a gente', cheaper: 'Mais barato', closer: 'Mais perto', home: 'Em casa', new: 'Algo novo' }, noMore: 'É tudo que a Bella tem pra essa noite.',
    map: 'Mapa', walk: '{n} min a pé', unsure: 'Confira o horário', cost: 'Uns {cost} para os dois', free: 'Grátis', atHome: 'Em casa', nearYou: 'Você', theirTime: '{when} para {name}',
    waiting: 'Esperando {name}', theyreIn: '{name} topou. E você?', bothAsked: 'Fecha quando os dois toparem.', itsOn: 'Fechado',
    bookBella: 'Deixa a Bella reservar', book: 'Reservar mesa', booked: 'Já reservamos', bookedBy: '{name} reservou a mesa', bookedByMe: 'Você reservou a mesa', bookedByBella: 'A Bella reservou a mesa de vocês', ref: 'ref. {ref}', calling: 'A Bella está no telefone com eles', noTable: 'Por telefone não tinha lugar. Tentem online.',
    addCalendar: 'No calendário', askEachOther: 'Uma pergunta para vocês', cameUp: 'Surgiu um imprevisto', credit: 'Lugares do OpenStreetMap',
    howWas: 'Como foi?', loved: 'Amei', fine: 'Foi bom', notUs: 'Não é a nossa', onlyBella: 'Só a Bella vê. Ajuda no próximo.', writeIt: 'Escrever uma linha',
  },
  'es-MX': {
    imIn: 'Sí voy', rather: '¿Qué prefieren?', noMore: 'Es todo lo que tiene Bella para esa noche.',
    walk: '{n} min caminando', unsure: 'Revisa el horario', cost: 'Como {cost} entre los dos',
    theyreIn: '{name} sí va. ¿Y tú?', bothAsked: 'Queda cuando los dos digan que sí.', itsOn: 'Ya quedó',
    booked: 'Ya reservamos', bookedBy: '{name} reservó la mesa', bookedByMe: 'Reservaste la mesa', bookedByBella: 'Bella reservó su mesa', noTable: 'Por teléfono no había lugar. Intenten en línea.',
    addCalendar: 'Al calendario', askEachOther: 'Algo para preguntarse', cameUp: 'Surgió algo',
    howWas: '¿Cómo les fue?',
  },
  'pt-PT': {
    imIn: 'Alinho', notThis: 'Desta vez não', rather: 'O que preferiam?', hints: { any: 'Surpreende-nos', cheaper: 'Mais barato', closer: 'Mais perto', home: 'Em casa', new: 'Algo novo' }, noMore: 'É tudo o que a Bella tem para essa noite.',
    unsure: 'Confirma o horário', cost: 'Cerca de {cost} para os dois', nearYou: 'Tu',
    waiting: 'À espera de {name}', theyreIn: '{name} alinha. E tu?', bothAsked: 'Fica combinado quando os dois alinharem.', itsOn: 'Está combinado',
    bookBella: 'Deixar a Bella reservar', bookedByMe: 'Reservaste a mesa', bookedByBella: 'A Bella reservou a vossa mesa', calling: 'A Bella está ao telefone com eles', noTable: 'Por telefone não havia lugar. Tentem online.',
    addCalendar: 'No calendário', askEachOther: 'Uma pergunta para os dois',
    howWas: 'Como correu?', loved: 'Adorei', notUs: 'Não é para nós',
  },
};
export default dateCard;
