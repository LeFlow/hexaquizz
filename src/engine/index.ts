/** Point d'entrée public du moteur de jeu. */
export * from './types';
export * from './rng';
export {
  availableCategories,
  createQuestionBank,
  drawQuestion,
  getQuestion,
  hasChoices,
  isCorrectAnswer,
  type Draw,
  type QuestionBank,
} from './deck';
// Mode compétitif.
export {
  activePlayer,
  createGame,
  currentQuestion,
  missingCategories,
  needsJudgement,
  nextStep,
  ranking,
  type NextStep,
  type RankedPlayer,
  validateSetup,
} from './game';
// Mode coopératif.
export {
  coopNextStep,
  coopStats,
  createCoopGame,
  errorsLeft,
  remainingCategories,
  spokesperson,
  threatStage,
  validateCoopSetup,
  type CoopNextStep,
  type CoopStats,
  type ThreatStage,
} from './coop';
export { COOP_BALANCE, trackLengthFor } from './balance';
export { checkCoopPool, questionsNeededPerCategory, type PoolShortage } from './pool';
// Aiguillage entre les modes.
export { gameReducer, type GameMode } from './modes';
