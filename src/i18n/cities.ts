// "It's tonight. You forgot." where the reader lives (src/components/front/Tonight.tsx): one evening each for the places the dictionaries have no city of, in the language people there
// read Belluh in. Local apps, hours and customs as Bella knows them (supabase/functions/_shared/region.ts). Fetched only by somebody who lives in one of them. The first of the two is
// whoever wrote to Bella; nobody's a he or a she.
import type { Dict } from './en';
import type { Lang } from './locale';

export type Scene = Dict['scenes']['newyork'];
type Icon = 'table' | 'flowers' | 'note' | 'ride' | 'train' | 'gift' | 'place';
type Step = [icon: Icon, title: string, detail: string];
/** What each thing is waiting for, in each language */
const WAITS: Partial<Record<Lang, Record<Icon, string>>> = {
  en: { table: 'Ready to book', flowers: 'Ready to pay', gift: 'Ready to pay', note: 'Your yes sends it', ride: 'Ready', train: 'Reminder set', place: 'Planned' },
  de: { table: 'Bereit zum Reservieren', flowers: 'Bereit zum Bezahlen', gift: 'Bereit zum Bezahlen', note: 'Dein Ja schickt sie ab', ride: 'Bereit', train: 'Erinnerung gesetzt', place: 'Geplant' },
  ko: { table: '예약 가능', flowers: '결제 가능', gift: '계획 완료', note: '확인하면 전송', ride: '준비 완료', train: '리마인더 설정됨', place: '계획 완료' },
  es: { table: 'Lista para reservar', flowers: 'Listas para pagar', gift: 'Listo para pagar', note: 'Se envía con tu sí', ride: 'Listo', train: 'Recordatorio listo', place: 'Planeado' },
  fr: { table: 'Prêt à réserver', flowers: 'Prêt à payer', gift: 'Prêt à payer', note: 'Part quand tu dis oui', ride: 'Prêt', train: 'Rappel activé', place: 'Prévu' },
};
const at = (lang: Lang, city: string, via: string, couple: [string, string], ask: [lang: string, text: string, gloss?: string], steps: [Step, Step, Step, Step], reply: string): Scene => ({
  city, via, couple, askLang: ask[0], ask: ask[1], gloss: ask[2] ?? ask[1], steps: steps.map(([icon, title, detail]) => ({ icon, title, detail, status: WAITS[lang]![icon], ...(icon === 'note' ? { yours: true } : {}) })), reply,
}) as unknown as Scene;
const en = (...a: Parameters<typeof at> extends [Lang, ...infer R] ? R : never) => at('en', ...a), es = (...a: Parameters<typeof at> extends [Lang, ...infer R] ? R : never) => at('es', ...a), de = (...a: Parameters<typeof at> extends [Lang, ...infer R] ? R : never) => at('de', ...a);

