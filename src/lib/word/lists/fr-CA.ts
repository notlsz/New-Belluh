// The words nobody can say, in Québec (docs/dont-say-it.md, "At home")
import { on } from '../on.ts';
import fr from './fr.ts';

export default on(fr, {
  dated: {
    '12-26': ['restants', 'Personne a besoin de savoir.', '« On mange quoi ? »', 'Ouvre le frigidaire et regarde longtemps.'],
    '06-24': ['fête', 'Ça s’entend jusqu’au coin de la rue.', '« Pourquoi y a du monde partout ? »', '« On fait quoi à soir ? »'],
    '2027-10-11': ['dinde', 'Y en aura pour la semaine.', '« Y a quoi dans le four ? »', '« On mange quoi demain ? »'],
  },
  words: [
    ['c’est correct', 'C’est un oui ou un non ?', '« Ça te dérange pas ? »', '« Scuse le retard. »'],
    ['là', 'Enlève-le à la fin. Au milieu aussi.', '« Qu’est-ce que t’as fait aujourd’hui ? »', '« Explique-moi ça. »'],
    ['pantoute', 'Fais une phrase complète.', '« T’as froid ? »', '« Ça te tente ? »'],
    ['fait que', 'Pas de conclusion aujourd’hui.', '« Pis, finalement ? »', '« On fait quoi ce soir ? »'],
    ['frette', 'Moins vingt-cinq. On le sait.', 'Ouvre la fenêtre.', '« C’est comment dehors ? »'],
    ['bienvenue', 'Un sourire suffit.', '« Merci ! »', 'Laisse-toi servir un café.'],
    ['tsé', 'Ferme les yeux et explique.', '« J’ai rien compris. »', '« C’est comment, ta job ? »'],
    ['pis', 'Et après ?', '« Conte-moi ta journée. »', '« Qu’est-ce qui est arrivé ? »'],
    ['ben là', 'Respire.', 'Prends la dernière frite.', '« J’ai oublié les billets. »'],
    ['char', 'Prends l’autobus.', '« Comment tu t’en viens ? »', '« Pourquoi t’as les mains gelées ? »'],
    ['neige', 'C’est blanc pis y en a partout.', 'Regarde dehors et soupire.', '« Où est l’auto ? »'],
    ['plate', 'Dis ce que t’aurais fait à la place.', '« Comment t’as trouvé ça ? »', '« Ils ont annulé. »'],
    ['dépanneur', 'Le magasin du coin. Rien de plus.', '« T’as pris ça où ? »', '« Il manque de la bière. »'],
    ['tantôt', 'Avant ou après ? Personne le sait.', '« Tu les rappelles quand ? »', '« C’était quand ? »'],
    ['bon matin', 'Un geste, ça se comprend.', 'Arrive dans la cuisine.', 'Apporte un café au lit.'],
    ['sirop', 'Verses-en, sans un mot.', '« Il manque quoi sur les crêpes ? »', '« On apporte quoi en cadeau ? »'],
  ],
  without: ['du coup', 'boulot', 'métro', 'grave', 'truc', 'bisous', 'fromage', 'froid'],
});
