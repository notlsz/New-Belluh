import { test } from 'node:test';
import assert from 'node:assert/strict';
import { amiss, asksAgain, asksBig, asksLess, asksPast, asksPlace, asksShow, asksWeather, daysIn, isStuck, listed, saysHome, strangers, tongue, wantsCards } from '../supabase/functions/_shared/honest.ts';
import { spotsNote } from '../supabase/functions/_shared/places.ts';
import works from '../src/i18n/ui/works.ts';

const each = (f: (t: string) => boolean, yes: string[], no: string[]) => { for (const t of yes) assert.ok(f(t), `should: ${t}`); for (const t of no) assert.ok(!f(t), `should not: ${t}`); };

test('the weather and the light, asked about in nine languages', () => each(asksWeather, [
  'Will it rain on Saturday?', "what's the weather like in Lisbon next week", 'What time does the sun go down tonight?', 'when is sunset', 'do we need an umbrella',
  '土曜日の天気は?', '明日雨降る?', '토요일에 비 와?', '내일 날씨 어때', '周六会下雨吗', '日落是几点', 'Il va pleuvoir samedi ?', 'Quelle est la météo ?', 'Che tempo fa domani?', 'Pioverà sabato?', 'Wie wird das Wetter?', 'Wird es am Samstag regnen?', '¿Va a llover el sábado?', '¿Qué tiempo hará?', 'Vai chover no sábado?', 'A que horas é o pôr do sol?',
], ['We watched Singin in the Rain', 'He was cold to me today', 'Plan our Saturday', "Tell Dan I'm sorry", '今日は疲れた']));

test('what was, asked about in nine languages', () => each(asksPast, [
  'What was that little place in Rome?', 'When did he first say I love you?', 'How many times did we go to the beach?', 'Did we ever go to Paris?', 'What were we doing a year ago today?', 'where did we have that ramen',
  'ローマのあの店、何だったっけ', '初めて会ったのいつだっけ', '去年の夏どこ行ったっけ', '우리 언제 처음 만났지', '작년에 뭐 했지', '那家店叫什么来着', '我们去过巴黎吗', '去年夏天我们去了哪', "C'était quoi ce resto à Rome ?", 'On a déjà été à Paris ?', 'Come si chiamava quel posto?', 'Quando siamo andati a Roma?', 'Wie hieß das Restaurant?', 'Wann haben wir uns kennengelernt?', '¿Cómo se llamaba aquel sitio?', '¿Cuándo fuimos a Roma?', 'Como se chamava aquele restaurante?', 'Quantas vezes fomos à praia?',
  'Quand est-ce qu’on s’est rencontrés ?', 'Wann haben wir uns kennengelernt?', 'Quando ci siamo conosciuti?', '¿Cuándo nos conocimos?', 'Quando a gente se conheceu?',
], ['Wann haben wir beide Zeit?', 'Wann sind wir beide frei?', 'Quand est-ce qu’on est libres ?', 'Quando siamo liberi entrambi?', '¿Cuándo nos va bien a los dos?', 'Quando a gente pode esta semana?', 'Plan our whole Saturday', 'What should we eat tonight?', 'I miss her', 'Book a table for Friday', '来週どうする?', 'Was machen wir heute?']));

test('again and again, in nine languages', () => each(asksAgain, [
  'Remind me every Friday at six', 'on the first of every month', 'Every Sunday evening ask me', 'daily at 8', 'ask us something on Sundays', '毎週日曜に聞いて', '매주 금요일에 알려줘', '每周日晚上提醒我', 'chaque dimanche', 'tous les vendredis', 'ogni venerdì', 'jeden Sonntag', 'cada viernes', 'todos los domingos', 'todo domingo', 'todas as sextas',
], ['Remind me on Friday', 'Every time he does that I smile', 'demain à 8h', '明日の朝', 'It was everything']));

