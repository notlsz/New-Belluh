// The words nobody can say, in German-speaking Switzerland (docs/dont-say-it.md, "At home")
import { on } from '../on.ts';
import de from './de.ts';

export default on(de, {
  dated: {
    '01-06': ['König', 'Im Kuchen ist was. Mehr sagen wir nicht.', '«Worauf hast du gebissen?»', 'Setz die Krone auf.'],
    '08-01': ['Feuerwerk', 'Schau nach oben und sag «oh».', '«Was war das für ein Knall?»', '«Was machen wir heute Abend?»'],
  },
  words: [
    ['gäll', 'Stell eine richtige Frage.', '«Schön hier.»', '«Kalt heute.»'],
    ['merci', 'Zeig’s.', 'Bring ein Glas Wasser.', 'Trag die Tasche, ohne was zu sagen.'],
    ['äuä', 'Doch.', '«Ich hab heute wen Berühmtes gesehen.»', '«Ich hab die ganze Küche aufgeräumt.»'],
    ['exgüsi', 'Sag lieber, wofür.', 'Stell dich genau in den Weg.', '«Hast du nicht was vergessen?»'],
    ['Apéro', 'Einfach hinstellen und schweigen.', '«Was machen wir um sechs?»', '«Warum stehen alle herum?»'],
    ['Znüni', 'Auspacken und essen.', '«Was hast du da in der Box?»', '«Was machst du um neun?»'],
    ['Zug', 'Er ist pünktlich. Alle wissen es.', '«Wie kommst du heim?»', '«Warum schaust du auf die Uhr?»'],
    ['also', 'Der Satz fängt auch ohne an.', '«Erzähl mal.»', 'Zieh die Jacke an.'],
    ['Stau', 'Such eine andere Ausrede.', '«Warum so spät?»', '«Wie war’s am Gotthard?»'],
    ['easy', 'Ganzer Satz, bitte.', '«Machst du das für mich?»', '«Es wird zehn Minuten später.»'],
    ['Fondue', 'Rühren und schweigen.', '«Was gibt’s heute Abend?»', '«Wonach riecht es hier?»'],
    ['teuer', 'Ihr wohnt hier. Ihr wisst es.', '«Was kostet hier ein Kaffee?»', '«Buchen wir einfach?»'],
    ['Waschküche', 'Der Plan hängt im Keller. Das reicht.', '«Was machst du am Dienstag um sieben?»', '«Hast du noch was zum Anziehen?»'],
    ['Berge', 'Zeig aus dem Fenster.', '«Was machen wir am Sonntag?»', '«Wofür die Schuhe?»'],
    ['bitzeli', 'Ganz, oder gar nicht.', '«Magst du noch?»', '«Bist du müde?»'],
    ['Natel', 'Leg’s weg, dann brauchst du das Wort nicht.', 'Versteck es.', '«Was hast du vorm Einschlafen gemacht?»'],
  ],
  without: ['danke', 'sorry', 'Bahn', 'Handy', 'lecker', 'tschüss', 'Geld', 'Wäsche', 'passt schon'],
  as: [['ß', 'ss'], ['„', '«'], ['“', '»']],
});
