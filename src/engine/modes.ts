/**
 * Abstraction des modes de jeu. Chaque mode fournit son reducer ; les mécanismes
 * communs (tirage, réponses, temps) vivent dans turn.ts. `gameReducer` aiguille vers
 * la règle du mode de la partie.
 */
import { coopReducer } from './coop';
import type { QuestionBank } from './deck';
import { gameReducer as competitiveReducer } from './game';
import type { AnyGameState, CoopState, GameAction, GameModeId, GameState } from './types';

export interface GameMode<S extends AnyGameState> {
  id: GameModeId;
  reduce(state: S, action: GameAction, bank: QuestionBank): S;
}

export const competitiveMode: GameMode<GameState> = {
  id: 'competitive',
  reduce: competitiveReducer,
};

export const coopMode: GameMode<CoopState> = { id: 'coop', reduce: coopReducer };

/** Applique une action à une partie, quel que soit son mode. */
export function gameReducer(state: GameState, action: GameAction, bank: QuestionBank): GameState;
export function gameReducer(state: CoopState, action: GameAction, bank: QuestionBank): CoopState;
export function gameReducer(
  state: AnyGameState,
  action: GameAction,
  bank: QuestionBank,
): AnyGameState;
export function gameReducer(
  state: AnyGameState,
  action: GameAction,
  bank: QuestionBank,
): AnyGameState {
  return state.mode === 'coop'
    ? coopMode.reduce(state, action, bank)
    : competitiveMode.reduce(state, action, bank);
}
