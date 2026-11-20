/**
 * Vérifie, avant une partie coopérative, que chaque catégorie a assez de questions.
 * Pire cas pour une catégorie : toutes les erreurs y sont commises avant de la valider,
 * soit (bonnes réponses requises) + (longueur de piste − 1) questions. Les difficultés
 * voisines comptent (le tirage s'y replie si besoin).
 */
import { CATEGORY_IDS, type CategoryId } from '../content/categories';
import type { QuestionBank } from './deck';
import type { CoopConfig } from './types';

export interface PoolShortage {
  category: CategoryId;
  available: number;
  needed: number;
}

export function questionsNeededPerCategory(
  config: Pick<CoopConfig, 'answersPerToken' | 'trackLength'>,
) {
  return config.answersPerToken + config.trackLength - 1;
}

/** Catégories qui n'ont pas assez de questions (liste vide = partie possible). */
export function checkCoopPool(
  bank: QuestionBank,
  config: Pick<CoopConfig, 'answersPerToken' | 'trackLength'>,
): PoolShortage[] {
  const needed = questionsNeededPerCategory(config);
  return CATEGORY_IDS.flatMap((category) => {
    const available = bank.questions.filter((q) => q.category === category).length;
    return available < needed ? [{ category, available, needed }] : [];
  });
}