export const CITIES: Partial<Record<Lang, Record<string, Scene>>> = {
  en: {
    IE: en('Dublin', 'OpenTable, Interflora and a walk on the pier', ['Aoife', 'Conor'], ['en', 'It’s our anniversary tonight and I’m after forgetting it completely.'], [
      ['table', 'A table for two at 8 in Stoneybatter', 'Found on OpenTable, small and loud in the right way'], ['flowers', 'Flowers by 6', 'From a florist on Interflora, €50'], ['note', 'A proper card', '“I’m an eejit. You’re not. Tonight’s all yours. Eight?”'], ['place', 'The pier at Dún Laoghaire after', 'If it stays dry. There’s a plan for when it doesn’t.'],
    ], 'You’re grand. Flowers by six, a table at eight, and a card with real words in it.'),
    NZ: en('Auckland', 'OpenTable, a florist and a view', ['Aroha', 'Finn'], ['en', 'It’s our anniversary tonight and I’ve totally forgotten.'], [
      ['place', 'Sunset from Maungawhau', 'Twenty minutes up, jackets on'], ['table', 'A table for two at 8 in Ponsonby', 'On OpenTable, the sunny side of the room'], ['flowers', 'Flowers by 5', 'From the florist down the road, NZ$70'], ['note', 'A note in your words', '“I’m useless. Dinner’s sorted, though. See you up the hill?”'],
    ], 'No stress. The sunset first, dinner after, and the note is yours to send.'),
    IN: en('Mumbai', 'Ferns N Petals, Zomato and Uber', ['Ananya', 'Arjun'], ['en', 'It’s a birthday at midnight and I haven’t ordered a thing.'], [
      ['gift', 'A cake at the door by 11:45', 'Eggless chocolate, same day on Ferns N Petals, ₹1,100'], ['note', 'The first message at midnight', '“Twelve o’clock, and you’re the first thing on my mind.”'], ['table', 'Dinner tomorrow at 8:30 in Bandra', 'Something for every vegetarian at the table, on Zomato'], ['ride', 'Uber at 7:30', 'Early, because it’s the Western Express Highway'],
    ], 'Breathe. The cake is there before twelve, dinner is tomorrow, and the first message is yours.'),
    SG: en('Singapore', 'Chope, a florist and the MRT', ['Hui Min', 'Wei Jie'], ['en', 'Alamak, it’s our anniversary tonight and I forgot.'], [
      ['table', 'A table for two at 7:30 in Tiong Bahru', 'On Chope, aircon included'], ['flowers', 'Flowers by 6', 'S$65, delivered to the office'], ['note', 'A note in your words', '“Sorry, work ate my brain. Tonight is just us. 7:30 can?”'], ['place', 'Supper at a hawker centre after', 'Satay, because one dinner is never enough'],
    ], 'Can. Flowers by six, a table on Chope, and the note is yours to send.'),
    HK: en('Hong Kong', 'OpenRice, the Flower Market and the Star Ferry', ['Ka Yan', 'Jason'], ['zh-HK', '今日係我哋周年，我完全唔記得咗！', 'It’s our anniversary today and I completely forgot!'], [
      ['flowers', 'Roses from Mong Kok by 6', 'From the Flower Market, HK$300'], ['table', 'A table for two at 8 in Sheung Wan', 'Found on OpenRice'], ['place', 'The Star Ferry after', 'The whole skyline, for a few dollars'], ['train', 'Home on the MTR', 'A reminder before the last train'],
    ], 'Roses from the market, dinner at eight and the harbour after. What you say on the ferry is up to you.'),
    MY: en('Kuala Lumpur', 'BloomThis, Google Maps and Grab', ['Aisyah', 'Daniel'], ['en', 'Alamak, it’s our wedding anniversary tonight and I forgot.'], [
      ['table', 'Dinner for two at 8 in Bangsar', 'Halal, found on Google Maps'], ['flowers', 'Flowers by 6', 'From BloomThis, RM120'], ['note', 'A note in your words', '“Dah makan? Don’t. Dinner’s on me. Eight?”'], ['ride', 'Grab at 7:20', 'Early, because of the jam'],
    ], 'Settled. Flowers by six, dinner at eight, and the note asks the right question first.'),
    PH: en('Manila', 'Google Maps, a cake and Grab', ['Bea', 'Miguel'], ['tl', 'Hala, monthsary namin ngayon at nakalimutan ko!', 'Oh no, it’s our monthsary today and I forgot!'], [
      ['gift', 'A cake with a message on it', 'Same day, ₱750, and it says what you want it to say'], ['table', 'Dinner for two at 7 in Poblacion', 'Found on Google Maps'], ['note', 'A note in your words', '“Hindi ko nakalimutan. Okay, nakalimutan ko. Dinner tayo?”'], ['ride', 'Grab at 5:45', 'Because EDSA'],
    ], 'Kaya ’yan. The cake comes today, dinner is at seven, and the note owns up with a wink.'),
    ZA: en('Cape Town', 'Dineplan, NetFlorist and Uber', ['Lerato', 'Thabo'], ['en', 'It’s our anniversary tonight and I clean forgot.'], [
      ['flowers', 'Proteas by 5', 'From NetFlorist, R450'], ['place', 'Sundowners on Signal Hill', 'A blanket, and a jersey for the wind'], ['table', 'A table for two at 8:30 on Kloof Street', 'On Dineplan'], ['ride', 'Uber there and back', 'Door to door, both ways'],
    ], 'Sharp. Proteas by five, the sunset, then dinner, and you’re both driven home.'),
    NG: en('Lagos', 'Google Maps, WhatsApp and Bolt', ['Ada', 'Tobi'], ['en', 'Our anniversary is tonight and I forgot. Wahala.'], [
      ['gift', 'A cake and a small card', 'Delivered today, ₦28,000'], ['table', 'Dinner for two at 7 on the Island', 'Found on Google Maps, a WhatsApp away from booked'], ['note', 'A note in your words', '“No vex. Tonight na only us two. Seven?”'], ['ride', 'Bolt at 5:15', 'Because Third Mainland Bridge'],
    ], 'No wahala. The cake comes today, dinner is at seven, and you leave before the traffic does.'),
    KE: en('Nairobi', 'Google Maps, M-Pesa and Bolt', ['Wanjiru', 'Brian'], ['en', 'It’s our anniversary tonight and I completely forgot.'], [
      ['table', 'Dinner for two at 7:30 in Westlands', 'Found on Google Maps'], ['flowers', 'Roses by 5', 'Kenyan ones, KSh 1,500, paid with M-Pesa'], ['note', 'A note in your words', '“Pole. Tonight is only us two. Half past seven?”'], ['ride', 'Bolt at 6:45', 'Early, because it’s Waiyaki Way'],
    ], 'Sawa. Roses by five, dinner at half past seven, and the note is yours to send.'),
    AE: en('Dubai', 'noon, Google Maps and Careem', ['Noor', 'Omar'], ['ar', 'الليلة ذكرى زواجنا، ونسيت تمامًا.', 'It’s our wedding anniversary tonight and I completely forgot.'], [
      ['gift', 'Perfume, gift-wrapped by 6', 'From noon, AED 320'], ['table', 'A quiet table for two at 9 by the Creek', 'Found on Google Maps'], ['note', 'A note in your words', '“الليلة لنا وحدنا. الساعة التاسعة؟”'], ['ride', 'Careem at 8:25', 'About half an hour'],
    ], 'All is ready: the perfume by six, a quiet table at nine, and the note is yours to send.'),
    SA: en('Riyadh', 'Floward, noon and Careem', ['Noura', 'Faisal'], ['ar', 'اليوم ذكرى زواجنا، ونسيت تمامًا.', 'It’s our wedding anniversary today and I completely forgot.'], [
      ['flowers', 'Flowers at home by 5', 'From Floward, SAR 250'], ['gift', 'Oud, gift-wrapped', 'From noon, there the same evening'], ['table', 'A private table for two at 9:30', 'In Al Olaya, found on Google Maps'], ['note', 'A note in your words', '“الليلة لنا وحدنا. التاسعة والنصف؟”'],
    ], 'Flowers at home by five, oud by the evening, and a table where it’s only the two of you.'),
    EG: en('Cairo', 'Floward, a WhatsApp and Uber', ['Nour', 'Karim'], ['ar', 'النهارده عيد جوازنا ونسيت خالص.', 'It’s our wedding anniversary today and I completely forgot.'], [
      ['flowers', 'Flowers by 6', 'From Floward, EGP 900'], ['table', 'Dinner for two at 9 in Zamalek', 'By the Nile, a WhatsApp away from booked'], ['note', 'A note in your words', '“النهارده يومنا إحنا الاتنين. الساعة تسعة؟”'], ['ride', 'Uber at 8', 'Early, because Cairo'],
    ], 'Flowers by six, the Nile at nine, and the note is yours to send.'),
    IL: en('Tel Aviv', 'Ontopo, a florist and the beach', ['Noa', 'Itay'], ['he', 'היום יום השנה שלנו ושכחתי לגמרי.', 'It’s our anniversary today and I completely forgot.'], [
      ['table', 'A table for two at 8:30 in Florentin', 'On Ontopo'], ['flowers', 'Flowers by 6', 'From the florist on the corner, ₪150'], ['note', 'A note in your words', '״סליחה. הערב רק שנינו. שמונה וחצי?״'], ['place', 'The beach after', 'Shoes off, ten minutes on foot'],
    ], 'Tachles: flowers, dinner, the sea. The note is yours to send.'),
    TR: en('Istanbul', 'ÇiçekSepeti, WhatsApp and the ferry', ['Elif', 'Emre'], ['tr', 'Bu akşam yıl dönümümüz ve tamamen unuttum.', 'It’s our anniversary tonight and I completely forgot.'], [
      ['flowers', 'Flowers by 6', 'From ÇiçekSepeti, the same day, ₺1,200'], ['place', 'The ferry at sunset', 'Twenty minutes, tea in hand'], ['table', 'A table for two at 8:30 in Kuzguncuk', 'By the Bosphorus, a WhatsApp away from booked'], ['note', 'A note in your words', '“Özür dilerim. Bu akşam sadece biz. İskelede mi buluşalım?”'],
    ], 'Flowers by six, the ferry at sunset, and tea on deck. The note is yours to send.'),
    ID: en('Jakarta', 'GoFood, Google Maps and Gojek', ['Putri', 'Rizky'], ['id', 'Malam ini ulang tahun pernikahan kami dan aku lupa.', 'It’s our wedding anniversary tonight and I forgot.'], [
      ['gift', 'A cake at home by 5', 'From a bakery on GoFood, Rp280.000'], ['table', 'Dinner for two at 7 in Menteng', 'Halal, found on Google Maps'], ['note', 'A note in your words', '“Maaf ya, sayang. Malam ini cuma kita berdua. Jam tujuh?”'], ['ride', 'Gojek at 5:30', 'Macet included'],
    ], 'Tenang. The cake by five, dinner at seven, and you leave early enough for the macet.'),
    TH: en('Bangkok', 'Wongnai, the flower market and the BTS', ['Fah', 'Ton'], ['th', 'วันนี้วันครบรอบของเรา แล้วลืมสนิทเลย', 'It’s our anniversary today and I completely forgot.'], [
      ['flowers', 'Flowers by 5', 'From Pak Khlong Talat, ฿600'], ['table', 'Dinner for two at 7 in Ari', 'Found on Wongnai, a short walk from the BTS'], ['note', 'A note in your words', '“ขอโทษนะ คืนนี้มีแค่เราสองคน หนึ่งทุ่มนะ”'], ['place', 'Something sweet after', 'Mango and sticky rice, two spoons'],
    ], 'Flowers from the market, dinner off the BTS, and mango for two.'),
    VN: en('Saigon', 'Google Maps, a flower street and a motorbike', ['Linh', 'Minh'], ['vi', 'Hôm nay kỷ niệm ngày quen nhau mà mình quên mất.', 'It’s our anniversary today and I completely forgot.'], [
      ['flowers', 'Flowers by 5', 'From Hồ Thị Kỷ, 300.000₫'], ['table', 'Dinner for two at 7 in District 3', 'Found on Google Maps'], ['note', 'A note in your words', '“Xin lỗi nha. Tối nay chỉ có hai đứa mình. Bảy giờ?”'], ['place', 'A slow ride by the river after', 'On the motorbike, an iced coffee at the end'],
    ], 'Flowers by five, dinner at seven, and the long way home along the river.'),
    TW: en('Taipei', 'inline, LINE and the MRT', ['Yi-Chun', 'Chih-Hao'], ['zh-TW', '今天是我們的紀念日，我完全忘了。', 'It’s our anniversary today and I completely forgot.'], [
      ['table', 'Hot pot for two at 7', 'Near Zhongshan, booked on inline'], ['gift', 'Something small, gift-wrapped', 'Picked up on the way, NT$900'], ['note', 'A note in your words', '「對不起，今天晚上只有我們兩個。七點？」'], ['place', 'Elephant Mountain after', 'Twenty minutes up, and Taipei 101 lit up'],
    ], 'Hot pot at seven, the city from above at nine, and the note is yours to send.'),
    KR: en('Seoul', 'Catch Table, Naver Map and Kakao T', ['Seoyeon', 'Jihoon'], ['ko', '오늘 100일인데 완전히 잊고 있었어…', 'Today is our 100th day and I completely forgot…'], [
      ['table', 'Dinner for two at 7 in Seongsu', 'The last open table, on Catch Table'], ['flowers', 'A bouquet by 6', 'From a florist on Naver Map, ₩45,000'], ['gift', 'Matching rings to try on', 'Two streets from dinner, an hour before'], ['note', 'A note in your words', '“오늘 100일이야. 저녁 비워 둘 수 있어?”'],
    ], 'A hundred days only come once. Flowers by six, rings to try on, and dinner at seven.'),
    BD: en('Dhaka', 'Google Maps, a florist in Shahbag and Pathao', ['Nusrat', 'Tanvir'], ['bn', 'আজ আমাদের বিবাহবার্ষিকী, আর আমি একদম ভুলে গেছি।', 'It’s our wedding anniversary today and I completely forgot.'], [
      ['flowers', 'Roses from Shahbag by 5', 'The flower shops there, ৳800'], ['table', 'Dinner for two at 8 in Dhanmondi', 'Found on Google Maps'], ['note', 'A note in your words', '“আজ রাতটা শুধু আমাদের দুজনের। আটটায়?”'], ['ride', 'Pathao at 7', 'Early, because of the jam'],
    ], 'Roses by five, dinner at eight, and you leave before the jam does.'),
    NL: en('Amsterdam', 'TheFork, a flower stall and the bike', ['Sanne', 'Daan'], ['nl', 'Vandaag zijn we precies een jaar samen en ik ben het vergeten.', 'We’ve been together exactly a year today and I forgot.'], [
      ['table', 'A table for two at 7 in De Pijp', 'On TheFork, at the hour people here really eat'], ['flowers', 'Tulips by 5', 'From the stall on the corner, €15'], ['note', 'A note in your words', '‘Stom van me. Vanavond is van ons. Zeven uur?’'], ['place', 'Home by bike', 'Along the canal, lights on'],
    ], 'Tulips, a table at seven, and the long way home along the water. The note is yours to send.'),
    BE: en('Brussels', 'Resengo, a box of pralines and the tram', ['Louise', 'Arthur'], ['fr', 'C’est notre anniversaire ce soir et j’ai complètement oublié.', 'It’s our anniversary tonight and I completely forgot.'], [
      ['table', 'A table for two at 7:30 in Ixelles', 'On Resengo'], ['gift', 'A small box of pralines', 'From the good shop, not the airport, €24'], ['note', 'A note in your words', '« Pardon. Ce soir, c’est nous deux. 19 h 30 ? »'], ['train', 'Home on the tram', 'A reminder before the last one'],
    ], 'Pralines, a long dinner, and the tram home. The note is yours to send.'),
    SE: en('Stockholm', 'TheFork, Interflora and a walk', ['Alva', 'Hugo'], ['sv', 'Det är vår årsdag i kväll och jag har helt glömt den.', 'It’s our anniversary tonight and I completely forgot.'], [
      ['table', 'A table for two at 7 on Södermalm', 'On TheFork'], ['flowers', 'Flowers by 5', 'From Interflora, 450 kr'], ['note', 'A note in your words', '”Förlåt. I kväll är det bara vi. Klockan sju?”'], ['place', 'Monteliusvägen after', 'The whole city lit up across the water'],
    ], 'Lagom romantic: flowers, a table at seven, and the view from Monteliusvägen.'),
    DK: en('Copenhagen', 'DinnerBooking, a bakery and the bike', ['Freja', 'Oskar'], ['da', 'Det er vores årsdag i aften, og jeg har glemt den.', 'It’s our anniversary tonight and I forgot.'], [
      ['table', 'A table for two at 6:30 in Vesterbro', 'On DinnerBooking, early, like everybody here'], ['flowers', 'Flowers by 5', 'From Interflora, 350 kr.'], ['note', 'A note in your words', '”Undskyld. I aften er det kun os to. Halv syv?”'], ['place', 'Candles and cake at home after', 'From the bakery on the way'],
    ], 'Flowers, dinner at half past six, candles after. No fuss, and that’s the point.'),
    NO: en('Oslo', 'A florist, a phone call and Ruter', ['Nora', 'Jakob'], ['nb', 'Det er årsdagen vår i kveld, og jeg har glemt den.', 'It’s our anniversary tonight and I forgot.'], [
      ['table', 'A table for two at 7 in Grünerløkka', 'One call away from booked'], ['flowers', 'Flowers by 5', 'From a florist on the way, 400 kr'], ['note', 'A note in your words', '«Beklager. I kveld er det bare oss. Klokka sju?»'], ['place', 'Nordmarka on Sunday', 'Cocoa in the thermos, waffles at the cabin'],
    ], 'Dinner tonight, the forest on Sunday. A quiet plan beats a loud one.'),
    FI: en('Helsinki', 'A restaurant’s own page, a florist and HSL', ['Aino', 'Eetu'], ['fi', 'Tänään on vuosipäivämme ja unohdin sen täysin.', 'It’s our anniversary today and I completely forgot.'], [
      ['table', 'A table for two at 6:30 in Kallio', 'On the restaurant’s own page'], ['flowers', 'Flowers by 5', 'From a florist by the metro, 30 €'], ['note', 'A note in your words', '”Anteeksi. Tänä iltana vain me kaksi. Puoli seitsemältä?”'], ['place', 'A public sauna after', 'Two towels, and nobody has to talk'],
    ], 'Flowers, dinner, sauna. You don’t have to say much. It’s all in the plan.'),
    PL: en('Warsaw', 'Poczta Kwiatowa, Google Maps and Bolt', ['Zuzanna', 'Kacper'], ['pl', 'Dziś nasza rocznica, a ja mam pustkę w głowie.', 'It’s our anniversary today and my mind went blank.'], [
      ['flowers', 'Nine roses by 6', 'An odd number, as it should be, from Poczta Kwiatowa, 180 zł'], ['table', 'A table for two at 8 in Powiśle', 'Found on Google Maps'], ['note', 'A note in your words', '„Przepraszam. Dziś wieczorem tylko my. O ósmej?”'], ['ride', 'Bolt at 7:35', 'About 15 minutes'],
    ], 'Nine roses, never ten. A table at eight, and the note is yours to send.'),
    CZ: en('Prague', 'Google Maps, a florist and the tram', ['Tereza', 'Jakub'], ['cs', 'Dnes máme výročí a úplně mi vypadlo z hlavy.', 'It’s our anniversary today and I completely forgot.'], [
      ['table', 'A table for two at 7 in Vinohrady', 'Found on Google Maps'], ['flowers', 'Seven tulips by 5', 'An odd number, from a florist by the metro, 350 Kč'], ['note', 'A note in your words', '„Promiň. Dnes večer jen my dva. V sedm?“'], ['place', 'Up Petřín after', 'The whole city, and hardly anybody else'],
    ], 'Seven tulips, dinner at seven, and Prague from above. The note is yours to send.'),
    HU: en('Budapest', 'Google Maps, a florist and Bolt', ['Anna', 'Bence'], ['hu', 'Ma van az évfordulónk, és teljesen elfelejtettem.', 'It’s our anniversary today and I completely forgot.'], [
      ['flowers', 'Seven roses by 5', 'An odd number, from a florist on the körút, 9 000 Ft'], ['table', 'A table for two at 7:30 in Újlipótváros', 'Found on Google Maps'], ['note', 'A note in your words', '„Ne haragudj. Ma este csak mi ketten. Fél nyolc?”'], ['place', 'Along the Danube after', 'The Parliament lit up on the other side'],
    ], 'Seven roses, dinner at half past seven, and the river after. The note is yours to send.'),
    RO: en('Bucharest', 'A florist, a phone call and Bolt', ['Ioana', 'Andrei'], ['ro', 'Azi e aniversarea noastră și am uitat complet.', 'It’s our anniversary today and I completely forgot.'], [
      ['flowers', 'Seven roses by 6', 'An odd number, always, 140 lei'], ['table', 'A table for two at 8 in Cotroceni', 'One call away from booked'], ['note', 'A note in your words', '„Iartă-mă. În seara asta suntem doar noi. La opt?”'], ['ride', 'Bolt at 7:35', 'About 15 minutes'],
    ], 'Seven roses, never six. A table at eight, and the note is yours to send.'),
    GR: en('Athens', 'A florist, a phone call and the Metro', ['Eleni', 'Nikos'], ['el', 'Σήμερα είναι η επέτειός μας και το ξέχασα τελείως.', 'It’s our anniversary today and I completely forgot.'], [
      ['flowers', 'Flowers by 7', 'From a florist in Koukaki, 30 €'], ['table', 'A table for two at 9:30 in Pangrati', 'One call away from booked, at the hour Athens eats'], ['note', 'A note in your words', '«Συγγνώμη. Απόψε μόνο οι δυο μας. Εννιάμισι;»'], ['place', 'Filopappou Hill after', 'The Acropolis lit up, and somewhere to sit'],
    ], 'Flowers by seven, dinner at half past nine, and the Acropolis after. The note is yours to send.'),
    DE: en('Berlin', 'OpenTable, a florist and the U-Bahn', ['Lena', 'Jonas'], ['de', 'Heute ist unser Jahrestag und ich hab’s komplett vergessen.', 'It’s our anniversary today and I completely forgot.'], [
      ['table', 'A table for two at 7:30 in Neukölln', 'On OpenTable, and 7:30 means 7:30'], ['flowers', 'Eleven tulips by 6', 'An odd number, from a florist on the way, €20'], ['note', 'A note in your words', '„Tut mir leid. Heute Abend gehört dir. Halb acht?“'], ['train', 'Home on the U-Bahn', 'A reminder before the last train'],
    ], 'Eleven tulips, a table at half past seven, and nobody is late. The note is yours to send.'),
    AT: en('Vienna', 'TheFork, Fleurop and the U-Bahn', ['Anna', 'Lukas'], ['de', 'Heut ist unser Jahrestag und ich hab’s komplett vergessen.', 'It’s our anniversary today and I completely forgot.'], [
      ['table', 'A Beisl in Neubau at 7:30', 'On TheFork, the kind with a good schnitzel'], ['flowers', 'Eleven roses by 6', 'An odd number, from Fleurop, €45'], ['note', 'A note in your words', '„Verzeih. Heut Abend gibt’s nur uns zwei. Halb acht?“'], ['place', 'One last coffee after', 'In a Kaffeehaus that’s open late, two spoons and a slice of cake'],
    ], 'Eleven roses, a Beisl at half past seven, and cake for two. The note is yours to send.'),
  },
  de: {
    DE: de('Berlin', 'OpenTable, Blumenladen und U-Bahn', ['Lena', 'Jonas'], ['de', 'Heute ist unser Jahrestag und ich hab’s komplett vergessen.'], [
      ['table', 'Tisch für zwei um 19:30 Uhr in Neukölln', 'Auf OpenTable, und halb acht heißt halb acht'], ['flowers', 'Elf Tulpen bis 18 Uhr', 'Ungerade, vom Blumenladen auf dem Weg, 20 €'], ['note', 'Eine Nachricht in deinen Worten', '„Tut mir leid. Heute Abend gehört dir. Halb acht?“'], ['train', 'Mit der U-Bahn heim', 'Eine Erinnerung vor der letzten Bahn'],
    ], 'Durchatmen. Elf Tulpen, ein Tisch um halb acht, und die Nachricht schickst du selbst.'),
    AT: de('Wien', 'TheFork, Fleurop und die U-Bahn', ['Anna', 'Lukas'], ['de', 'Heut ist unser Jahrestag und ich hab’s komplett vergessen.'], [
      ['table', 'Ein Beisl in Neubau um 19:30 Uhr', 'Auf TheFork, eins mit gutem Schnitzel'], ['flowers', 'Elf Rosen bis 18 Uhr', 'Ungerade, von Fleurop, 45 €'], ['note', 'Eine Nachricht in deinen Worten', '„Verzeih. Heut Abend gibt’s nur uns zwei. Halb acht?“'], ['place', 'Danach noch ins Kaffeehaus', 'Ein Stück Torte, zwei Gabeln'],
    ], 'Passt schon. Elf Rosen, ein Beisl um halb acht, und die Torte teilt ihr euch.'),
  },
  ko: {
    KR: at('ko', '서울', '캐치테이블, 네이버 지도, 카카오 T', ['서연', '지훈'], ['ko', '오늘 100일인데 완전히 잊고 있었어…'], [
      ['table', '성수동 저녁 7시, 두 자리', '캐치테이블에 남은 마지막 자리'], ['flowers', '6시까지 꽃다발', '네이버 지도에서 찾은 꽃집, 45,000원'], ['gift', '커플링 보러 가기', '식당에서 두 골목, 한 시간 먼저'], ['note', '내 말투 그대로 쓴 메시지', '“오늘 100일이야. 저녁 비워 둘 수 있어?”'],
    ], '100일은 한 번뿐이니까요. 6시까지 꽃, 그다음 반지, 7시엔 저녁. 메시지는 직접 보내면 돼요.'),
  },
  es: {
    AR: es('Buenos Aires', 'Google Maps, WhatsApp y Cabify', ['Martina', 'Joaquín'], ['es', 'Hoy es nuestro aniversario y me olvidé por completo.'], [
      ['table', 'Mesa para dos a las 21:30 en Palermo', 'A la hora en que se cena acá, a un WhatsApp de reservarla'], ['flowers', 'Flores antes de las 19', 'Del puesto de la esquina'], ['note', 'Un mensaje con tus palabras', '«Perdón. Esta noche es nuestra. ¿Nueve y media?»'], ['place', 'Un helado después', 'Dos cucharitas, y a caminar'],
    ], 'Tranqui. Flores antes de las siete, cena a las nueve y media, y el mensaje lo mandás vos.'),
    CO: es('Bogotá', 'Rappi, Google Maps y Uber', ['Mariana', 'Samuel'], ['es', 'Hoy es nuestro aniversario y se me olvidó por completo.'], [
      ['flowers', 'Rosas antes de las 5', 'Por Rappi, $70.000'], ['table', 'Mesa para dos a las 8 en Chapinero', 'La encontré en Google Maps'], ['note', 'Un mensaje con tus palabras', '«Qué pena, mi amor. Esta noche es de los dos. ¿A las ocho?»'], ['ride', 'Uber a las 7:15', 'Temprano, por el trancón'],
    ], 'Listo. Rosas antes de las cinco, cena a las ocho, y el mensaje lo mandas tú.'),
    CL: es('Santiago', 'Google Maps, Falabella y el Metro', ['Isidora', 'Benjamín'], ['es', 'Hoy es nuestro aniversario y se me olvidó por completo.'], [
      ['table', 'Mesa para dos a las 20:30 en Barrio Italia', 'La encontré en Google Maps'], ['flowers', 'Flores antes de las 18', 'De una florería en Providencia, $25.000'], ['note', 'Un mensaje con tus palabras', '«Perdón. Esta noche somos los dos. ¿Ocho y media?»'], ['train', 'De vuelta en Metro', 'Un aviso antes del último tren'],
    ], 'Tranqui. Flores antes de las seis, cena a las ocho y media, y el mensaje lo mandas tú.'),
    PE: es('Lima', 'Google Maps, Yape y Uber', ['Luciana', 'Thiago'], ['es', 'Hoy es nuestro aniversario y me olvidé por completo.'], [
      ['table', 'Mesa para dos a las 8 en Barranco', 'La encontré en Google Maps'], ['flowers', 'Flores antes de las 6', 'De una florería en Miraflores, S/ 90'], ['note', 'Un mensaje con tus palabras', '«Perdón. Esta noche es de los dos. ¿A las ocho?»'], ['place', 'El Puente de los Suspiros después', 'Se cruza aguantando la respiración'],
    ], 'Tranquilo todo. Flores antes de las seis, cena a las ocho, y el mensaje lo mandas tú.'),
  },
  fr: {
    BE: at('fr', 'Bruxelles', 'Resengo, une boîte de pralines et le tram', ['Louise', 'Arthur'], ['fr', 'C’est notre anniversaire ce soir et j’ai complètement oublié.'], [
      ['table', 'Une table pour deux à 19 h 30 à Ixelles', 'Sur Resengo'], ['gift', 'Un ballotin de pralines', 'De la bonne maison, pas de l’aéroport, 24 €'], ['note', 'Un mot avec tes mots', '« Pardon. Ce soir, c’est nous deux. 19 h 30 ? »'], ['train', 'Le tram pour rentrer', 'Un rappel avant le dernier'],
    ], 'Respire. Des pralines, un long dîner et le tram pour rentrer. Le mot, c’est toi qui l’envoies.'),
  },
};