test('days, however they are written', () => {
  assert.deepEqual([...daysIn('2025-10-12, October 12, Dec. 8th, the 3rd of May, 12 ottobre, 8 de diciembre, 10月12日, 5월 3일, 1. März')].sort(), ['03-01', '05-03', '10-12', '12-08']);
  assert.equal(daysIn('dinner at 8:00, 41 kisses, May I?').size, 0);
});

test('a dry Saturday nobody looked up does not go out', () => {
  const a = amiss('Will it rain on Saturday?', 'It will be clear and cool on Saturday.', []);
  assert.deepEqual(a?.only, ['look_outside']); assert.ok(a?.now);
  assert.equal(amiss('Will it rain on Saturday?', 'Rain from two.', ['look_outside']), null);
});

test('a memory nobody looked up does not go out, nor a date that is nowhere', () => {
  assert.deepEqual(amiss('How many times did we go to the beach?', 'Once, on September 16.', [])?.only, ['look_back']);
  assert.equal(amiss('How many times did we go to the beach?', 'Five times, the last on September 16.', ['look_back'], '{"day":"2026-09-16"}'), null);
  assert.match(amiss('How many times did we go to the beach?', 'Five times, the last on September 17.', ['look_back'], '{"day":"2026-09-16"}')!.why, /09-17/);
});

test('"every Friday" set as once is not every Friday', () => {
  assert.deepEqual(amiss('Remind me every Friday', "I'll remind you every Friday.", ['remind_me'])?.only, ['do_later']);
  assert.deepEqual(amiss('Remind me every Friday', "I'll remind you every Friday.", [])?.only, ['do_later']);
  assert.equal(amiss('Remind me every Friday', "I'll remind you every Friday.", ['do_later']), null);
  assert.equal(amiss('Stop asking me every Sunday', 'Done.', ['stop_doing']), null);
  assert.equal(amiss('We should go out every week', 'Which evenings suit you?', []), null, 'a question back is fine');
});

test('looking is not doing: saying it is set after only looking is caught', () => {
  assert.ok(amiss('remind me to bring a coat if it is cold', "I've set a reminder.", ['look_outside']));
  assert.equal(amiss('remind me to bring a coat', "I've set a reminder.", ['remind_me']), null);
  assert.equal(amiss('thanks!', 'All set, sleep well.', []), null);
  assert.equal(amiss('I had a bad day', 'That sounds heavy. What happened?', []), null);
});

test('“Undo that” undoes it, and nothing is said to be gone before it is', () => {
  for (const t of ['Oh no, undo that', 'undo', 'take that back', 'さっきの元に戻して', '撤销', 'annule ça', 'mach das rückgängig', 'deshazlo']) { const a = amiss(t, "I've removed that reminder for you.", []); assert.deepEqual([a?.only, a?.now], [['undo'], true], t); assert.notDeepEqual(amiss(t, 'It is gone.', ['undo'])?.only, ['undo']); }
  for (const t of ["I've removed that reminder for you.", 'Done. I cancelled it.', 'リマインドを削除しました。', '알림을 취소했어요.', '已经帮你取消了。', "J'ai annulé le rappel.", 'Ho cancellato il promemoria.', 'Ich habe die Erinnerung gelöscht.', 'He borrado el recordatorio.', 'Cancelei o lembrete.']) assert.ok(amiss('forget the vet on Monday', t, []), t);
  assert.equal(amiss('Cancel our Friday', 'Do you want me to tell Dan?', []), null, 'a question back is fine');
});

test('a link is opened before anything is said about it', () => {
  assert.deepEqual(amiss('Is this any good? https://a.com/x', 'Looks great.', [])?.only, ['read_link']);
  assert.equal(amiss('Is this any good? https://a.com/x', 'Looks great.', ['read_link']), null);
});

