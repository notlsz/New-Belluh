// The words nobody can say, in Austria (docs/dont-say-it.md, "At home")
import { on } from '../on.ts';
import de from './de.ts';

export default on(de, {
  dated: {
    '10-26': ['wandern', 'Geh einfach los.', '„Was machen heute alle?“', '„Warum sind die Geschäfte zu?“'],
    '12-05': ['Krampus', 'Er hört dich.', '„Was war das für ein Geräusch?“', '„Wer steht da vor der Tür?“'],
  },
  words: [
    ['passt', 'Ganzer Satz, bitte.', '„Um sieben?“', '„Soll ich dir helfen?“'],
    ['eh', 'Ohne klingt’s auch.', '„Hast du angerufen?“', '„Kommst du mit?“'],
    ['oida', 'Einfach atmen.', 'Lass was fallen.', '„Rat mal, wer heiratet.“'],
    ['leiwand', 'Geht’s genauer?', '„Wie war’s?“', '„Ich hab Karten gekriegt.“'],
    ['Jause', 'Auspacken, essen, schweigen.', '„Was hast du da mit?“', '„Was machen wir um vier?“'],
    ['Sackerl', 'Trag’s halt in der Hand.', '„Sonst noch was?“', '„Worin soll ich das tragen?“'],
    ['geh bitte', 'Eine Augenbraue reicht.', 'Nimm das letzte Stück.', '„Ich hab die Karten vergessen.“'],
    ['schau ma mal', 'Kommst du, oder kommst du nicht?', '„Bist du Samstag dabei?“', '„Holen wir uns einen Hund?“'],
    ['na ja', 'Sag halt, wie’s war.', '„Wie fandst du das Essen?“', '„Gefällt dir die Farbe?“'],
    ['Servus', 'Nicken reicht.', 'Komm zur Tür rein.', 'Zieh die Jacke an.'],
    ['Schnitzel', 'Zeig auf das, was über den Teller hängt.', '„Was gibt’s am Sonntag?“', '„Was nimmst du?“'],
    ['heuer', 'Sag einfach „dieses Jahr“.', '„Wohin im Sommer?“', '„Wann seid ihr zusammengekommen?“'],
    ['gemma', 'Steh auf. Das reicht.', '„Fertig?“', 'Schau auf die Uhr.'],
    ['raunzen', 'Mach’s einfach, ohne es anzukündigen.', '„Wie war die Arbeit?“', '„Was machen die Wiener am liebsten?“'],
    ['bissl', 'Ganz, oder gar nicht.', '„Bist du müde?“', '„Magst du noch was?“'],
  ],
  without: ['passt schon', 'mal sehen', 'lecker', 'tschüss', 'quasi', 'Bahn'],
});
