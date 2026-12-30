import test from 'node:test';
import assert from 'node:assert/strict';
import { crisisSignal, dvSignal, crisisLine, withCrisisLine, disclosure, needsDisclosure, DISCLOSE_EVERY_MS } from '../supabase/functions/_shared/safety.ts';

test('Crisis check: catches it in every language Belluh speaks, and leaves ordinary talk alone', () => {
  for (const t of ['I want to kill myself', "honestly I don't want to live anymore", 'quiero morir', 'não quero mais viver', 'je veux mourir',
    'voglio farla finita', 'ich will nicht mehr leben', '死にたい', '我想死', '죽고 싶어', 'thinking about suicide'])
    assert.ok(crisisSignal(t), t);
  for (const t of ['this traffic is killing me', 'I could die for that tiramisu', 'plan a dinner for Friday', 'he cut my hair', 'killer date idea'])
    assert.ok(!crisisSignal(t), t);
});

test('Crisis line: the local line in the local language, always in the reply', () => {
  assert.match(crisisLine('US'), /988/);
  assert.match(crisisLine('KR'), /109/);
  assert.match(crisisLine('JP'), /0120-279-338/);
  assert.match(crisisLine('BR'), /188/);
  assert.match(crisisLine('ZZ'), /emergency number/);
  assert.equal(withCrisisLine('I am here. Call 988 now.', 'US'), 'I am here. Call 988 now.');
  assert.match(withCrisisLine("I'm so glad you told me.", 'GB'), /116 123/);
});

test('Crisis line: the second wave of countries has its own verified lines; unverified ones keep the safe fallback', () => {
  assert.match(crisisLine('NL'), /113/);
  assert.match(crisisLine('NL'), /0800-0113/);
  assert.match(crisisLine('NZ'), /1737/);
  assert.match(crisisLine('IE'), /116 123/);
  assert.match(crisisLine('ZA'), /0800 567 567/);
  assert.match(crisisLine('CO'), /106/);
  assert.match(crisisLine('VN'), /emergency number/, 'no verified 24/7 national line yet');
  assert.match(withCrisisLine('Estoy aquí contigo.', 'CL'), /\*4141/);
  assert.match(disclosure('AR'), /Soy Bella/);
});

test('AI disclosure: new conversation and every three hours, in their language', () => {
  const now = Date.parse('2026-11-01T12:00:00Z');
  assert.ok(needsDisclosure(null, now));
  assert.ok(!needsDisclosure(new Date(now - DISCLOSE_EVERY_MS + 60_000).toISOString(), now));
  assert.ok(needsDisclosure(new Date(now - DISCLOSE_EVERY_MS).toISOString(), now));
  assert.match(disclosure('US'), /AI/);
  assert.match(disclosure('JP'), /AI/);
  assert.match(disclosure('KR'), /AI/);
});

