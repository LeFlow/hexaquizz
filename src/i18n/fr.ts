import { GAME } from '../config';

/** Tous les textes de l'interface. Ne jamais écrire de texte en dur dans les composants. */
export const t = {
  common: {
    back: 'Retour',
    comingSoon: 'Bientôt disponible',
  },
  home: {
    title: GAME.name,
    tagline: GAME.tagline,
    newGame: 'Nouvelle partie',
    rules: 'Règles du jeu',
    version: `Version ${GAME.version}`,
  },
  rules: {
    title: 'Règles du jeu',
    intro: `Dans ${GAME.name}, de 2 à 6 joueurs partagent le même écran et tentent de réunir les 6 jetons, un par catégorie.`,
    steps: [
      'À ton tour, lance le dé : il désigne une catégorie.',
      'Réponds à une question de cette catégorie.',
      'Bonne réponse : tu gagnes le jeton de la catégorie et tu rejoues (3 questions maximum par tour).',
      'Catégorie déjà gagnée ? Question bonus : une bonne réponse te laisse choisir la catégorie suivante.',
      'Mauvaise réponse : la main passe au joueur suivant.',
      'Le premier à réunir tous ses jetons gagne la partie.',
    ],
    openQuestions:
      'Questions ouvertes : répondez à voix haute, révélez la réponse, puis l’animateur valide ou non.',
  },
} as const;
