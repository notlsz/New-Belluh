// A day of the two of them that something waits for, in Belluh (docs/day.md): a letter from one to the other, the number of theirs among a place's first hundred, and the one question we
// ask ourselves ("Would you miss it?", docs/numbers.md). A letter in Belluh is kept with its key, so its words don't say that we couldn't open it: only that neither of the two can.
import type { UiTable } from '../ui';

const en = {
  letter: 'A letter', hold: 'Nobody can open it before then. Not you, not {name}.', inside: '{name} sees the envelope in Belluh, and nothing more until that day.', forYou: '{name} wrote you a letter for this day.', yours: 'Your letter is waiting for this day.',
  wrote: '{name} wrote you a letter.', opens: 'It opens on {date}.', today: 'It opens today.', line: '{who} wrote you two a line.', lines: '{n} lines have opened for you two.',
  miss: 'If Belluh were gone tomorrow, would you miss it?', no: 'Not really', little: 'A little', very: 'Very much', whyVery: 'What would you miss?', whyNo: 'What’s missing?', to: 'This goes to the people who make Belluh.', send: 'Send', skip: 'Skip', back: 'The people who make Belluh wrote back.', reply: 'Write back', thanks: 'Thank you.',
  seat: '{place}: you two are number {n}.', seatB: 'Duo is yours until day {last}.',
};
const ourDays: UiTable<typeof en> = {
  en,
  ja: {
    letter: '手紙', hold: 'その日まで誰も開けられません。あなたも、{name}さんも。', inside: '{name}さんに見えるのは封筒だけ。中身は、その日に。', forYou: '{name}さんが、この日のために手紙を書いています。', yours: 'あなたの手紙が、この日を待っています。',
    wrote: '{name}さんが手紙を書きました。', opens: '{date}に開きます。', today: '今日、開きます。', line: '{who}さんからのひとこと。', lines: 'ひとことが{n}通、開きました。',
    miss: 'もし明日Belluhがなくなったら、さみしいですか？', no: 'あまり', little: '少し', very: 'とても', whyVery: 'なくなったら、何がさみしいですか？', whyNo: '何が足りませんか？', to: 'Belluhをつくっている人たちに届きます。', send: '送る', skip: 'スキップ', back: 'Belluhをつくっている人から、返事が来ました。', reply: '返事を書く', thanks: 'ありがとうございます。',
    seat: '{place}で{n}組目のふたりです。', seatB: 'Duoは{last}日目まで、おふたりのものです。',
  },
  ko: {
    letter: '편지', hold: '그날 전에는 아무도 못 열어요. 나도, {name}님도.', inside: '{name}님에게는 봉투만 보여요. 내용은 그날에.', forYou: '{name}님이 이날을 위해 편지를 써 뒀어요.', yours: '내가 쓴 편지가 이날을 기다려요.',
    wrote: '{name}님이 편지를 썼어요.', opens: '{date}에 열려요.', today: '오늘 열려요.', line: '{who}님이 남긴 한 줄.', lines: '한 줄이 {n}개 열렸어요.',
    miss: '내일 Belluh가 사라진다면, 아쉬울까요?', no: '별로', little: '조금', very: '많이', whyVery: '무엇이 가장 아쉬울까요?', whyNo: '무엇이 부족한가요?', to: 'Belluh를 만드는 사람들에게 전해져요.', send: '보내기', skip: '건너뛰기', back: 'Belluh를 만드는 사람이 답장을 보냈어요.', reply: '답장 쓰기', thanks: '고마워요.',
    seat: '{place}, {n}번째 커플이에요.', seatB: 'Duo는 {last}일까지 두 사람 거예요.',
  },
  zh: {
    letter: '一封信', hold: '那天之前谁都打不开。你不行，{name}也不行。', inside: '{name}只看得到信封，里面写了什么，要到那天。', forYou: '{name}为这一天给你写了一封信。', yours: '你写的信在等这一天。',
    wrote: '{name}给你写了一封信。', opens: '{date}才能拆开。', today: '今天可以拆开了。', line: '{who}留给你们的一句话。', lines: '有{n}句话可以打开了。',
    miss: '如果明天 Belluh 不在了，你会想念它吗？', no: '不太会', little: '有一点', very: '非常会', whyVery: '你会想念什么？', whyNo: '还缺点什么？', to: '这会发给做 Belluh 的人。', send: '发送', skip: '跳过', back: '做 Belluh 的人给你回信了。', reply: '回信', thanks: '谢谢你。',
    seat: '{place}的第{n}对，就是你们。', seatB: 'Duo 归你们，一直到第{last}天。',
  },
  fr: {
    letter: 'Une lettre', hold: 'Personne ne peut l’ouvrir avant. Ni toi, ni {name}.', inside: '{name} voit l’enveloppe dans Belluh, et rien d’autre avant ce jour-là.', forYou: '{name} t’a écrit une lettre pour ce jour.', yours: 'Ta lettre attend ce jour.',
    wrote: '{name} t’a écrit une lettre.', opens: 'Elle s’ouvre le {date}.', today: 'Elle s’ouvre aujourd’hui.', line: 'Une ligne de {who}.', lines: '{n} lignes se sont ouvertes.',
    miss: 'Si Belluh disparaissait demain, ça te manquerait ?', no: 'Pas vraiment', little: 'Un peu', very: 'Beaucoup', whyVery: 'Qu’est-ce qui te manquerait ?', whyNo: 'Qu’est-ce qui manque ?', to: 'Ça arrive aux gens qui font Belluh.', send: 'Envoyer', skip: 'Passer', back: 'Les gens qui font Belluh t’ont répondu.', reply: 'Répondre', thanks: 'Merci.',
    seat: '{place} : vous êtes le numéro {n}.', seatB: 'Duo est à vous jusqu’au jour {last}.',
  },
  it: {
    letter: 'Una lettera', hold: 'Nessuno può aprirla prima. Né tu, né {name}.', inside: '{name} vede la busta in Belluh, e nient’altro fino a quel giorno.', forYou: '{name} ti ha scritto una lettera per questo giorno.', yours: 'La tua lettera aspetta questo giorno.',
    wrote: '{name} ti ha scritto una lettera.', opens: 'Si apre il {date}.', today: 'Si apre oggi.', line: 'Una riga da {who}.', lines: '{n} righe si sono aperte.',
    miss: 'Se domani Belluh non ci fosse più, ti mancherebbe?', no: 'Non proprio', little: 'Un po’', very: 'Molto', whyVery: 'Che cosa ti mancherebbe?', whyNo: 'Che cosa manca?', to: 'Arriva alle persone che fanno Belluh.', send: 'Invia', skip: 'Salta', back: 'Le persone che fanno Belluh ti hanno risposto.', reply: 'Rispondi', thanks: 'Grazie.',
    seat: '{place}: siete il numero {n}.', seatB: 'Duo è vostro fino al giorno {last}.',
  },
  de: {
    letter: 'Ein Brief', hold: 'Vorher kann ihn niemand öffnen. Du nicht und {name} auch nicht.', inside: '{name} sieht in Belluh den Umschlag und bis zu dem Tag nichts weiter.', forYou: '{name} hat dir für diesen Tag einen Brief geschrieben.', yours: 'Dein Brief wartet auf diesen Tag.',
    wrote: '{name} hat dir einen Brief geschrieben.', opens: 'Er geht am {date} auf.', today: 'Er geht heute auf.', line: 'Eine Zeile von {who}.', lines: '{n} Zeilen sind aufgegangen.',
    miss: 'Wenn es Belluh morgen nicht mehr gäbe: Würde es dir fehlen?', no: 'Eher nicht', little: 'Ein bisschen', very: 'Sehr', whyVery: 'Was würde dir fehlen?', whyNo: 'Was fehlt noch?', to: 'Das geht an die Leute, die Belluh machen.', send: 'Abschicken', skip: 'Überspringen', back: 'Die Leute, die Belluh machen, haben dir geantwortet.', reply: 'Antworten', thanks: 'Danke.',
    seat: '{place}: Ihr zwei seid Nummer {n}.', seatB: 'Duo gehört euch bis Tag {last}.',
  },
  es: {
    letter: 'Una carta', hold: 'Nadie puede abrirla antes. Ni tú, ni {name}.', inside: '{name} ve el sobre en Belluh, y nada más hasta ese día.', forYou: '{name} te ha escrito una carta para este día.', yours: 'Tu carta espera este día.',
    wrote: '{name} te ha escrito una carta.', opens: 'Se abre el {date}.', today: 'Se abre hoy.', line: 'Una línea de {who}.', lines: 'Se han abierto {n} líneas.',
    miss: 'Si Belluh desapareciera mañana, ¿lo echarías de menos?', no: 'No mucho', little: 'Un poco', very: 'Muchísimo', whyVery: '¿Qué echarías de menos?', whyNo: '¿Qué le falta?', to: 'Esto les llega a las personas que hacen Belluh.', send: 'Enviar', skip: 'Saltar', back: 'Las personas que hacen Belluh te han respondido.', reply: 'Responder', thanks: 'Gracias.',
    seat: '{place}: sois la pareja número {n}.', seatB: 'Duo es vuestro hasta el día {last}.',
  },
  pt: {
    letter: 'Uma carta', hold: 'Ninguém consegue abrir antes. Nem você, nem {name}.', inside: '{name} vê o envelope no Belluh, e mais nada até esse dia.', forYou: '{name} escreveu uma carta para você abrir neste dia.', yours: 'Sua carta está esperando este dia.',
    wrote: '{name} escreveu uma carta para você.', opens: 'Ela abre em {date}.', today: 'Ela abre hoje.', line: 'Uma linha de {who}.', lines: '{n} linhas se abriram.',
    miss: 'Se o Belluh sumisse amanhã, você sentiria falta?', no: 'Não muito', little: 'Um pouco', very: 'Muita', whyVery: 'Do que você sentiria falta?', whyNo: 'O que está faltando?', to: 'Isto vai para as pessoas que fazem o Belluh.', send: 'Enviar', skip: 'Pular', back: 'As pessoas que fazem o Belluh responderam para você.', reply: 'Responder', thanks: 'Agradecemos.',
    seat: '{place}: vocês são o casal número {n}.', seatB: 'O Duo é de vocês até o dia {last}.',
  },
  'es-MX': { back: 'Las personas que hacen Belluh te respondieron.', lines: 'Se abrieron {n} líneas.', forYou: '{name} te escribió una carta para este día.', wrote: '{name} te escribió una carta.', miss: 'Si Belluh desapareciera mañana, ¿lo extrañarías?', whyVery: '¿Qué extrañarías?', seat: '{place}: ustedes son la pareja número {n}.', seatB: 'Duo es de ustedes hasta el día {last}.' },
  'pt-PT': { back: 'As pessoas que fazem o Belluh responderam-te.', lines: 'Abriram-se {n} linhas.', hold: 'Ninguém a consegue abrir antes. Nem tu, nem {name}.', forYou: '{name} escreveu-te uma carta para este dia.', yours: 'A tua carta está à espera deste dia.', wrote: '{name} escreveu-te uma carta.', opens: 'Abre a {date}.', today: 'Abre hoje.', miss: 'Se o Belluh desaparecesse amanhã, sentirias falta dele?', whyVery: 'De que sentirias falta?', skip: 'Saltar', seat: '{place}: são o casal número {n}.', seatB: 'O Duo é vosso até ao dia {last}.' },
};
export default ourDays;
