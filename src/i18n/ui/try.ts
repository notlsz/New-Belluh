// belluh.com/try (docs/try.md): two people we made up, a month of theirs, and both of them are whoever's holding the phone. `lines` is what the two of them wrote,
// so it says {them} and nothing about where they are, what time of year it is, or who is he or she. `kiss` goes with what's done there: a kiss, a hug, a hand.
import type { UiTable } from '../ui';

const en = {
  docTitle: 'Try all of Belluh', title: 'It’s all open. Go on.', lead: 'Two people we made up already live in here, and you’re both of them. Tap the name at the bottom, and this is the other one’s phone.',
  go: 'Open their Belluh', wait: 'Moving a month in', fail: 'That didn’t work. Try again in a minute.', free: 'No account. Tap “Leave”, and all of it is deleted.',
  tipsT: 'Four things to do in there', kiss: ['Kiss. One thumb each, on this phone. On your own? Both can be yours.', 'Hug. One thumb each, on this phone. On your own? Both can be yours.', 'Hold hands. One thumb each, on this phone. On your own? Both can be yours.'],
  tips: ['Say today’s word out loud, then own up to it.', 'Draw {them}. Then be {them}, and draw back.', 'Ask Bella where {them} wants to go.'],
  be: 'Be {name}', now: 'This is {name}’s phone.', leave: 'Leave', sure: 'Delete it all', birthday: '{name}’s birthday',
  lines: ['You made soup and said it was nothing. It wasn’t nothing.', 'Missed the bus, walked home in the rain. Best hour of the week.', '{them} wants to see the sea. That’s twice now.', 'We took the long way home again. Nobody said why.', 'We argued about the map. Then the map was wrong.', 'Our first trip. The water was freezing and you went in anyway.', 'You sing in the kitchen when you think I’m asleep.'],
};
const t: UiTable<typeof en> = {
  en,
  ja: {
    docTitle: 'Belluhを、まるごと試す', title: 'ぜんぶ開いています。どうぞ。', lead: 'ここにはもう、架空のふたりが暮らしています。どちらも、あなたです。下の名前をタップすると、相手のスマホに変わります。',
    go: 'ふたりのBelluhを開く', wait: '1か月分を運び込んでいます', fail: 'うまくいきませんでした。1分ほどして、もう一度どうぞ。', free: '登録はいりません。「やめる」をタップすれば、すべて消えます。',
    tipsT: 'まずは、この4つ', kiss: ['キス。このスマホに、親指をひとつずつ。ひとりなら、両手で。', 'ハグ。このスマホに、親指をひとつずつ。ひとりなら、両手で。', '手をつなぐ。このスマホに、親指をひとつずつ。ひとりなら、両手で。'],
    tips: ['今日のことばを声に出して、正直に白状する。', '{them}さんを描く。次は{them}さんになって、描き返す。', 'Bellaに、{them}さんの行きたい場所を聞いてみる。'],
    be: '{name}さんになる', now: 'これは{name}さんのスマホです。', leave: 'やめる', sure: 'すべて消す', birthday: '{name}の誕生日',
    lines: ['スープを作ってくれて、「たいしたことない」って。たいしたことあるよ。', 'バスを逃して、雨の中を歩いて帰った。今週いちばんの1時間。', '{them}、海が見たいって。もう2回目。', 'また遠回りして帰った。理由は、どっちも言わなかった。', '地図のことでけんかした。まちがっていたのは、地図だった。', 'はじめての旅行。水は氷みたいに冷たいのに、それでも入っていった。', 'わたしが寝てると思って、台所で歌ってる。'],
  },
  ko: {
    docTitle: 'Belluh 전부 써 보기', title: '전부 열려 있어요. 마음껏요.', lead: '저희가 지어낸 두 사람이 벌써 여기 살고 있어요. 둘 다 직접 되어 보세요. 아래 이름을 누르면 상대방 휴대폰으로 바뀌어요.',
    go: '두 사람의 Belluh 열기', wait: '한 달 치 짐을 옮기는 중', fail: '잘 안 됐어요. 1분쯤 뒤에 다시 해 보세요.', free: '가입은 필요 없어요. ‘그만하기’를 누르면 전부 지워져요.',
    tipsT: '먼저 이 네 가지', kiss: ['뽀뽀. 이 휴대폰에 엄지 하나씩. 혼자라면 두 손으로.', '포옹. 이 휴대폰에 엄지 하나씩. 혼자라면 두 손으로.', '손잡기. 이 휴대폰에 엄지 하나씩. 혼자라면 두 손으로.'],
    tips: ['오늘의 단어를 소리 내어 말하고, 솔직하게 자백하기.', '{them} 님 그리기. 그다음 {them} 님이 되어 그려 주기.', '벨라에게 {them} 님이 어디 가고 싶어 하는지 묻기.'],
    be: '{name} 님 되기', now: '지금은 {name} 님 휴대폰이에요.', leave: '그만하기', sure: '전부 지우기', birthday: '{name} 생일',
    lines: ['국 끓여 놓고 별거 아니래. 별거 맞거든.', '버스 놓치고 비 맞으면서 걸어왔다. 이번 주 최고의 한 시간.', '{them}, 바다 보고 싶대. 벌써 두 번째야.', '오늘도 일부러 돌아서 왔다. 왜냐고는 아무도 안 물었다.', '지도 때문에 다퉜다. 알고 보니 지도가 틀렸다.', '첫 여행. 물이 얼음장인데도 기어이 들어갔다.', '내가 자는 줄 알고 부엌에서 노래한다.'],
  },
  zh: {
    docTitle: '把 Belluh 整个试一遍', title: '全都打开了，随便玩。', lead: '里面已经住着两个虚构的人，两个都由你来当。点一下底部的名字，手机就变成另一个人的。',
    go: '打开这两个人的 Belluh', wait: '正在搬进一个月的日子', fail: '没成功。过一分钟再试一次。', free: '不用注册。点“退出”，全部删除。',
    tipsT: '先试这四样', kiss: ['亲一个。就在这台手机上，一人一根拇指。一个人？两根都用你的。', '抱一个。就在这台手机上，一人一根拇指。一个人？两根都用你的。', '牵个手。就在这台手机上，一人一根拇指。一个人？两根都用你的。'],
    tips: ['把今天的词说出口，然后老实承认。', '画{them}。再变成{them}，画回来。', '问问 Bella，{them}想去哪儿。'],
    be: '变成{name}', now: '这是{name}的手机。', leave: '退出', sure: '全部删除', birthday: '{name}的生日',
    lines: ['煲了汤，还说没什么。明明就很有什么。', '没赶上公交，淋着雨走回家。这周最好的一个小时。', '{them}说想去看海。已经说了两次了。', '又绕远路回家了。谁也没说为什么。', '为了地图吵了一架。结果是地图错了。', '第一次一起旅行。水冰得要命，还是下去了。', '以为我睡着了，在厨房里唱歌。'],
  },
  fr: {
    docTitle: 'Essayer Belluh en entier', title: 'Tout est ouvert. Vas-y.', lead: 'Deux personnes inventées vivent déjà là-dedans, et les deux, c’est toi. Touche le prénom en bas, et c’est le téléphone de l’autre.',
    go: 'Ouvrir leur Belluh', wait: 'Un mois entier emménage', fail: 'Ça n’a pas marché. Réessaie dans une minute.', free: 'Pas de compte. Touche « Quitter » et tout est effacé.',
    tipsT: 'Quatre choses à y faire', kiss: ['Un baiser. Un pouce chacun, sur ce téléphone. Personne à côté ? Prends les deux tiens.', 'Un câlin. Un pouce chacun, sur ce téléphone. Personne à côté ? Prends les deux tiens.', 'Se donner la main. Un pouce chacun, sur ce téléphone. Personne à côté ? Prends les deux tiens.'],
    tips: ['Dis le mot du jour à voix haute, puis avoue.', 'Dessine {them}. Puis deviens {them}, et réponds.', 'Demande à Bella où {them} a envie d’aller.'],
    be: 'Devenir {name}', now: 'C’est le téléphone de {name}.', leave: 'Quitter', sure: 'Tout effacer', birthday: 'Anniversaire de {name}',
    lines: ['Tu as fait une soupe et tu as dit que c’était rien. C’était pas rien.', 'Bus raté, retour à pied sous la pluie. La meilleure heure de la semaine.', '{them} a envie de voir la mer. Ça fait deux fois.', 'On a encore pris le chemin le plus long. Personne n’a dit pourquoi.', 'Dispute à propos de la carte. C’est la carte qui avait tort.', 'Notre premier voyage. L’eau était glacée, et ça ne t’a rien fait.', 'Tu chantes dans la cuisine quand tu crois que je dors.'],
  },
  it: {
    docTitle: 'Provare tutto Belluh', title: 'È tutto aperto. Vai.', lead: 'Dentro ci vivono già due persone inventate, e sei tutte e due. Tocca il nome in basso e diventa il telefono dell’altra persona.',
    go: 'Apri il loro Belluh', wait: 'Un mese intero sta traslocando', fail: 'Non ha funzionato. Riprova tra un minuto.', free: 'Niente registrazione. Tocca «Esci» e si cancella tutto.',
    tipsT: 'Quattro cose da fare lì dentro', kiss: ['Un bacio. Un pollice a testa, su questo telefono. Non c’è nessuno? Usa i tuoi due.', 'Un abbraccio. Un pollice a testa, su questo telefono. Non c’è nessuno? Usa i tuoi due.', 'Per mano. Un pollice a testa, su questo telefono. Non c’è nessuno? Usa i tuoi due.'],
    tips: ['Di’ ad alta voce la parola di oggi, poi confessa.', 'Disegna {them}. Poi diventa {them} e rispondi.', 'Chiedi a Bella dove vuole andare {them}.'],
    be: 'Diventa {name}', now: 'Questo è il telefono di {name}.', leave: 'Esci', sure: 'Cancella tutto', birthday: 'Compleanno di {name}',
    lines: ['Hai fatto il brodo e hai detto «niente di che». Altro che niente di che.', 'Autobus perso, a casa a piedi sotto la pioggia. L’ora più bella della settimana.', '{them} vuole vedere il mare. È la seconda volta che lo dice.', 'Abbiamo fatto di nuovo il giro lungo. Nessuno ha detto perché.', 'Abbiamo litigato per la mappa. Poi era sbagliata la mappa.', 'Il nostro primo viaggio. L’acqua era gelata, e dentro lo stesso.', 'Canti in cucina quando pensi che io dorma.'],
  },
  de: {
    docTitle: 'Belluh ganz ausprobieren', title: 'Alles offen. Nur zu.', lead: 'Hier wohnen schon zwei erfundene Menschen, und du bist beide. Tippe unten auf den Namen, und es ist das andere Handy.',
    go: 'Ihr Belluh öffnen', wait: 'Ein ganzer Monat zieht ein', fail: 'Das hat nicht geklappt. Versuch’s in einer Minute noch mal.', free: 'Kein Konto nötig. Tippe auf „Beenden“, und alles ist gelöscht.',
    tipsT: 'Vier Dinge für den Anfang', kiss: ['Küssen. Je ein Daumen, auf diesem Handy. Allein da? Dann beide von dir.', 'Umarmen. Je ein Daumen, auf diesem Handy. Allein da? Dann beide von dir.', 'Händchen halten. Je ein Daumen, auf diesem Handy. Allein da? Dann beide von dir.'],
    tips: ['Sag das Wort des Tages laut, und gib es dann zu.', 'Zeichne {them}. Dann sei {them} und zeichne zurück.', 'Frag Bella, wo {them} hinwill.'],
    be: '{name} sein', now: 'Das ist jetzt das Handy von {name}.', leave: 'Beenden', sure: 'Alles löschen', birthday: 'Geburtstag von {name}',
    lines: ['Du hast Suppe gekocht und gesagt, das sei doch nichts. Von wegen nichts.', 'Bus verpasst, im Regen nach Hause gelaufen. Die beste Stunde der Woche.', '{them} will ans Meer. Das war jetzt das zweite Mal.', 'Wieder den langen Weg genommen. Niemand hat gesagt, warum.', 'Streit wegen der Karte. Dann war die Karte falsch.', 'Unsere erste Reise. Das Wasser war eiskalt, und du bist trotzdem rein.', 'Du singst in der Küche, wenn du denkst, ich schlafe.'],
  },
  es: {
    docTitle: 'Prueba Belluh entero', title: 'Está todo abierto. Adelante.', lead: 'Aquí ya viven dos personas inventadas, y las dos eres tú. Toca el nombre de abajo y el móvil pasa a ser de la otra.',
    go: 'Abrir su Belluh', wait: 'Metiendo un mes entero', fail: 'No ha funcionado. Prueba otra vez en un minuto.', free: 'Sin registrarte. Toca «Salir» y se borra todo.',
    tipsT: 'Cuatro cosas que hacer ahí dentro', kiss: ['Un beso. Un pulgar cada uno, en este móvil. ¿A solas? Los dos pueden ser tuyos.', 'Un abrazo. Un pulgar cada uno, en este móvil. ¿A solas? Los dos pueden ser tuyos.', 'De la mano. Un pulgar cada uno, en este móvil. ¿A solas? Los dos pueden ser tuyos.'],
    tips: ['Di en voz alta la palabra de hoy y luego confiésalo.', 'Dibuja a {them}. Luego sé {them} y responde.', 'Pregúntale a Bella adónde quiere ir {them}.'],
    be: 'Ser {name}', now: 'Este es el móvil de {name}.', leave: 'Salir', sure: 'Borrar todo', birthday: 'Cumpleaños de {name}',
    lines: ['Hiciste sopa y dijiste que no era nada. Sí que era algo.', 'Perdimos el bus y volvimos andando bajo la lluvia. La mejor hora de la semana.', '{them} quiere ver el mar. Ya van dos veces.', 'Otra vez volvimos por el camino largo. Nadie dijo por qué.', 'Discutimos por el mapa. Y el mapa estaba mal.', 'Nuestro primer viaje. El agua estaba helada y te metiste igual.', 'Cantas en la cocina cuando crees que duermo.'],
  },
  'es-MX': {
    lead: 'Aquí ya viven dos personas inventadas, y las dos eres tú. Toca el nombre de abajo y el celular pasa a ser de la otra.', fail: 'No funcionó. Intenta otra vez en un minuto.', free: 'Sin registrarte. Toca “Salir” y se borra todo.',
    kiss: ['Un beso. Un pulgar cada quien, en este celular. ¿A solas? Los dos pueden ser tuyos.', 'Un abrazo. Un pulgar cada quien, en este celular. ¿A solas? Los dos pueden ser tuyos.', 'De la mano. Un pulgar cada quien, en este celular. ¿A solas? Los dos pueden ser tuyos.'], now: 'Este es el celular de {name}.',
    lines: ['Hiciste sopa y dijiste que no era nada. Sí que era algo.', 'Se nos fue el camión y regresamos caminando bajo la lluvia. La mejor hora de la semana.', '{them} quiere ver el mar. Ya van dos veces.', 'Otra vez regresamos por el camino largo. Nadie dijo por qué.', 'Nos peleamos por el mapa. Y el mapa estaba mal.', 'Nuestro primer viaje. El agua estaba helada y te metiste de todos modos.', 'Cantas en la cocina cuando crees que ya me dormí.'],
  },
  pt: {
    docTitle: 'Experimente o Belluh inteiro', title: 'Está tudo aberto. Pode ir.', lead: 'Duas pessoas inventadas já moram aqui, e você é as duas. Toque no nome lá embaixo e o celular vira o da outra.',
    go: 'Abrir o Belluh delas', wait: 'Um mês inteiro de mudança', fail: 'Não deu certo. Tente de novo daqui a um minuto.', free: 'Sem cadastro. Toque em “Sair” e tudo é apagado.',
    tipsT: 'Quatro coisas pra fazer lá dentro', kiss: ['Um beijo. Um polegar de cada, neste celular. Só você aí? Use os seus dois.', 'Um abraço. Um polegar de cada, neste celular. Só você aí? Use os seus dois.', 'De mãos dadas. Um polegar de cada, neste celular. Só você aí? Use os seus dois.'],
    tips: ['Fale a palavra de hoje em voz alta e depois confesse.', 'Desenhe {them}. Depois vire {them} e responda.', 'Pergunte pra Bella aonde {them} quer ir.'],
    be: 'Virar {name}', now: 'Este é o celular de {name}.', leave: 'Sair', sure: 'Apagar tudo', birthday: 'Aniversário de {name}',
    lines: ['Você fez sopa e disse que não era nada. Era, sim.', 'Perdemos o ônibus e voltamos a pé na chuva. A melhor hora da semana.', '{them} quer ver o mar. Já falou duas vezes.', 'A gente voltou pelo caminho mais longo de novo. Ninguém disse por quê.', 'Brigamos por causa do mapa. O mapa é que estava errado.', 'Nossa primeira viagem. A água estava gelada e você entrou assim mesmo.', 'Você canta na cozinha quando acha que eu tô dormindo.'],
  },
  'pt-PT': {
    docTitle: 'Experimentar o Belluh inteiro', title: 'Está tudo aberto. Força.', lead: 'Já vivem aqui duas pessoas inventadas, e tu és as duas. Toca no nome lá em baixo e o telemóvel passa a ser o da outra.', wait: 'Um mês inteiro em mudanças', fail: 'Não deu. Tenta outra vez daqui a um minuto.', free: 'Sem registo. Toca em “Sair” e apaga-se tudo.',
    tipsT: 'Quatro coisas para fazer lá dentro', kiss: ['Um beijo. Um polegar de cada, neste telemóvel. Só estás tu? Usa os teus dois.', 'Um abraço. Um polegar de cada, neste telemóvel. Só estás tu? Usa os teus dois.', 'De mãos dadas. Um polegar de cada, neste telemóvel. Só estás tu? Usa os teus dois.'],
    tips: ['Diz a palavra de hoje em voz alta e depois confessa.', 'Desenha {them}. Depois sê {them} e responde.', 'Pergunta à Bella aonde é que {them} quer ir.'], be: 'Ser {name}', now: 'Este é o telemóvel de {name}.',
    lines: ['Fizeste sopa e disseste que não era nada. Era, sim.', 'Perdemos o autocarro e viemos a pé à chuva. A melhor hora da semana.', '{them} quer ver o mar. Já o disse duas vezes.', 'Voltámos outra vez pelo caminho mais comprido. Ninguém disse porquê.', 'Zangámo-nos por causa do mapa. O mapa é que estava errado.', 'A nossa primeira viagem. A água estava gelada e entraste na mesma.', 'Cantas na cozinha quando achas que estou a dormir.'],
  },
};
export default t;
