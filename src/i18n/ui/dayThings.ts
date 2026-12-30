// What two people have outlasted, by name (src/lib/day/things.ts has how long each of them lasted, docs/day.md). `all` is in the order of ALL there; `here` is what people
// know where a language is spoken: whoever reads Belluh in it, and lives in one of those places, is told about it. Each is said the way it's needed after
// "You two have outlasted …" in its language, and has to work alone after a colon as well. `here` is one string, id:name with a | between them: a table of names would be filled up
// with English ones where a language has none, and nobody wants Mount Rushmore in English in the middle of a sentence in Japanese.
import type { UiTable } from '../ui';

export interface Things { all: string[]; here: string }
const en: Things = {
  all: ['the longest tennis match ever played', 'an open carton of milk', 'the first trip to the Moon and back', 'the Paris Olympics', 'a whole February', 'the last World Cup', 'a trip around the world in eighty days', 'a pumpkin, from seed to harvest', 'a year on Venus', 'a full lap around the Sun', 'the building of the Empire State Building', 'the longest anyone has stayed in space', 'a year on Mars', 'the building of the Eiffel Tower', 'the first voyage around the world', 'the wait from one World Cup to the next', 'the building of the Golden Gate Bridge', 'the building of the Burj Khalifa', 'the Beatles', 'the flight to Pluto', 'all ten seasons of Friends', 'the building of the Sydney Opera House', 'the iPod', 'the Berlin Wall', 'a year on Saturn', 'the Concorde', 'a full lap of Halley’s Comet'],
  here: 'rushmore:the carving of Mount Rushmore|crossrail:the digging of the Elizabeth line|bigben:Big Ben’s long silence|cntower:the building of the CN Tower|harbour:the building of the Harbour Bridge|rings:the filming of The Lord of the Rings|ted:Father Ted|ns:National Service|probinsyano:Ang Probinsyano|kyunki:Kyunki Saas Bhi Kabhi Bahu Thi|hzmb:the building of the Hong Kong–Zhuhai–Macao Bridge|petronas:the building of the Petronas Towers|ol3:the building of Olkiluoto 3|salonica:the building of the Thessaloniki metro|vasa:the Vasa’s only voyage|skam:Skam|osloopera:the building of the Oslo Opera House|matador:Matador|noordzuid:the building of the Noord/Zuidlijn|belgium:the 541 days Belgium had no government|army:military service|skytree:the building of the Tokyo Skytree|nest:the building of the Bird’s Nest|t101:the building of Taipei 101|elphi:the building of the Elbphilharmonie|ber:the building of Berlin’s airport|gotthard:the digging of the Gotthard Base Tunnel|notredame:the rebuilding of Notre-Dame|sole:the building of the Autostrada del Sole|cuentame:Cuéntame|avenida:Avenida Brasil|betty:Betty, la fea|bellas:the building of Bellas Artes|bosphorus:the building of the Bosphorus Bridge|pkin:the building of Warsaw’s Palace of Culture|suez:the digging of the Suez Canal|suramadu:the building of the Suramadu Bridge|landmark:the building of Landmark 81|padma:the building of the Padma Bridge',
};
const dayThings: UiTable<Things> = {
  en,
  ja: {
    all: ['史上最長のテニスの試合', '開けた牛乳パック', '人類初の月への往復', 'パリオリンピック', 'まるまる一回の2月', '前回のワールドカップ', '八十日間世界一周', 'かぼちゃが種から実るまで', '金星の1年', '太陽をひとまわり', 'エンパイアステートビルの建設', '宇宙滞在の最長記録', '火星の1年', 'エッフェル塔の建設', '人類初の世界一周航海', 'ワールドカップの4年', 'ゴールデンゲートブリッジの建設', 'ブルジュ・ハリファの建設', 'ビートルズ', '冥王星への旅', '「フレンズ」全10シーズン', 'シドニー・オペラハウスの建設', 'iPod', 'ベルリンの壁', '土星の1年', 'コンコルド', 'ハレー彗星のひとまわり'],
    here: 'tokyotower:東京タワーの建設|skytree:東京スカイツリーの建設',
  },
  ko: {
    all: ['역사상 가장 긴 테니스 경기', '뜯은 우유 한 팩', '인류 최초의 달 왕복', '파리 올림픽', '2월 한 달', '지난 월드컵', '80일간의 세계 일주', '호박이 씨앗에서 열매가 되기까지', '금성의 1년', '태양 한 바퀴', '엠파이어 스테이트 빌딩 공사', '우주에 가장 오래 머문 기록', '화성의 1년', '에펠탑 공사', '인류 최초의 세계 일주 항해', '월드컵을 기다리는 4년', '금문교 공사', '부르즈 할리파 공사', '비틀스', '명왕성까지의 비행', '프렌즈 시즌 열 개', '시드니 오페라 하우스 공사', '아이팟', '베를린 장벽', '토성의 1년', '콩코드 여객기', '핼리 혜성 한 바퀴'],
    here: 'army:군 복무',
  },
  zh: {
    all: ['史上最长的网球比赛', '一盒开了封的牛奶', '人类第一次往返月球', '巴黎奥运会', '一整个二月', '上一届世界杯', '八十天环游地球', '一个南瓜从种子到收获', '金星上的一年', '绕太阳一整圈', '帝国大厦的建造', '在太空待得最久的纪录', '火星上的一年', '埃菲尔铁塔的建造', '人类第一次环球航行', '两届世界杯之间的等待', '金门大桥的建造', '哈利法塔的建造', '披头士乐队', '飞往冥王星的旅程', '《老友记》整整十季', '悉尼歌剧院的建造', 'iPod', '柏林墙', '土星上的一年', '协和客机', '哈雷彗星绕一整圈'],
    here: 'nest:鸟巢的建造|uni:大学四年|hzmb:港珠澳大桥的建造|ns:国民服役',
  },
  fr: {
    all: ['le plus long match de tennis de l’histoire', 'la vie d’une brique de lait ouverte', 'le premier aller-retour sur la Lune', 'les JO de Paris', 'tout un mois de février', 'la dernière Coupe du monde', 'le tour du monde en quatre-vingts jours', 'la pousse d’une citrouille', 'toute une année sur Vénus', 'le tour complet du Soleil', 'le chantier de l’Empire State Building', 'le plus long séjour dans l’espace', 'toute une année sur Mars', 'le chantier de la tour Eiffel', 'le premier tour du monde en bateau', 'le temps d’attente entre deux Coupes du monde', 'le chantier du Golden Gate Bridge', 'le chantier du Burj Khalifa', 'les Beatles', 'le voyage jusqu’à Pluton', 'les dix saisons de Friends', 'le chantier de l’Opéra de Sydney', 'la vie de l’iPod', 'le mur de Berlin', 'toute une année sur Saturne', 'le Concorde', 'le tour complet de la comète de Halley'],
    here: 'notredame:le chantier de Notre-Dame|belgium:les 541 jours sans gouvernement|gotthard:le percement du tunnel du Gothard|cntower:le chantier de la Tour CN',
  },
  it: {
    all: ['la partita di tennis più lunga della storia', 'un cartone di latte aperto', 'il primo viaggio di andata e ritorno sulla Luna', 'le Olimpiadi di Parigi', 'un febbraio intero', 'gli ultimi Mondiali', 'il giro del mondo in ottanta giorni', 'una zucca, dal seme al raccolto', 'un anno su Venere', 'un giro intero intorno al Sole', 'la costruzione dell’Empire State Building', 'il soggiorno più lungo nello spazio', 'un anno su Marte', 'la costruzione della Torre Eiffel', 'il primo giro del mondo in nave', 'l’attesa tra un Mondiale e l’altro', 'la costruzione del Golden Gate', 'la costruzione del Burj Khalifa', 'i Beatles', 'il volo fino a Plutone', 'tutte e dieci le stagioni di Friends', 'la costruzione dell’Opera House di Sydney', 'l’iPod', 'il Muro di Berlino', 'un anno su Saturno', 'il Concorde', 'un giro intero della cometa di Halley'],
    here: 'sole:la costruzione dell’Autostrada del Sole|gotthard:lo scavo della galleria del San Gottardo',
  },
  de: {
    all: ['das längste Tennismatch aller Zeiten', 'eine offene Packung Milch', 'der erste Flug zum Mond und zurück', 'die Olympischen Spiele von Paris', 'ein ganzer Februar', 'die letzte Fußball-WM', 'eine Reise um die Welt in 80 Tagen', 'ein Kürbis vom Samen bis zur Ernte', 'ein Jahr auf der Venus', 'eine ganze Runde um die Sonne', 'der Bau des Empire State Building', 'der längste Aufenthalt im All', 'ein Jahr auf dem Mars', 'der Bau des Eiffelturms', 'die erste Weltumseglung', 'das Warten von einer WM zur nächsten', 'der Bau der Golden Gate Bridge', 'der Bau des Burj Khalifa', 'die Beatles', 'der Flug zum Pluto', 'alle zehn Staffeln von Friends', 'der Bau der Oper von Sydney', 'der iPod', 'die Berliner Mauer', 'ein Jahr auf dem Saturn', 'die Concorde', 'eine ganze Runde des Halleyschen Kometen'],
    here: 'elphi:der Bau der Elbphilharmonie|ber:der Bau des BER|gotthard:der Bau des Gotthard-Basistunnels|belgium:die 541 Tage ohne Regierung',
  },
  es: {
    all: ['el partido de tenis más largo de la historia', 'un cartón de leche abierto', 'el primer viaje de ida y vuelta a la Luna', 'los Juegos de París', 'un febrero entero', 'el último Mundial', 'la vuelta al mundo en ochenta días', 'una calabaza, de la semilla a la cosecha', 'un año en Venus', 'una vuelta entera al Sol', 'la construcción del Empire State', 'la estancia más larga en el espacio', 'un año en Marte', 'la construcción de la torre Eiffel', 'la primera vuelta al mundo en barco', 'la espera entre un Mundial y otro', 'la construcción del Golden Gate', 'la construcción del Burj Khalifa', 'los Beatles', 'el viaje hasta Plutón', 'las diez temporadas de Friends', 'la construcción de la Ópera de Sídney', 'el iPod', 'el Muro de Berlín', 'un año en Saturno', 'el Concorde', 'una vuelta entera del cometa Halley'],
    here: 'expo92:la Expo de Sevilla|cuentame:Cuéntame',
  },
  'es-MX': {
    all: ['el partido de tenis más largo de la historia', 'un cartón de leche abierto', 'el primer viaje de ida y vuelta a la Luna', 'los Juegos de París', 'un febrero completo', 'el último Mundial', 'la vuelta al mundo en ochenta días', 'una calabaza, de la semilla a la cosecha', 'un año en Venus', 'una vuelta completa al Sol', 'la construcción del Empire State', 'la estancia más larga en el espacio', 'un año en Marte', 'la construcción de la torre Eiffel', 'la primera vuelta al mundo en barco', 'la espera entre un Mundial y otro', 'la construcción del Golden Gate', 'la construcción del Burj Khalifa', 'los Beatles', 'el viaje hasta Plutón', 'las diez temporadas de Friends', 'la construcción de la Ópera de Sídney', 'el iPod', 'el Muro de Berlín', 'un año en Saturno', 'el Concorde', 'una vuelta completa del cometa Halley'],
    here: 'betty:Yo soy Betty, la fea|bellas:la construcción de Bellas Artes',
  },
  pt: {
    all: ['a partida de tênis mais longa da história', 'uma caixa de leite aberta', 'a primeira ida e volta à Lua', 'as Olimpíadas de Paris', 'um fevereiro inteiro', 'a última Copa do Mundo', 'a volta ao mundo em oitenta dias', 'uma abóbora, da semente à colheita', 'um ano em Vênus', 'uma volta inteira ao redor do Sol', 'a construção do Empire State', 'a estadia mais longa no espaço', 'um ano em Marte', 'a construção da Torre Eiffel', 'a primeira volta ao mundo de barco', 'a espera de uma Copa até a outra', 'a construção da Golden Gate', 'a construção do Burj Khalifa', 'os Beatles', 'a viagem até Plutão', 'as dez temporadas de Friends', 'a construção da Ópera de Sydney', 'o iPod', 'o Muro de Berlim', 'um ano em Saturno', 'o Concorde', 'uma volta inteira do cometa Halley'],
    here: 'avenida:Avenida Brasil, do primeiro ao último capítulo',
  },
  'pt-PT': {
    all: ['o jogo de ténis mais longo da história', 'um pacote de leite aberto', 'a primeira ida e volta à Lua', 'os Jogos de Paris', 'um fevereiro inteiro', 'o último Mundial', 'a volta ao mundo em oitenta dias', 'uma abóbora, da semente à colheita', 'um ano em Vénus', 'uma volta inteira ao Sol', 'a construção do Empire State', 'a estadia mais longa no espaço', 'um ano em Marte', 'a construção da Torre Eiffel', 'a primeira volta ao mundo de barco', 'a espera entre dois Mundiais', 'a construção da Golden Gate', 'a construção do Burj Khalifa', 'os Beatles', 'a viagem até Plutão', 'as dez temporadas de Friends', 'a construção da Ópera de Sydney', 'o iPod', 'o Muro de Berlim', 'um ano em Saturno', 'o Concorde', 'uma volta inteira do cometa Halley'],
    here: 'expo98:a Expo 98',
  },
};
export default dayThings;
