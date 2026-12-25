// Draw me on the front page and on its own (docs/draw-me.md): what it is, and the plaques of the two that hang there. Those say what's true of
// them, like every plaque (src/lib/draw/samples.ts, noteOf). {muse} is in the picture, {artist} drew it. Nobody is he or she.
import type { UiTable } from '../ui';

const en = {
  title: 'Ten seconds to draw the one you love.', lead: 'They draw you, too. Nobody sees anything until you’re both done. Then the cloth drops, and it hangs in your museum.',
  draw: 'Draw them', drawn: 'Get drawn', by: '{muse}, by {artist}', how: 'Finger on glass, {s} seconds', quotes: ['“I’m five minutes away.”', '“I’m not lost.”'],
  notes: ['One line changes direction {n} times. We believe it’s the hair.', '{n} small round things. Scholars agree that two of them are eyes.'], sold: 'Sold for breakfast in bed.',
};
const t: UiTable<typeof en> = {
  en,
  ja: {
    title: '好きな人を、10秒で描く。', lead: '相手も、あなたを描きます。ふたりが描き終わるまで、どちらも見られません。布が落ちたら、ふたりの美術館へ。', draw: '描いてみる', drawn: '描いてもらう', by: '「{muse}」{artist} 画', how: '指、ガラス、{s}秒', quotes: ['「あと5分で着く」', '「迷ってない」'],
    notes: ['1本の線が{n}回、向きを変える。おそらく髪。', '小さな丸が{n}個。うち2つは目、というのが定説。'], sold: '朝ごはんで売約済み。',
  },
  ko: {
    title: '사랑하는 사람을 10초 만에.', lead: '상대도 나를 그려요. 둘 다 끝날 때까지 아무도 볼 수 없어요. 천이 내려가면, 우리 미술관에 걸려요.', draw: '그려 보기', drawn: '나를 그려 줘', by: '{muse}, {artist} 그림', how: '유리에 손가락, {s}초', quotes: ['“거의 다 왔어”', '“길 안 잃었어”'],
    notes: ['선 하나가 방향을 {n}번 바꾼다. 머리카락으로 추정.', '작고 둥근 것 {n}개. 그중 둘이 눈이라는 게 학계의 정설.'], sold: '아침밥에 팔렸어요.',
  },
  zh: {
    title: '十秒钟，画下你爱的人。', lead: 'TA也画你。两个人都画完之前，谁也看不到。布一揭开，就挂进你们的美术馆。', draw: '画TA', drawn: '让大家画我', by: '《{muse}》，{artist} 画', how: '玻璃，手指，{s}秒', quotes: ['“我五分钟就到”', '“我没迷路”'],
    notes: ['其中一笔转了{n}个弯，我们认为那是头发。', '小圆圈共{n}个。学界认为，其中两个是眼睛。'], sold: '一顿早餐成交。',
  },
  fr: {
    title: 'Dix secondes pour dessiner qui tu aimes.', lead: 'De l’autre côté, on dessine aussi ton visage. Personne ne voit rien avant la fin. Puis le drap tombe, et ça s’accroche dans votre musée.', draw: 'Dessiner', drawn: 'Me faire dessiner', by: '{muse}, par {artist}', how: 'Doigt sur verre, {s} secondes', quotes: ['« J’arrive dans cinq minutes »', '« Je sais où on est »'],
    notes: ['Un trait change de direction {n} fois. Nous pensons aux cheveux.', '{n} petits ronds. Les spécialistes s’accordent : deux d’entre eux sont des yeux.'], sold: 'Vendu contre un petit-déj au lit.',
  },
  it: {
    title: 'Dieci secondi per disegnare chi ami.', lead: 'E chi ami disegna te. Nessuno vede niente finché non avete finito. Poi il telo cade, e si appende nel vostro museo.', draw: 'Disegna', drawn: 'Fatti disegnare', by: '{muse}, di {artist}', how: 'Dito su vetro, {s} secondi', quotes: ['«Cinque minuti e arrivo»', '«So benissimo dove siamo»'],
    notes: ['Una linea cambia direzione {n} volte. Riteniamo siano i capelli.', '{n} cerchietti. Gli studiosi concordano: due sono occhi.'], sold: 'Venduto per una colazione a letto.',
  },
  de: {
    title: 'Zehn Sekunden für das Gesicht, das du liebst.', lead: 'Und deins wird auch gemalt. Niemand sieht etwas, bis ihr beide fertig seid. Dann fällt das Tuch, und es hängt in eurem Museum.', draw: 'Losmalen', drawn: 'Lass dich malen', by: '{muse}, von {artist}', how: 'Finger auf Glas, {s} Sekunden', quotes: ['„Bin in fünf Minuten da“', '„Wir sind hier richtig“'],
    notes: ['Eine Linie wechselt {n}-mal die Richtung. Wir vermuten: Haare.', '{n} kleine runde Dinge. Die Forschung ist sich einig: Zwei davon sind Augen.'], sold: 'Verkauft für Frühstück im Bett.',
  },
  es: {
    title: 'Diez segundos para dibujar a quien quieres.', lead: 'Y te dibuja a ti. Nadie ve nada hasta que hayáis acabado los dos. Luego cae la tela, y se cuelga en vuestro museo.', draw: 'Dibujar', drawn: 'Que te dibujen', by: '{muse}, por {artist}', how: 'Dedo sobre cristal, {s} segundos', quotes: ['«Llego en cinco minutos»', '«Sé perfectamente dónde estamos»'],
    notes: ['Una línea cambia de dirección {n} veces. Creemos que es el pelo.', '{n} cositas redondas. Los expertos coinciden: dos son ojos.'], sold: 'Vendido por un desayuno en la cama.',
  },
  'es-MX': { lead: 'Y te dibuja a ti. Nadie ve nada hasta que hayan terminado los dos. Luego cae la tela, y se cuelga en su museo.', how: 'Dedo sobre vidrio, {s} segundos', quotes: ['«Llego en cinco»', '«Sé perfecto dónde estamos»'] },
  pt: {
    title: 'Dez segundos para desenhar quem você ama.', lead: 'E a pessoa desenha você. Ninguém vê nada até os dois terminarem. Aí o pano cai, e vai para o museu de vocês.', draw: 'Desenhar', drawn: 'Quero meu retrato', by: '{muse}, por {artist}', how: 'Dedo sobre vidro, {s} segundos', quotes: ['“Chego em cinco minutos”', '“Eu sei onde a gente está”'],
    notes: ['Um traço muda de direção {n} vezes. Acreditamos que seja o cabelo.', '{n} coisinhas redondas. Os especialistas concordam: duas são olhos.'], sold: 'Vendido por um café na cama.',
  },
  'pt-PT': {
    title: 'Dez segundos para desenhar quem amas.', lead: 'E a outra pessoa desenha-te a ti. Ninguém vê nada até os dois acabarem. Depois o pano cai, e vai para o vosso museu.', drawn: 'Quero o meu retrato', quotes: ['“Chego em cinco minutos”', '“Sei perfeitamente onde estamos”'],
    notes: ['Um traço muda de direção {n} vezes. Cremos que é o cabelo.', '{n} coisinhas redondas. Os especialistas concordam: duas são olhos.'], sold: 'Vendido por um pequeno-almoço na cama.',
  },
};
export default t;
