// Duo until day 999,999, paid once (docs/payments.md, "Once"): on the price list, on Me, and where day 999,999 is opened in Belluh. {last} is 999,999 the way it's
// written there, {price} the price in the reader's own money.
import type { UiTable } from '../ui';

const en = {
  or: 'or {price} once, until day {last}', aDay: '{price} a day for a year. Then nothing.', note: 'Paid once, for both of you. It never renews, and it lasts as long as there’s a Belluh.',
  have: 'Yours until day {last}. Paid once, {price}.', theirs: '{name} paid once, for both of you. It’s yours until day {last}.', up: 'Make it last until day {last}',
};
const ever: UiTable<typeof en> = {
  en,
  ja: { or: '一度だけ{price}で、{last}日目まで', aDay: '1日{price}を1年分。そのあとは、ずっと0円。', note: 'お支払いは一度だけ、ふたり分。自動更新はなく、Belluhがあるかぎり続きます。', have: '{last}日目まで、ふたりのもの。お支払いは一度だけ、{price}。', theirs: '{name}さんが、ふたり分を一度だけ支払いました。{last}日目まで使えます。', up: '{last}日目まで続ける' },
  ko: { or: '한 번만 {price}, {last}일째까지', aDay: '1년 동안 하루 {price}. 그 뒤로는 0원.', note: '한 번만 내면 두 사람 몫이에요. 자동 갱신이 없고, Belluh가 있는 한 계속돼요.', have: '{last}일째까지 두 사람 거예요. 한 번만 {price}.', theirs: '{name}님이 두 사람 몫을 한 번에 냈어요. {last}일째까지 쓸 수 있어요.', up: '{last}일째까지 이어 가기' },
  zh: { or: '或一次付 {price}，用到第{last}天', aDay: '一天 {price}，付一年，之后再也不用付。', note: '只付一次，两个人共用。不会续费，只要 Belluh 还在就一直能用。', have: '用到第{last}天，都是你们的。一次付清 {price}。', theirs: '{name}一次付清了你们俩的，能用到第{last}天。', up: '一直用到第{last}天' },
  fr: { or: 'ou {price} une seule fois, jusqu’au jour {last}', aDay: '{price} par jour pendant un an. Puis plus rien.', note: 'Payé une seule fois, pour vous deux. Sans renouvellement, aussi longtemps que Belluh existe.', have: 'À vous jusqu’au jour {last}. Payé une fois, {price}.', theirs: '{name} a payé une fois pour vous deux. C’est à vous jusqu’au jour {last}.', up: 'Le garder jusqu’au jour {last}' },
  it: { or: 'o {price} una volta sola, fino al giorno {last}', aDay: '{price} al giorno per un anno. Poi più niente.', note: 'Si paga una volta sola, per tutti e due. Non si rinnova e dura finché c’è Belluh.', have: 'Vostro fino al giorno {last}. Pagato una volta, {price}.', theirs: '{name} ha pagato una volta per tutti e due. È vostro fino al giorno {last}.', up: 'Tenetelo fino al giorno {last}' },
  de: { or: 'oder einmal {price}, bis Tag {last}', aDay: '{price} am Tag, ein Jahr lang. Dann nichts mehr.', note: 'Einmal bezahlt, für euch beide. Es verlängert sich nie und gilt, solange es Belluh gibt.', have: 'Eures bis Tag {last}. Einmal bezahlt, {price}.', theirs: '{name} hat einmal für euch beide bezahlt. Es gehört euch bis Tag {last}.', up: 'Bis Tag {last} behalten' },
  es: { or: 'o {price} una sola vez, hasta el día {last}', aDay: '{price} al día durante un año. Después, nada.', note: 'Se paga una sola vez, para los dos. No se renueva y dura mientras exista Belluh.', have: 'Vuestro hasta el día {last}. Pagado una vez, {price}.', theirs: '{name} pagó una vez por los dos. Es vuestro hasta el día {last}.', up: 'Que dure hasta el día {last}' },
  'es-MX': { have: 'Suyo hasta el día {last}. Pagado una vez, {price}.', theirs: '{name} pagó una vez por los dos. Es de ustedes hasta el día {last}.' },
  pt: { or: 'ou {price} uma vez só, até o dia {last}', aDay: '{price} por dia durante um ano. Depois, nada.', note: 'Pago uma vez só, para os dois. Não renova e dura enquanto existir Belluh.', have: 'De vocês até o dia {last}. Pago uma vez, {price}.', theirs: '{name} pagou uma vez pelos dois. É de vocês até o dia {last}.', up: 'Ficar até o dia {last}' },
  'pt-PT': { or: 'ou {price} uma só vez, até ao dia {last}', note: 'Pago uma só vez, para os dois. Não se renova e dura enquanto existir Belluh.', have: 'Vosso até ao dia {last}. Pago uma vez, {price}.', theirs: '{name} pagou uma vez pelos dois. É vosso até ao dia {last}.', up: 'Ficar até ao dia {last}' },
};
export default ever;