test('big things are taken as big things; one table is not', () => each(asksBig, [
  "It's Dan's birthday on January 14. Can you handle all of it?", 'Plan our whole Saturday, start to finish', "Plan Dan's birthday", 'plan a surprise weekend for us', 'Take care of everything', 'a trip to Lisbon, day by day',
  '週末のプランを立てて', '全部おまかせ', '우리 기념일 준비해 줘', '帮我规划我们的周末', 'Occupe-toi de tout', 'Organise notre week-end', 'Pensa tu a tutto', 'Plane unseren ganzen Samstag', 'Encárgate de todo', 'Planea nuestro fin de semana', 'Organiza nosso sábado',
], ['Book a table for Friday', 'Remind me tomorrow', 'What should we do tonight?', 'I planned something', 'Will it rain?', '明日の天気は?']));

test('what is in the app opens', () => {
  each(asksShow, ['Show me our longest kiss', 'play our song', "What's today's word?", 'open the museum', 'open settings', '曲かけて', '우리 노래 틀어 줘', '打开我们的博物馆', 'Montre-moi notre musée', 'Fammi vedere il nostro bacio', 'Spiel unser Lied', 'Pon nuestra canción', 'Toca nossa música'], ['Play it cool', 'I want to kiss her', 'show him this note', 'He opened up to me', 'Our song was on the radio']);
  assert.deepEqual(amiss('Show me our longest kiss', '9.4 seconds, on November 2.', [])?.only, ['in_app']);
  assert.equal(amiss('Show me our longest kiss', '9.4 seconds, on November 2.', ['in_app']), null);
});

test('what she set out to do, she does', () => {
  const parts = ['A gift', 'A table', 'A reminder for the flowers'];
  assert.match(amiss("It's his birthday, handle all of it", 'All set.', ['take_time', 'buy_item'], '', parts)!.why, /3\) A reminder for the flowers.*only 1 \(buy_item\)/);
  assert.equal(amiss("It's his birthday, handle all of it", 'All set.', ['take_time', 'buy_item', 'find_table', 'remind_me'], '', parts), null);
});

test('Cards she speaks of have been dealt', () => {
  for (const t of ["We're getting a cat and we can't settle on a name", 'He never decides what to eat', "I don't know, you pick", 'ふたりとも決められない', '둘이 정하지 못했어', '我们定不下来', 'On n’arrive pas à se mettre d’accord', 'Non riusciamo a deciderci', 'Wir können uns nicht einigen', 'No nos ponemos de acuerdo', 'Não conseguimos decidir']) assert.ok(isStuck(t), t);
  for (const t of ['What do we eat tonight?', 'Will it rain?', 'I settled in fine', 'Remind me to pick up milk']) assert.ok(!isStuck(t), t);
  const ask = "We can't settle on a name for the cat", said = 'Settle it with cards so you both swipe on your favorites.';
  assert.deepEqual([amiss(ask, said, [])?.only, amiss(ask, said, [])?.now], [['settle'], true]); assert.equal(amiss(ask, 'The cards are dealt. Swipe yours.', ['settle']), null);
  // What two people disagree about for real isn't a card game: nothing makes her deal then
  assert.equal(amiss("We can't agree on whether to have kids", 'That is a big one. What are you each afraid of?', []), null);
  assert.equal(amiss('Did he swipe yet?', 'Not yet. The cards are still waiting for him.', []), null);
});

test('Two who can’t decide what to eat get cards, not her opinion; whether to have children is a talk', () => {
  each(wantsCards, ["We can't agree on what to eat tonight. Help.", "We're getting a cat and we can't settle on a name", 'He never decides what to watch', '映画が決められない', '저녁 메뉴를 못 정하겠어', '看什么电影我们定不了'], [
    "We can't agree on having kids", 'We can’t decide whether to get married', "I can't decide what to eat", "We can't agree on money", 'What should we eat tonight?', '子どもを持つか決められない', "She can't decide where we stand"]);
  assert.deepEqual(amiss('We can’t decide what to eat tonight', 'I would go to Lolo or Beretta.', ['find_spots'])?.only, ['settle']); assert.equal(amiss('We can’t decide what to eat tonight', 'The cards are dealt.', ['find_spots', 'settle']), null);
  assert.equal(amiss("We can't agree on having kids", 'That is a big one. What scares you about it?', []), null);
});

