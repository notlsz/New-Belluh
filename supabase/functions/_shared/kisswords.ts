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
