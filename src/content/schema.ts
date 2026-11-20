/**
 * Schémas Zod des packs de contenu.
 * ⚠️ Outillage uniquement (script de validation, tests) : le code du navigateur ne doit
 * importer que les TYPES de ce fichier (`import type`), jamais les valeurs.
 */
import { z } from 'zod';
import { CATEGORY_IDS } from './categories';

// Messages d'erreur de Zod en français.
z.config(z.locales.fr());

const text = z.string().trim().min(1, 'texte vide');
const hexColor = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'couleur attendue au format #RRGGBB');

export const categoryIdSchema = z.enum(CATEGORY_IDS);
export const difficultySchema = z.union([z.literal(1), z.literal(2), z.literal(3)]);

/** Habillage d'une catégorie (dans categories.json ou theme.json). */
export const categorySkinSchema = z.strictObject({
  id: categoryIdSchema,
  name: text,
  color: hexColor,
  icon: text,
  description: text.optional(),
});

/** content/categories.json : habillage neutre utilisé en mode mélange. */
export const universalCategoriesSchema = z.array(categorySkinSchema).length(CATEGORY_IDS.length);

export const themeSchema = z.strictObject({
  id: z.string().regex(/^[a-z0-9-]+$/, 'id en minuscules, chiffres et tirets'),
  name: text,
  /** Nom court (badge des questions en mode mélange). Par défaut : name. */
  shortName: text.optional(),
  description: text,
  version: z.string().regex(/^\d+\.\d+\.\d+$/, 'version au format X.Y.Z'),
  categories: z.array(categorySkinSchema).length(CATEGORY_IDS.length),
  style: z.strictObject({
    background: hexColor,
    surface: hexColor,
    text: hexColor,
    accent: hexColor,
    token: z.enum(['gemme', 'cercle', 'etoile']),
    /** Fond d'ambiance dessiné en CSS (visuel original). Par défaut : uni. */
    backdrop: z.enum(['cosmos', 'aurore', 'uni']).optional(),
    /** Emblème du thème (emoji), affiché dans le bandeau. */
    emblem: text.optional(),
  }),
  vocabulary: z.strictObject({
    token: text,
    tokens: text,
    winTitle: text,
    /** Le mot du jeton est féminin (« la gemme ») : accorde les articles. */
    feminine: z.boolean().optional(),
  }),
  /** Mode coopératif : adversaire du thème. Facultatif (sinon adversaire générique). */
  coop: z.lazy(() => coopSchema).optional(),
});

/**
 * Habillage du mode coopératif : l'adversaire, son but et sa piste, les messages
 * d'ambiance selon son avancement, et les messages de fin.
 */
export const coopSchema = z.strictObject({
  antagonist: z.strictObject({
    name: text,
    description: text,
    /** Emoji ou court symbole (jamais d'image sous droit d'auteur). */
    icon: text,
  }),
  /** Ce que l'adversaire cherche à atteindre (au bout de la piste). */
  goalLabel: text,
  goalIcon: text,
  /** Nom de la piste de progression. */
  trackLabel: text,
  stageMessages: z.strictObject({ start: text, middle: text, danger: text, last: text }),
  victoryMessage: text,
  defeatMessage: text,
});

const baseQuestion = {
  id: z.string().regex(/^[a-z0-9-]+-\d{4}$/, 'id au format <theme>-NNNN'),
  theme: text,
  category: categoryIdSchema,
  difficulty: difficultySchema,
  prompt: text,
  explanation: text,
  acceptedAnswers: z.array(text).optional(),
  tags: z.array(text).default([]),
};

const fourChoices = z.array(text).length(4, 'exactement 4 choix');

export const questionSchema = z.discriminatedUnion('type', [
  z.strictObject({ ...baseQuestion, type: z.literal('qcm'), choices: fourChoices, answer: text }),
  z.strictObject({ ...baseQuestion, type: z.literal('vrai-faux'), answer: z.boolean() }),
  z.strictObject({
    ...baseQuestion,
    type: z.literal('emoji'),
    choices: fourChoices.optional(),
    answer: text,
    hint: text.optional(),
  }),
  // Rébus : chaque image se prononce ; l'enchaînement des sons donne la réponse.
  z.strictObject({
    ...baseQuestion,
    type: z.literal('rebus'),
    answer: text,
    hint: text.optional(),
  }),
  z.strictObject({
    ...baseQuestion,
    type: z.literal('resume'),
    choices: fourChoices.optional(),
    answer: text,
  }),
  z.strictObject({ ...baseQuestion, type: z.literal('ouverte'), answer: text }),
]);

export const questionFileSchema = z.array(questionSchema);

export type CategorySkin = z.infer<typeof categorySkinSchema>;
export type Theme = z.infer<typeof themeSchema>;
export type CoopSkin = z.infer<typeof coopSchema>;
export type Question = z.infer<typeof questionSchema>;