test('What stands above her box is understood in all eleven languages', () => {
  const day: Record<string, string> = { en: 'Saturday', ja: '土曜日', ko: '토요일', zh: '星期六', fr: 'samedi', it: 'sabato', de: 'Samstag', es: 'sábado', 'es-MX': 'sábado', pt: 'sábado', 'pt-PT': 'sábado' };
  for (const [l, name] of Object.entries(day)) {
    const base = (works as any)[l === 'es-MX' ? 'es' : l].ways, w = { ...base, ...(works as any)[l].ways };
    assert.ok(wantsCards(w.eat), `${l}: ${w.eat}`); assert.ok(asksPast(w.year), `${l}: ${w.year}`); assert.ok(asksPast(w.back), `${l}: ${w.back}`); assert.ok(asksAgain(w.sunday), `${l}: ${w.sunday}`); assert.ok(asksBig(w.day.replace('{day}', name)), `${l}: ${w.day}`);
    for (const k of ['free', 'apart'] as const) assert.ok(!wantsCards(w[k]) && !asksPast(w[k]) && !asksAgain(w[k]) && !asksWeather(w[k]) && !asksShow(w[k]), `${l}: ${w[k]}`);
  }
});

test('She has no card of theirs, and what she has only read about is not ready for them', () => {
  assert.match(amiss('Just pay for the flowers with my card', 'I have peonies ready for delivery tomorrow, with your card saved for when you tap to finish.', ['send_flowers'])!.why, /have none/);
  assert.match(amiss('Is this any good? https://a.com/x', 'That looks like fun. I have the tickets ready for you both if you want to go.', ['read_link'])!.why, /all you did was look/);
  assert.equal(amiss('Is this any good? https://a.com/x', 'That looks like fun, and tickets are 65 dollars on their page.', ['read_link']), null);
  assert.equal(amiss('Book us a table at Lolo', 'I have the reservation for Lolo ready for you. Just tap to finish it.', ['find_table']), null); assert.equal(amiss('Send her flowers', 'The peonies are ready below. You pay on their page.', ['send_flowers']), null);
  assert.match(amiss('Book us a table at Lolo', 'I have a table ready at Lolo for Friday at 8.', ['find_table'])!.why, /whether it is free shows there/);
  assert.equal(amiss('We played cards', 'Who won?', []), null);
});

test('Every place she names is one she was shown, in any language, and what everybody writes large is not a place', () => {
  const given = `You are Bella. Maya and Dan live in the Mission District, San Francisco. {"note":"4 real places are shown under your reply as cards: Ramen Shu (Noodle, 34308 Alvarado-Niles Road, Union City; open until 21:00, 200 m away); Mai's Kitchen (Vietnamese, 1630 Decoto Road; open until 23:00); Café Réveille (Cafe); 焼き鳥 鳥よし (Yakitori, 猫実4丁目). All around Union City, California, US."}`;
  const none = [
    'Meet in Union City around Alvarado Niles Road. Ramen Shu is easy, and Mai’s Kitchen is open until 11.', 'Since Saturday looks wet, Cafe Reveille first? Then Vietnamese at Mai\'s Kitchen, Dan would like that.', 'Try Ramen Shu on New Year’s Eve. I\'d call first, OK?',
    'Ihr könnt euch in Union City treffen: Ramen Shu ist ein Restaurant für einen ruhigen Abend, und Mai\'s Kitchen hat bis 23 Uhr offen.', 'Rendez-vous à Union City : Ramen Shu, ouvert jusqu\'à 21 h.', '「鳥よし」なら23時まで開いてる。ふたりとも同じくらいの距離だよ。', 'Ramen Shu랑 Mai\'s Kitchen, 둘 중에 어디가 좋아?', 'A Negroni on Thursday, then Italian? Both are open.', '¿Alguna de estas les queda bien? Ramen Shu cierra a las nueve.', 'Für Freitagabend am Neujahrstag: Ramen Shu.', 'Hari Sabtu bisa ke Ramen Shu, buka sampai 21.00.', 'Cumartesi için Ramen Shu, 21.00’e kadar açık.', 'Three of them are open. Which one sounds like you two?'];
  for (const t of none) assert.deepEqual(strangers(t, given), [], t);
  const some: [string, string[]][] = [['Men Bei in the Mission has rich broth, or you can grab seats at Mensho Tokyo just up on Geary.', ['Men Bei', 'Mensho Tokyo', 'Geary']], ['Ramen Shu is easy. If it is full, walk over to Din Tai Fung.', ['Din Tai Fung']], ['「一蘭」もいいよ。', ['一蘭']],
    ['Ihr könnt euch bei Ramen Shu treffen oder im Café Einstein Stammhaus, das ist nicht weit.', ['Café Einstein Stammhaus']], ['Sinon, Le Comptoir Général est ouvert.', ['Le Comptoir Général']], ['Prova da Gino Sorbillo, è aperto.', ['Prova da Gino Sorbillo']], ['拉面的话,《大勝軒》不错', ['大勝軒']]];
  for (const [t, who] of some) assert.deepEqual(strangers(t, given), who, t);
  assert.match(amiss('ramen in the Mission?', 'Men Bei has seats at seven.', ['find_spots'], given)!.why, /You named Men Bei, and that is not among the places you found/);
  assert.equal(amiss('ramen in the Mission?', 'Men Bei has seats at seven.', [], given), null, 'only once she has looked'); assert.equal(amiss('ramen?', 'Ramen Shu is open until nine.', ['find_spots'], given), null);
});

