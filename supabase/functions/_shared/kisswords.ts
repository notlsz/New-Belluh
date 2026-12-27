// What both phones say at the moment nobody knows (docs/kiss.md), written by hand in every language: a title and a line. Neither says what it's about: whoever
// it's for knows, and whoever else reads the lock screen needn't.
import { wordsIdOf, type WordsId } from './datewords.ts';

export const KISS_CALL: Record<WordsId, [title: string, body: string]> = {
  en: ['Now.', 'Find {name}. One phone, two thumbs.'],
  ja: ['いまです。', '{name}さんを見つけて。スマホひとつに、親指ふたつ。'],
  ko: ['지금이에요.', '{name}님을 찾아요. 휴대폰 하나, 엄지 둘.'],
  zh: ['就现在。', '去找{name}。一部手机，两个大拇指。'],
  fr: ['Maintenant.', 'Trouve {name}. Un téléphone, deux pouces.'],
  it: ['Adesso.', 'Trova {name}. Un telefono, due pollici.'],
  de: ['Jetzt.', 'Such {name}. Ein Handy, zwei Daumen.'],
  es: ['Ahora.', 'Busca a {name}. Un móvil, dos pulgares.'],
  'es-MX': ['Ahora.', 'Busca a {name}. Un celular, dos pulgares.'],
  pt: ['Agora.', 'Ache {name}. Um celular, dois polegares.'],
  'pt-PT': ['Agora.', 'Procura {name}. Um telemóvel, dois polegares.'],
};
export const kissCall = (tag: string | null | undefined, name: string): [string, string] => { const [t, b] = KISS_CALL[wordsIdOf(tag)]; return [t, b.replaceAll('{name}', name)]; };

/** From afar (docs/afar.md). `one`: the other one's thumb is there already. `both`: the moment, for two whose clocks don't agree. The title is the same. */
export const FAR_CALL: Record<WordsId, { one: string; both: string }> = {
  en: { one: '{name}’s thumb is there. Where’s yours?', both: 'You and {name}, two thumbs, wherever you are.' },
  ja: { one: '{name}さんの親指が待っています。あなたのは?', both: '{name}さんとあなた、親指をひとつずつ。どこにいても。' },
  ko: { one: '{name}님의 엄지가 와 있어요. 내 엄지는요?', both: '{name}님과 나, 엄지 하나씩. 어디에 있든.' },
  zh: { one: '{name}的大拇指已经到了，你的呢？', both: '你和{name}，各出一个大拇指，在哪儿都行。' },
  fr: { one: '{name} a posé son pouce. Et le tien ?', both: 'Toi et {name}, deux pouces, où que vous soyez.' },
  it: { one: 'Il pollice di {name} è già lì. E il tuo?', both: 'Tu e {name}, due pollici, ovunque siate.' },
  de: { one: '{name} hat den Daumen schon drauf. Und du?', both: 'Du und {name}, zwei Daumen, egal wo ihr seid.' },
  es: { one: '{name} ya ha puesto el pulgar. ¿Y el tuyo?', both: 'Tú y {name}, dos pulgares, estéis donde estéis.' },
  'es-MX': { one: '{name} ya puso el pulgar. ¿Y el tuyo?', both: 'Tú y {name}, dos pulgares, estén donde estén.' },
  pt: { one: '{name} já pôs o polegar. E o seu?', both: 'Você e {name}, dois polegares, onde quer que estejam.' },
  'pt-PT': { one: '{name} já pôs o polegar. E o teu?', both: 'Tu e {name}, dois polegares, onde quer que estejam.' },
};
export const farCall = (tag: string | null | undefined, what: 'one' | 'both', name: string): [string, string] => { const id = wordsIdOf(tag); return [KISS_CALL[id][0], FAR_CALL[id][what].replaceAll('{name}', name)]; };
