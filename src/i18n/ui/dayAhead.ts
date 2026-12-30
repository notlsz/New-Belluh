// What's on a day that's coming (src/components/day/Ahead.tsx, docs/day.md): dinner, a trip, flowers, a present, something to do, or all of it. What's asked of Bella
// is the day and its date in front, then one of these sentences, so no language has to bend a name of a day into the middle of one.
import type { UiTable } from '../ui';

const en = {
  close: 'Close', coming: 'What’s coming up', dinner: 'Dinner', trip: 'A trip', flowers: 'Flowers', gift: 'A present', fun: 'Something to do', all: 'Surprise us',
  askDinner: 'Get us a table.', askTrip: 'Plan us a trip.', askFlowers: 'I want to send {name} flowers.', askGift: 'Find a present for {name}.', askFun: 'Find us something to do.', askAll: 'Plan the whole day for us: dinner, something to do, flowers. Show me before anything is booked.',
  safe: 'Nothing is booked, ordered or paid before you say yes.', change: 'Change day 1',
};
const dayAhead: UiTable<typeof en> = {
  en,
  ja: {
    close: '閉じる', coming: 'これからの記念日', dinner: 'ディナー', trip: '旅行', flowers: '花', gift: 'プレゼント', fun: 'お出かけ', all: 'おまかせする',
    askDinner: 'お店を予約して。', askTrip: '旅行を計画して。', askFlowers: '{name}さんに花を贈りたい。', askGift: '{name}さんへのプレゼントを探して。', askFun: 'ふたりで楽しめることを探して。', askAll: 'この日をまるごと計画して。ディナー、楽しいこと、花。予約する前に見せてね。',
    safe: 'あなたが「はい」と言うまで、予約も注文も支払いもしません。', change: 'はじまった日を変える',
  },
  ko: {
    close: '닫기', coming: '다가오는 날', dinner: '저녁 식사', trip: '여행', flowers: '꽃', gift: '선물', fun: '둘이 할 일', all: '알아서 해 줘',
    askDinner: '식당 예약해 줘.', askTrip: '여행 계획 세워 줘.', askFlowers: '{name}님에게 꽃을 보내고 싶어.', askGift: '{name}님에게 줄 선물 찾아 줘.', askFun: '둘이 할 만한 걸 찾아 줘.', askAll: '이날을 통째로 계획해 줘. 저녁, 할 일, 꽃까지. 예약하기 전에 먼저 보여 줘.',
    safe: '좋다고 하기 전에는 예약도, 주문도, 결제도 하지 않아요.', change: '시작한 날 바꾸기',
  },
  zh: {
    close: '关闭', coming: '接下来的日子', dinner: '晚餐', trip: '旅行', flowers: '花', gift: '礼物', fun: '一起去玩', all: '全都交给你',
    askDinner: '帮我们订个位子。', askTrip: '帮我们安排一次旅行。', askFlowers: '我想给{name}送花。', askGift: '帮我给{name}挑个礼物。', askFun: '找点我们俩能一起玩的。', askAll: '把这一天整个安排好：晚餐、好玩的、花。订之前先给我看。',
    safe: '你没点头之前，不会预订、下单或付款。', change: '改开始的那天',
  },
  fr: {
    close: 'Fermer', coming: 'Ce qui arrive', dinner: 'Un dîner', trip: 'Un voyage', flowers: 'Des fleurs', gift: 'Un cadeau', fun: 'Une sortie', all: 'Surprends-nous',
    askDinner: 'Réserve-nous une table.', askTrip: 'Organise-nous un voyage.', askFlowers: 'Je veux envoyer des fleurs à {name}.', askGift: 'Trouve un cadeau pour {name}.', askFun: 'Trouve-nous une sortie.', askAll: 'Organise-nous toute la journée : dîner, sortie, fleurs. Montre-moi avant de réserver quoi que ce soit.',
    safe: 'Rien n’est réservé, commandé ou payé sans ton accord.', change: 'Changer le jour 1',
  },
  it: {
    close: 'Chiudi', coming: 'In arrivo', dinner: 'Una cena', trip: 'Un viaggio', flowers: 'Dei fiori', gift: 'Un regalo', fun: 'Qualcosa da fare', all: 'Sorprendici',
    askDinner: 'Prenotaci un tavolo.', askTrip: 'Organizzaci un viaggio.', askFlowers: 'Voglio mandare dei fiori a {name}.', askGift: 'Trova un regalo per {name}.', askFun: 'Trovaci qualcosa da fare.', askAll: 'Organizzaci tutta la giornata: cena, qualcosa da fare, fiori. Fammi vedere prima di prenotare.',
    safe: 'Niente viene prenotato, ordinato o pagato prima del tuo sì.', change: 'Cambia il giorno 1',
  },
  de: {
    close: 'Schließen', coming: 'Was ansteht', dinner: 'Ein Abendessen', trip: 'Eine Reise', flowers: 'Blumen', gift: 'Ein Geschenk', fun: 'Etwas zu zweit', all: 'Überrasch uns',
    askDinner: 'Reservier uns einen Tisch.', askTrip: 'Plan uns eine Reise.', askFlowers: 'Ich möchte {name} Blumen schicken.', askGift: 'Such ein Geschenk für {name}.', askFun: 'Such uns etwas, das wir zu zweit machen können.', askAll: 'Plan uns den ganzen Tag: Abendessen, etwas zu zweit, Blumen. Zeig es mir, bevor du etwas buchst.',
    safe: 'Ohne dein Ja wird nichts gebucht, bestellt oder bezahlt.', change: 'Tag 1 ändern',
  },
  es: {
    close: 'Cerrar', coming: 'Lo que viene', dinner: 'Una cena', trip: 'Un viaje', flowers: 'Flores', gift: 'Un regalo', fun: 'Algo que hacer', all: 'Sorpréndenos',
    askDinner: 'Resérvanos mesa.', askTrip: 'Organízanos un viaje.', askFlowers: 'Quiero mandarle flores a {name}.', askGift: 'Busca un regalo para {name}.', askFun: 'Búscanos algo que hacer.', askAll: 'Organízanos el día entero: cena, algo que hacer y flores. Enséñamelo antes de reservar nada.',
    safe: 'No se reserva, se pide ni se paga nada sin tu sí.', change: 'Cambiar el día 1',
  },
  'es-MX': { askDinner: 'Resérvanos una mesa.', askAll: 'Organízanos el día completo: cena, algo que hacer y flores. Muéstramelo antes de reservar nada.' },
  pt: {
    close: 'Fechar', coming: 'O que vem por aí', dinner: 'Um jantar', trip: 'Uma viagem', flowers: 'Flores', gift: 'Um presente', fun: 'Um programa a dois', all: 'Surpreende a gente',
    askDinner: 'Reserva uma mesa pra gente.', askTrip: 'Planeja uma viagem pra gente.', askFlowers: 'Quero mandar flores para {name}.', askGift: 'Acha um presente para {name}.', askFun: 'Acha um programa pra gente.', askAll: 'Planeja o dia inteiro pra gente: jantar, um programa, flores. Me mostra antes de reservar qualquer coisa.',
    safe: 'Nada é reservado, pedido ou pago sem o seu sim.', change: 'Mudar o dia 1',
  },
  'pt-PT': {
    coming: 'O que aí vem', all: 'Surpreende-nos', askDinner: 'Reserva-nos uma mesa.', askTrip: 'Organiza-nos uma viagem.', askFlowers: 'Quero enviar flores a {name}.', askGift: 'Encontra um presente para {name}.', askFun: 'Encontra-nos um programa a dois.', askAll: 'Organiza-nos o dia inteiro: jantar, um programa, flores. Mostra-me antes de reservares seja o que for.',
    safe: 'Nada é reservado, encomendado ou pago sem o teu sim.',
  },
};
export default dayAhead;