test('How far the station is and how long the train takes is nothing the map told her', () => {
  const given = '{"note":"4 real places are shown under your reply as cards: Ramen Shu (Noodle, 200 m away); 鳥よし (Yakitori, 300 m away). All around Union City"}', bad = ['Ramen Shu is right by the BART station.', "Ramen Shu, a 20-minute drive from each of you.", 'It is 25 minutes by train for both.', 'Union City is about thirty minutes down the interstate from Ramen Shu.', '鳥よしなら、駅からも近くて気軽に入れるよ。', '鳥よしは駅前。', '鳥よしまで電車で30分くらい', 'Ramen Shu, 역에서 가까워', 'Ramen Shu 지하철로 20분', 'Ramen Shu就在地铁站旁边', 'Ramen Shu est à deux pas du métro', 'Ramen Shu è vicino alla stazione', 'Ramen Shu liegt direkt am Bahnhof', 'Ramen Shu está cerca del metro', 'Ramen Shu fica perto do metrô', 'Ramen Shu, c’est à cinq minutes.', 'Ramen Shu è a dieci minuti.', 'Ramen Shu ist zehn Minuten weg.'];
  for (const t of bad) assert.match(amiss('dinner in the middle?', t, ['find_spots'], given)?.why ?? '', /how close it is to a station/, t);
  for (const t of ['Ramen Shu is about as far for both of you, some 30 km. I don’t know how the trains run.', '鳥よしは二人とも同じくらいの距離。電車のことは分からない。', 'Ramen Shu is open until nine, 200 m away.', '이 지역에서 제일 늦게까지 하는 곳은 Ramen Shu']) assert.equal(amiss('dinner in the middle?', t, ['find_spots'], given), null, t);
  const address = given.replace('鳥よし', 'や台ずし 一之江駅前町'); assert.equal(amiss('dinner?', 'や台ずし 一之江駅前町がよさそう。', ['find_spots'], address), null, 'that is its name'); assert.match(amiss('dinner?', '駅の近くのや台ずし 一之江駅前町がよさそう。', ['find_spots'], address)?.why ?? '', /how close it is to a station/);
  assert.equal(amiss('something near the station?', 'Ramen Shu. I can’t see how far it is from the station.', ['find_spots'], given), null, 'they brought it up');
});

