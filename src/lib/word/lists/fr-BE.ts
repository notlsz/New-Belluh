// The words nobody can say, in French-speaking Belgium (docs/dont-say-it.md, "At home")
import { on } from '../on.ts';
import fr from './fr.ts';

export default on(fr, {
  dated: {
    '01-06': fr.dated['01-06'],
    '12-06': ['spéculoos', 'Croque, sans un mot.', '« Il y a quoi, dans ta chaussure ? »', '« Ça sent la cannelle ? »'],
  },
  words: [
    ['non peut-être', 'Ça veut dire oui. Alors, dis oui.', '« T’as envie d’un cornet ? »', '« On y va ? »'],
    ['allez', 'Un geste suffit.', '« J’ai pas envie de sortir. »', '« On y va ? »'],
    ['tantôt', 'Avant ou après ? Personne ne le sait.', '« Tu les rappelles quand ? »', '« C’était quand ? »'],
    ['drache', 'Dis qu’il pleut, comme tout le monde.', 'Regarde par la fenêtre.', '« On y va à vélo ? »'],
    ['septante', 'Fais le calcul à la française.', '« Soixante plus dix ? »', '« Il a quel âge, ton grand-père ? »'],
    ['nonante', 'Quatre fois vingt, plus dix. Bon courage.', '« Cent moins dix ? »', '« C’est limité à combien, ici ? »'],
    ['frites', 'Montre le cornet.', '« On mange quoi ? »', '« C’est quoi, cette odeur ? »'],
    ['bière', 'Lève le verre.', '« Tu bois quoi ? »', '« On apporte quoi aux Français ? »'],
    ['une fois', 'Personne ne dit ça, paraît-il.', '« Fais l’accent. »', 'Raconte une blague.'],
    ['GSM', 'Pose-le, et tu n’auras plus à le dire.', 'Cache le sien.', '« Tu faisais quoi avant de dormir ? »'],
    ['kot', 'Une chambre, un matelas et des souvenirs.', '« T’habitais où, à l’époque ? »', '« Vous vous êtes rencontrés où ? »'],
    ['je sais pas venir', 'Dis « je peux pas ».', '« Tu viens samedi ? »', '« On t’attend à quelle heure ? »'],
  ],
  without: ['métro', 'téléphone', 'grave', 'fromage'],
});
