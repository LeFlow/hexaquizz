/** Outils partagés par les tests du moteur (non utilisés par l'application). */
import { CATEGORY_IDS, type CategoryId, type Difficulty } from '../content/categories';
import type { Question, ThemePack } from '../content/types';
import { createQuestionBank, getQuestion, hasChoices, type QuestionBank } from './deck';
import { createGame, gameReducer } from './game';
import { DEFAULT_CONFIG, type GameAction, type GameConfig, type GameState } from './types';

let counter = 0;

export function makeQuestion(
  category: CategoryId,
  difficulty: Difficulty = 1,
  type: 'qcm' | 'vrai-faux' | 'ouverte' = 'qcm',
  theme = 'test',
): Question {
  const base = {
    id: `${theme}-${String(++counter).padStart(4, '0')}`,
    theme,
    category,
    difficulty,
    prompt: `Question ${counter}`,
    explanation: 'Explication.',
    tags: [],
  };
  if (type === 'vrai-faux') return { ...base, type, answer: true };
  if (type === 'ouverte') return { ...base, type, answer: 'Réponse' };
  return { ...base, type, choices: ['Bon', 'Faux 1', 'Faux 2', 'Faux 3'], answer: 'Bon' };
}

/** Pack de test : `perCategory` questions QCM dans chaque catégorie, difficultés en rotation. */
export function makePack(theme = 'test', perCategory = 5): ThemePack {
  const questions = CATEGORY_IDS.flatMap((c) =>
    Array.from({ length: perCategory }, (_, i) =>
      makeQuestion(c, ((i % 3) + 1) as Difficulty, 'qcm', theme),
    ),
  );
  return { theme: { id: theme } as ThemePack['theme'], questions };
}

export function makeBank(questions: Question[]): QuestionBank {
  return createQuestionBank([{ theme: { id: 'test' } as ThemePack['theme'], questions }], ['test']);
}

export const PLAYERS = [
  { name: 'Alice', color: '#ff0000', pawn: 'cercle' },
  { name: 'Bruno', color: '#00ff00', pawn: 'losange' },
];

export function newGame(
  bank: QuestionBank,
  config: Partial<GameConfig> = {},
  seed = 42,
  players = PLAYERS,
): GameState {
  return createGame({ ...DEFAULT_CONFIG, themeIds: ['test'], ...config }, players, bank, seed);
}

/** Action qui répond juste (ou faux) à la question en cours, quel que soit son type. */
export function answerAction(state: GameState, bank: QuestionBank, correct: boolean): GameAction {
  const q = getQuestion(bank, state.current!.questionId);
  if (!hasChoices(q)) return { type: 'JUDGE', correct };
  if (q.type === 'vrai-faux') return { type: 'ANSWER', given: correct ? q.answer : !q.answer };
  const wrong = state.current!.choices!.find((c) => c !== q.answer)!;
  return { type: 'ANSWER', given: correct ? q.answer : wrong };
}

/** Enchaîne plusieurs actions. */
export function play(state: GameState, bank: QuestionBank, ...actions: GameAction[]): GameState {
  return actions.reduce((s, a) => gameReducer(s, a, bank), state);
}
