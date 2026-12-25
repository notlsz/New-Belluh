// The big days that go by an English name where they live, said in the language of whoever's reading: a couple who set
// Belluh to Japanese in San Francisco sees 大晦日, not New Year's Eve. Days with a name of their own in a country
// come from supabase/functions/_shared/jarvis.ts.
import type { UiTable } from '../ui';

const en = {
  "Valentine's Day": 'Valentine’s Day', "New Year's Eve": 'New Year’s Eve', "Mother's Day": 'Mother’s Day', "Father's Day": 'Father’s Day',
  'Christmas Eve': 'Christmas Eve', 'Christmas Day': 'Christmas Day', Thanksgiving: 'Thanksgiving', 'White Day': 'White Day',
};

const days: UiTable<typeof en> = {
  en,
  ja: { "Valentine's Day": 'バレンタインデー', "New Year's Eve": '大晦日', "Mother's Day": '母の日', "Father's Day": '父の日', 'Christmas Eve': 'クリスマスイブ', 'Christmas Day': 'クリスマス', Thanksgiving: '感謝祭', 'White Day': 'ホワイトデー' },
  fr: { "Valentine's Day": 'la Saint-Valentin', "New Year's Eve": 'le réveillon du Nouvel An', "Mother's Day": 'la fête des Mères', "Father's Day": 'la fête des Pères', 'Christmas Eve': 'le réveillon de Noël', 'Christmas Day': 'Noël', Thanksgiving: 'Thanksgiving', 'White Day': 'le White Day' },
  it: { "Valentine's Day": 'San Valentino', "New Year's Eve": 'la notte di San Silvestro', "Mother's Day": 'la festa della mamma', "Father's Day": 'la festa del papà', 'Christmas Eve': 'la vigilia di Natale', 'Christmas Day': 'Natale', Thanksgiving: 'il Ringraziamento', 'White Day': 'il White Day' },
  pt: { "Valentine's Day": 'o Dia de São Valentim', "New Year's Eve": 'o Réveillon', "Mother's Day": 'o Dia das Mães', "Father's Day": 'o Dia dos Pais', 'Christmas Eve': 'a véspera de Natal', 'Christmas Day': 'o Natal', Thanksgiving: 'o Dia de Ação de Graças', 'White Day': 'o White Day' },
  zh: { "Valentine's Day": '情人节', "New Year's Eve": '跨年夜', "Mother's Day": '母亲节', "Father's Day": '父亲节', 'Christmas Eve': '平安夜', 'Christmas Day': '圣诞节', Thanksgiving: '感恩节', 'White Day': '白色情人节' },
  de: { "Valentine's Day": 'Valentinstag', "New Year's Eve": 'Silvester', "Mother's Day": 'Muttertag', "Father's Day": 'Vatertag', 'Christmas Eve': 'Heiligabend', 'Christmas Day': 'Weihnachten', Thanksgiving: 'Thanksgiving', 'White Day': 'White Day' },
  es: { "Valentine's Day": 'San Valentín', "New Year's Eve": 'la Nochevieja', "Mother's Day": 'el Día de la Madre', "Father's Day": 'el Día del Padre', 'Christmas Eve': 'la Nochebuena', 'Christmas Day': 'la Navidad', Thanksgiving: 'Acción de Gracias', 'White Day': 'el White Day' },
  ko: { "Valentine's Day": '밸런타인데이', "New Year's Eve": '새해 전야', "Mother's Day": '어머니날', "Father's Day": '아버지날', 'Christmas Eve': '크리스마스이브', 'Christmas Day': '크리스마스', Thanksgiving: '추수감사절', 'White Day': '화이트데이' },
  'es-MX': { "New Year's Eve": 'la noche de Año Nuevo', "Mother's Day": 'el Día de las Madres' },
  'pt-PT': { "New Year's Eve": 'a passagem de ano', "Mother's Day": 'o Dia da Mãe', "Father's Day": 'o Dia do Pai' },
};
export default days;