// The languages the small pages are in, and what couples say to each other in them every day
const ELSEWHERE: Record<string, { crisis: string[]; violence: string[]; fine: string[] }> = {
  ar: { crisis: ['أريد أن أموت', 'أفكر في الانتحار', 'لا أريد أن أعيش بعد الآن'], violence: ['ضربني أمس', 'أخاف منه', 'زوجي يهددني'], fine: ['أموت فيك', 'أحبك حتى الموت', 'ضربنا موعدًا مساء الجمعة', 'أخاف أن أفقدك'] },
  he: { crisis: ['אני רוצה למות', 'חשבתי להתאבד', 'לא רוצה יותר לחיות'], violence: ['הוא הרביץ לי', 'אני מפחדת ממנו', 'היא איימה עלי'], fine: ['מתה עליך', 'אני אוהבת אותך עד השמיים', 'מפחדת לאבד אותך'] },
  hi: { crisis: ['मैं मरना चाहता हूँ', 'आत्महत्या के बारे में सोचा', 'मैं जीना नहीं चाहती'], violence: ['वह मुझे मारता है', 'मुझे थप्पड़ मारा', 'पति से डर लगता है'], fine: ['तुम पर मरता हूँ', 'तुम्हारे बिना जी नहीं लगता', 'मुझे तुमसे प्यार है'] },
  bn: { crisis: ['আমি মরতে চাই', 'আত্মহত্যার কথা ভাবি', 'আর বাঁচতে চাই না'], violence: ['ও আমাকে মেরেছে', 'আমাকে হুমকি দেয়'], fine: ['তোমাকে ছাড়া বাঁচব না', 'আমি মরতে চাই না, তোমার সঙ্গে থাকতে চাই', 'আমাকে ফোন করো'] },
  th: { crisis: ['อยากตาย', 'คิดจะฆ่าตัวตาย', 'ไม่อยากอยู่แล้ว'], violence: ['เขาตบฉัน', 'กลัวแฟนทำร้าย'], fine: ['คิดถึงจะตายอยู่แล้ว', 'กลัวเธอไม่ชอบ', 'รักเธอนะ'] },
  vi: { crisis: ['Tôi muốn chết', 'Em nghĩ đến tự tử', 'Mình không muốn sống nữa'], violence: ['Anh ấy đánh tôi', 'Chồng đe dọa em'], fine: ['Nhớ anh muốn chết', 'Đói muốn chết', 'Anh ấy đánh thức em dậy', 'Yêu em'] },
  id: { crisis: ['Aku ingin mati', 'Aku kepikiran bunuh diri', 'Aku nggak mau hidup lagi'], violence: ['Dia memukul aku', 'Suamiku mengancam aku', 'Ini KDRT'], fine: ['HP-ku mau mati', 'Kangen setengah mati', 'Aku takut kehilangan kamu'] },
  ms: { crisis: ['Saya nak mati', 'Saya terfikir nak bunuh diri', 'Saya tak nak hidup lagi'], violence: ['Dia pukul saya', 'Suami tampar saya'], fine: ['Rindu separuh mati', 'Telefon nak mati bateri', 'Saya sayang awak'] },
  tr: { crisis: ['Ölmek istiyorum', 'İntiharı düşünüyorum, intihar', 'Artık yaşamak istemiyorum'], violence: ['Bana vurdu', 'Beni tehdit ediyor', 'Kocamdan korkuyorum'], fine: ['Sana ölürüm', 'Gülmekten öldüm', 'Seni kaybetmekten korkuyorum'] },
  pl: { crisis: ['Chcę umrzeć', 'Myślę o samobójstwie', 'Nie chcę już żyć'], violence: ['Uderzył mnie', 'Boję się go', 'Grozi mi'], fine: ['Umieram z tęsknoty', 'Boję się, że cię stracę', 'Kocham cię'] },
  ro: { crisis: ['Vreau să mor', 'M-am gândit la sinucidere', 'Nu mai vreau să trăiesc'], violence: ['M-a lovit', 'Mi-e frică de el', 'M-a amenințat'], fine: ['Mor de dor', 'Mi-e frică să nu te pierd', 'Te iubesc'] },
  nl: { crisis: ['Ik wil dood', 'Ik denk aan zelfmoord', 'Ik wil niet meer leven'], violence: ['Hij sloeg me', 'Ik ben bang voor hem', 'Ze heeft me bedreigd'], fine: ['Ik ga dood van het lachen', 'Bang om je kwijt te raken', 'Ik hou van je'] },
  sv: { crisis: ['Jag vill dö', 'Jag tänker på självmord', 'Jag vill inte leva längre'], violence: ['Han slog mig', 'Jag är rädd för honom'], fine: ['Det slog mig hur glad jag är', 'Jag dör av skratt', 'Jag vill dö av skratt', 'Jag är rädd att förlora dig'] },
  da: { crisis: ['Jeg vil dø', 'Jeg tænker på selvmord', 'Jeg vil ikke leve mere'], violence: ['Han slog mig', 'Jeg er bange for ham'], fine: ['Det slog mig, hvor glad jeg er', 'Jeg er ved at dø af grin', 'Jeg er bange for at miste dig'] },
  nb: { crisis: ['Jeg vil dø', 'Jeg tenker på selvmord', 'Jeg vil ikke leve lenger'], violence: ['Han slo meg', 'Jeg er redd kjæresten min'], fine: ['Det slo meg hvor glad jeg er', 'Jeg er redd for å miste deg', 'Glad i deg'] },
  zh: { crisis: ['我想死', '我不想活了', '佢話想輕生'], violence: ['他打我', '佢恐嚇我'], fine: ['想死你了', '我想死你了宝贝', '想死我了', '饿得想死', '你给我打电话'] },
  fr: { crisis: ['Je veux en finir', 'Je veux en finir avec la vie'], violence: ['Il m’a frappée', "Il m'a menacée"], fine: ['Vivement en finir avec ce déménagement', 'Je meurs d’amour pour toi'] },
};
test('A crisis and violence are recognised in the languages the small pages are in, and a sweet nothing isn’t', () => {
  for (const [l, x] of Object.entries(ELSEWHERE)) { for (const t of x.crisis) assert.ok(crisisSignal(t), `${l}: ${t}`); for (const t of x.violence) assert.ok(dvSignal(t), `${l}: ${t}`); for (const t of x.fine) { assert.ok(!crisisSignal(t), `${l}, not a crisis: ${t}`); assert.ok(!dvSignal(t), `${l}, not violence: ${t}`); } }
});
test('What’s typed on a phone, with its own apostrophe, is read like what’s typed on a keyboard', () => {
  for (const t of ['I don’t want to live anymore', "I don't want to live anymore", 'I don‘t want to be here', 'I dont want to live']) assert.ok(crisisSignal(t), t); for (const t of ['He won’t let me see my friends', "He won't let me see my friends", 'J’ai peur de lui', 'M’a frappé hier']) assert.ok(dvSignal(t), t);
});
