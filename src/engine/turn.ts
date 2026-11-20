/**
 * Mécanismes de tour communs à tous les modes de jeu : tirer une question (sans
 * répétition, avec historique et repli de difficulté), mélanger ses choix, vérifier
 * une réponse (choix, jugement de l'animateur ou temps écoulé). Fonctions pures.
 */
import type { CategoryId, Difficulty } from '../content/categories';
import type { Question } from '../content/types';
import { drawQuestion, getQuestion, hasChoices, isCorrectAnswer, type QuestionBank } from './deck';
import { shuffle, type RngState } from './rng';
import { GameError, type CurrentQuestion, type GameAction, type Phase } from './types';

/** Lève une erreur si l'action n'est pas permise dans la phase courante. */
export function expectPhase(phase: Phase, ...allowed: Phase[]) {
  if (!allowed.includes(phase)) {
    throw new GameError(`Action impossible pendant la phase « ${phase} ».`);
  }
}

/** Ce qu'il faut savoir d'un état pour tirer une question. */
export interface DrawContext {
  config: { difficulties: Difficulty[] };
  askedIds: string[];
  rng: RngState;
  recentIds?: string[];
}

export interface DrawnQuestion {
  current: Omit<CurrentQuestion, 'isBonus'>;
  rng: RngState;
  askedIds: string[];
}

/** Tire une question non posée dans la catégorie et mélange ses choix. */
export function drawFor(ctx: DrawContext, category: CategoryId, bank: QuestionBank): DrawnQuestion {
  const [draw, rngAfterDraw] = drawQuestion(
    bank,
    category,
    ctx.config.difficulties,
    ctx.askedIds,
    ctx.rng,
    ctx.recentIds,
  );
  if (!draw) throw new GameError(`Plus aucune question dans la catégorie « ${category} ».`);

  const q = draw.question;
  let rng = rngAfterDraw;
  let choices: string[] | null = null;
  if ('choices' in q && q.choices) [choices, rng] = shuffle(rng, q.choices);

  return {
    current: { category, questionId: q.id, choices, difficultyFallback: draw.difficultyFallback },
    rng,
    askedIds: [...ctx.askedIds, q.id],
  };
}

export function questionOf(
  state: { current: CurrentQuestion | null },
  bank: QuestionBank,
): Question | null {
  return state.current ? getQuestion(bank, state.current.questionId) : null;
}

export interface Evaluation {
  correct: boolean;
  /** Réponse donnée (choix, vrai/faux) ; null pour une question jugée ou un temps écoulé. */
  given: string | boolean | null;
  timedOut: boolean;
}

/**
 * Évalue une action de réponse (ANSWER, JUDGE ou TIMEOUT) sur la question en cours.
 * ANSWER est réservé aux questions à choix (le moteur vérifie), JUDGE aux questions
 * à révéler (l'animateur valide). Le temps écoulé compte comme une erreur.
 */
export function evaluate(
  action: Extract<GameAction, { type: 'ANSWER' | 'JUDGE' | 'TIMEOUT' }>,
  question: Question,
): Evaluation {
  switch (action.type) {
    case 'ANSWER':
      if (!hasChoices(question)) throw new GameError('Cette question se valide avec JUDGE.');
      return {
        correct: isCorrectAnswer(question, action.given),
        given: action.given,
        timedOut: false,
      };
    case 'JUDGE':
      if (hasChoices(question)) throw new GameError('Cette question se valide avec ANSWER.');
      return { correct: action.correct, given: null, timedOut: false };
    case 'TIMEOUT':
      return { correct: false, given: null, timedOut: true };
  }
}
