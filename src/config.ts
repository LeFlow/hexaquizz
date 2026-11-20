/**
 * Configuration globale du jeu.
 * Le NOM DU JEU n'est écrit qu'ici : pour renommer le jeu, modifier `GAME.name` (et `package.json`).
 */
export const GAME = {
  /** Nom affiché partout (titre de page, logo, textes). */
  name: 'Hexaquiz',
  /** Accroche courte affichée sous le logo. */
  tagline: 'Le quiz de société à collectionner',
  version: '0.1.0',
} as const;

/** Préfixe des clés localStorage (dérivé du nom, en minuscules). */
export const STORAGE_PREFIX = `${GAME.name.toLowerCase()}:v1:`;

/** Bornes des réglages de partie. */
export const LIMITS = {
  minPlayers: 2,
  maxPlayers: 6,
  categoriesPerTheme: 6,
} as const;
