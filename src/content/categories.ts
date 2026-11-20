/**
 * Les 6 catégories universelles, communes à tous les thèmes.
 * Chaque thème les « habille » (nom, couleur, icône) dans son theme.json.
 * Ce fichier n'importe rien : il peut être utilisé partout (moteur, UI, outillage).
 */
export const CATEGORY_IDS = [
  'personnages',
  'lieux',
  'objets',
  'intrigue',
  'chronologie',
  'enigmes',
] as const;

export type CategoryId = (typeof CATEGORY_IDS)[number];

export const DIFFICULTIES = [1, 2, 3] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

export const QUESTION_TYPES = ['qcm', 'emoji', 'rebus', 'resume', 'vrai-faux', 'ouverte'] as const;
export type QuestionType = (typeof QUESTION_TYPES)[number];