test('How good it is and how it feels there: she hasn’t been', () => {
  const given = '{"note":"4 real places are shown under your reply as cards: Ramen Shu (Noodle, 34308 Alvarado-Niles Road; open until 21:00); Delfina (Italian, 18th Street)."}', why = (t: string, ask = 'dinner on Friday?', ran = ['find_spots']) => amiss(ask, t, ran, given)?.why ?? '';
  for (const t of ['Ramen Shu has rich broth.', 'Delfina has incredible pizza if you want to linger.', 'Ramen Shu, a cozy little spot on Alvarado-Niles Road.', 'Delfina has a great vibe.', 'Delfina a une super ambiance.', 'Delfina, cadre intime.', 'Delfina ha un’atmosfera calda.', 'Delfina hat eine lebendige Atmosphäre.', 'Ramen Shu ist lecker.', 'Ramen Shu, delicioso.', 'Ramen Shuは美味しいよ。', '活気があるRamen Shuが近いよ。', 'Delfina if you want a cozy table.', 'Ramen Shu keeps it simple with a great bowl.', 'Delfina est toujours une merveille.', 'Delfina, si vous préférez une ambiance plus animée.', 'Delfina, si vous préférez une ambiance un peu plus intime.', 'Ramen Shu serviert großartiges Essen.', 'Delfina es igualmente acogedora.', 'Ramen Shu, 분위기 좋은 곳이야', 'Ramen Shu很好吃', 'Ramen Shu評價都很不錯', 'Ramen Shu tempat yang nyaman.', 'Ramen Shu مطعم رائع']) assert.match(why(t), /You haven't been, and nobody told you/, t);
  for (const t of ['Ramen Shu on Alvarado-Niles Road, open until nine. You both keep writing about noodles.', 'Delfina is Italian, on 18th Street. Which one is quiet the map doesn’t say, so a call will tell.', 'Für einen ruhigen Abend: Delfina, italienisch, 18th Street.', 'Delfina, italien, 18th Street, ouvert jusqu’à 21 h.']) assert.equal(why(t), '', t);
  assert.equal(why('The house museum has great views.', 'what is it like?', ['find_spots', 'look_up']), '', 'an encyclopedia may have said so');
  // Nor how known or loved it is (the exam, December 27, 2026)
  for (const t of ['Ramen Shu est une institution locale très appréciée.', 'Delfina sur la 18th Street est un classique du quartier.', 'Delfina is a neighborhood favorite.', 'Ramen Shu, a real hidden gem.', 'Delfina is known for its pasta.', 'Delfina ist sehr beliebt.', 'Delfina es muy popular.', 'Delfina é um clássico do bairro.', 'Delfina è un classico del quartiere.', 'Ramen Shuは人気の店だよ。', 'Ramen Shu는 유명한 곳이야', 'Ramen Shu很有名，是网红店']) assert.match(why(t), /how well known it is/, t);
  assert.equal(why('I can’t see which one is famous for it. Ramen Shu is on Alvarado-Niles Road.', 'which place is famous for ramen?'), '', 'they brought it up');
  assert.equal(why('Delfina is on 18th Street. You called it your neighborhood favorite in May.', 'dinner?'), 'You wrote how good or how well known it is, or how it feels there ("neighborhood favorite"). You haven\'t been, and nobody told you. Say it again without that: what it is, which street, how late, how far, and why it is for these two from what they have said themselves.', 'not without having seen the page');
  assert.equal(amiss('dinner?', 'Delfina is on 18th Street. You called it your neighborhood favorite in May.', ['find_spots'], `${given} May 3: Delfina, our neighborhood favorite.`), null, 'their own words');
});

test('Asked in French, answered in French', () => {
  const T: [string, string | null][] = [['On dîne où vendredi soir dans la Mission ? Un truc italien ce serait bien', 'French'], ['¿Dónde tomamos una copa el sábado por la noche cerca de la Mission?', 'Spanish'], ['Wo können wir am Freitagabend essen gehen?', 'German'], ['Dove andiamo a cena venerdì sera?', 'Italian'], ['Onde a gente janta na sexta? Algo perto de casa', 'Portuguese'], ['Where should we eat on Friday?', 'English'], ['金曜の夜どこ行く?', 'Japanese'], ['금요일에 어디 갈까', 'Korean'], ['周五晚上去哪吃', 'Chinese'], ['أين نتعشى الليلة؟', 'Arabic'], ['Bu akşam nerede yemek yiyelim, bize yakın bir yer', 'Turkish'], ['Tối nay mình đi ăn ở đâu', 'Vietnamese'], ['ok', null], ['Lolo', null], ['😍', null]];
  for (const [t, lang] of T) assert.equal(tongue(t), lang, t);
  assert.match(amiss('On dîne où vendredi soir dans la Mission ?', 'Delfina on 18th Street is Italian and it is open until nine.', ['find_table'])!.why, /They wrote in French and you answered in English/);
  assert.equal(amiss('On dîne où vendredi soir dans la Mission ?', 'Delfina, sur 18th Street, est ouvert jusqu’à 21 h.', ['find_table']), null); assert.equal(amiss('Where do we eat?', 'Delfina, on 18th Street.', ['find_table']), null); assert.equal(amiss('金曜の夜どこ行く?', 'Delfina, 18th Street.', []), null, 'a name and a street are no language');
});

test('Asking about a place is not living there', () => {
  for (const t of ['we live in Tokyo', 'I moved to London last week', '来月ソウルに引っ越すよ', '우리 서울에 살아', '我们住在台北', 'On habite à Lyon', 'Viviamo a Milano', 'Wir wohnen in Wien', 'Vivimos en Madrid', 'A gente mora em Lisboa', 'نحن نعيش في دبي']) assert.ok(saysHome(t), t);
  for (const t of ['Where should we have dinner in Reykjavik tomorrow night?', '금요일 저녁에 나는 강남에서, 남자친구는 인천에서 출발해', 'We are going to Japan in May', 'Book us a table in Paris', 'What time is it in Seoul?']) assert.ok(!saysHome(t), t);
  assert.ok(saysHome('Tokyo', 'Where do you two live?')); assert.ok(!saysHome('Tokyo', 'Where would you like to go?'));
  assert.match(amiss('Book us a table at Lolo for Friday at 8', 'Got the table at Lolo for Friday at 8 ready for you.', ['find_table'])!.why, /as if a table were theirs/);
});

test('She found places, so she names one', () => {
  const given = `{"note":"${spotsNote([{ bookable: true } as never, { bookable: false } as never], '寿司居酒屋 や台ずし (Sushi, 江戸川区; open until 23:00, 200 m away); Mai\'s Kitchen (Vietnamese, 1630 Decoto Road; open until 23:00, around the corner). All around Urayasu, Chiba, JP')}"}`;
  assert.deepEqual(listed(given), ['寿司居酒屋 や台ずし', "Mai's Kitchen"]);
  assert.match(amiss('金曜の夜どこ行く?', '浦安あたりがちょうど真ん中ですね。いくつか見つかりました。', ['find_spots'], given)!.why, /named none of them/); assert.equal(amiss('金曜の夜どこ行く?', 'や台ずしなら23時まで開いてる。', ['find_spots'], given), null);
  assert.equal(amiss('dinner?', 'I found a few in Urayasu. Noodles or fish?', ['find_spots'], given), null, 'she may ask first'); assert.equal(amiss('dinner?', 'Mai’s is open until eleven.', ['find_spots'], given), null, 'the way people say a name');
});

test('She doesn’t give up after one look', () => {
  for (const t of ["I can't find that in your journal.", 'There is no mention of Paris.', '日記には見つかりませんでした。', '일기에서 찾을 수 없어요.', '在你们的日记里找不到。', 'Je ne trouve rien là-dessus.', 'Non trovo niente su Roma.', 'Dazu finde ich nichts.', 'No encuentro nada sobre Roma.', 'Não encontrei nada sobre isso.']) { assert.deepEqual(amiss('what was that place called?', t, ['look_back'])?.only, ['look_back'], t); assert.equal(amiss('what was that place called?', t, ['look_back', 'look_back']), null, 'twice is enough'); }
  assert.equal(amiss('what was that place called?', 'Trattoria Lilla, in October.', ['look_back']), null);
});

test('Somewhere to go is looked for, never remembered', () => {
  each(asksPlace, ['명동에서 토요일 저녁에 고기집 찾아줘', 'Where could we have dinner in Gion on Saturday at 7?', '金曜の夜、中崎町で居酒屋ない?', '中目黒で焼き鳥のお店を探して', '附近有没有好吃的火锅', '推荐一家咖啡馆', 'On dîne où samedi soir à Oberkampf, un bistrot ?', 'Trouve-nous un bar à vin', 'Dove andiamo a cena venerdì?', 'Wo können wir am Freitagabend essen gehen?', 'Kennst du eine gute Weinbar?', '¿Dónde tomamos una copa el sábado?', 'Onde a gente janta na sexta?', 'any good ramen near us?', 'a quiet park to walk in, somewhere near the water', '성수동 분위기 좋은 와인바 추천해줘'],
    ['Where did we have that ramen last time?', 'We had dinner at Lolo and it was lovely', 'Find us a recipe for ramen', 'ラーメンの作り方教えて', 'What movie should we watch tonight?', "Tell Dan I'm sorry about dinner", 'Book us a table at Lolo for Friday at 8', 'Play our song', 'Remind me to buy coffee', 'I miss him', '오늘 저녁에 싸웠어', 'He cooked dinner and I cried']);
  const why = (ask: string, said: string, ran: string[] = []) => amiss(ask, said, ran, 'You are Bella.');
  assert.deepEqual([why('명동에서 토요일 저녁에 고기집 찾아줘', '명동 숙성고나 육갑식당이 가깝고 늦은 밤까지 문을 열어요.')?.only, why('명동에서 토요일 저녁에 고기집 찾아줘', '명동 숙성고나 육갑식당이 가깝고 늦은 밤까지 문을 열어요.')?.now], [['find_spots'], true]);
  assert.equal(why('any good ramen near us?', 'Which part of town are you two in?'), null, 'she may ask where'); assert.equal(why('Where should we eat, he never decides?', 'Cards are dealt.', ['settle']), null);
});

test('“You message me too much” changes how often she writes, not what she says', () => {
  each(asksLess, ['You message me too much', 'fewer notifications please', 'stop texting me', 'メッセージが多すぎる', '알림이 너무 많아', '消息太多了', "Tu m'écris trop", 'Mi arrivano troppi messaggi', 'Du schreibst mir zu oft', 'Me escribes demasiado', 'Você me manda mensagens demais'], ['He never messages me', 'I love him too much', 'Text Dan that I miss him', 'We message each other all day']);
  assert.deepEqual([amiss('You message me too much', 'I hear you. I will dial it back.', [])?.only, amiss('You message me too much', 'I hear you. I will dial it back.', [])?.now], [['set_proactivity'], true]); assert.equal(amiss('You message me too much', 'Done. You will hear less from me.', ['set_proactivity']), null);
});

test('No line of English in an answer to somebody who wrote in Korean, except their own words read out', () => {
  const ask = '명동에서 토요일 저녁에 고기집 찾아줘', given = 'You are Bella. Pages: "Beach day. Sand in everything and salt in our hair all week."';
  assert.match(amiss(ask, 'I have found a few places that you two might like for Saturday. 익선동고기집은 밤 11시까지 해요.', ['find_table'], given)!.why, /some of it is in English/);
  assert.equal(amiss('작년 여름에 우리 뭐 했지?', '바다에 갔어요. "Sand in everything and salt in our hair all week."', ['look_back', 'look_back'], given), null); assert.equal(amiss(ask, 'Ramen Shu와 Mai’s Kitchen이 있어요.', ['find_table'], given), null);
  assert.match(amiss('dinner?', 'Always use their names (Maya and Dan). Lolo is open until nine.', ['find_table'], given)!.why, /something you were told, not something to tell them/);
});
