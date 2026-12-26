// The words nobody can say, in French-speaking Switzerland (docs/dont-say-it.md, "At home")
import { on } from '../on.ts';
import fr from './fr.ts';

export default on(fr, {
  dated: {
    '01-06': fr.dated['01-06'],
    '08-01': ['feu', 'Regarde en l’air, sans un mot.', '« C’était quoi, ce bruit ? »', '« On va où ce soir ? »'],
  },
  words: [
    ['volontiers', 'Dis juste oui.', '« Encore un peu ? »', '« Un café ? »'],
    ['ça joue', 'Fais une phrase.', '« Samedi, dix heures ? »', '« T’as tout ? »'],
    ['septante', 'Fais le calcul à la française.', '« Soixante plus dix ? »', '« Il a quel âge, ton grand-père ? »'],
    ['huitante', 'Quatre fois vingt. Bon courage.', '« Cent moins vingt ? »', '« C’est limité à combien, ici ? »'],
    ['santé', 'Lève le verre, et regarde dans les yeux.', 'Lève ton verre.', 'Éternue.'],
    ['service', 'Un sourire suffit.', '« Merci ! »', 'Laisse-toi servir de l’eau.'],
    ['adieu', 'Un geste suffit.', 'Entre dans la pièce.', 'Mets ton manteau.'],
    ['fondue', 'Tourne, sans un mot.', '« On mange quoi ce soir ? »', '« C’est quoi, cette odeur ? »'],
    ['train', 'Il est à l’heure. Tout le monde le sait.', '« Comment tu rentres ? »', '« Pourquoi tu regardes ta montre ? »'],
    ['montagne', 'Montre par la fenêtre.', '« On fait quoi dimanche ? »', '« C’est pour quoi, ces chaussures ? »'],
    ['natel', 'Pose-le, et tu n’auras plus à le dire.', 'Cache le sien.', '« Tu faisais quoi avant de dormir ? »'],
    ['tout de bon', 'Dis au revoir en entier.', '« Bon, j’y vais. »', 'Mets ton écharpe.'],
    ['cher', 'Vous habitez ici. Vous savez.', '« C’est combien, un café en terrasse ? »', '« On réserve ? »'],
    ['la buanderie', 'Le planning est affiché en bas. Ça suffit.', '« Tu fais quoi mardi à sept heures ? »', '« T’as encore quelque chose de propre ? »'],
  ],
  without: ['métro', 'téléphone', 'grave', 'fromage', 'argent'],
});
