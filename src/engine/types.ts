import type { CategoryId, Difficulty } from '../content/categories';
import type { RngState } from './rng';

/** Réglages choisis avant la partie. */
export interface GameConfig {
  /** Thèmes dans lesquels on pioche (un ou plusieurs = mélange). */
  themeIds: string[];
  /** Difficultés autorisées (au moins une). */
  difficulties: Difficulty[];
  /** Nombre de jetons (catégories différentes) à réunir pour gagner : 1 à 6. */
  tokensToWin: number;
  /** Bonnes réponses nécessaires dans une catégorie pour gagner son jeton : 1 ou 2. */
  answersPerToken: number;
  /** Chrono par question en secondes, ou null (désactivé). Géré par l'interface. */
  timerSeconds: number | null;
  /** Nombre maximum de questions d'affilée pour un même joueur. */
  maxQuestionsPerTurn: number;
}

export const DEFAULT_CONFIG: Omit<GameConfig, 'themeIds'> = {
  difficulties: [1, 2, 3],
  tokensToWin: 6,
  answersPerToken: 1,
  timerSeconds: null,
  maxQuestionsPerTurn: 3,
};

/** Joueur tel que saisi dans l'écran de réglages. */
export interface PlayerSetup {
  name: string;
  color: string;
  /**
   * Ancien symbole du pion. Conservé pour la compatibilité des sauvegardes ;
   * l'interface affiche désormais une silhouette commune, seule la couleur se choisit.
   */
  pawn: string;
}

export interface PlayerState extends PlayerSetup {
  id: string;
  /** Catégories dont le joueur possède le jeton (ordre d'obtention). */
  tokens: CategoryId[];
  /** Bonnes réponses accumulées vers un jeton pas encore gagné. */
  progress: Partial<Record<CategoryId, number>>;
  /** Statistiques simples, pour l'écran de fin. */
  stats: { asked: number; correct: number };
}

/**
 * Phases d'un tour :
 * roll → question → result → (roll | choose | tour suivant | finished)
 * choose → question (après une question bonus réussie)
 */
export type Phase = 'roll' | 'choose' | 'question' | 'result' | 'finished';

export interface CurrentQuestion {
  category: CategoryId;
  questionId: string;
  /** Choix dans l'ordre d'affichage (mélangés), si la question en a. */
  choices: string[] | null;
  /** Question bonus : le joueur possède déjà le jeton de cette catégorie. */
  isBonus: boolean;
  /** Vrai si aucune question n'était disponible aux difficultés choisies. */
  difficultyFallback: boolean;
}

export interface AnswerResult {
  playerId: string;
  questionId: string;
  category: CategoryId;
  correct: boolean;
  /** Réponse donnée (choix, vrai/faux) ; null pour une question jugée ou un temps écoulé. */
  given: string | boolean | null;
  timedOut: boolean;
  isBonus: boolean;
  /** Jeton gagné grâce à cette réponse. */
  tokenWon: CategoryId | null;
}

/** Modes de jeu disponibles. */
export type GameModeId = 'competitive' | 'coop';

/**
 * État d'une partie compétitive (mode historique). Le nom `GameState` est conservé
 * pour ne pas toucher au code existant ; `AnyGameState` couvre tous les modes.
 */
export interface GameState {
  version: 1;
  /** Absent dans les anciennes sauvegardes : vaut alors « competitive ». */
  mode?: 'competitive';
  config: GameConfig;
  players: PlayerState[];
  currentPlayer: number;
  phase: Phase;
  current: CurrentQuestion | null;
  lastResult: AnswerResult | null;
  /** Ids des questions déjà posées : jamais reposées dans la partie. */
  askedIds: string[];
  /** Questions posées au joueur courant pendant ce tour. */
  questionsThisTurn: number;
  /** Numéro de tour (commence à 1). */
  turn: number;
  rng: RngState;
  winnerId: string | null;
  /** Raison de fin : victoire, ou plus aucune question disponible. */
  endReason: 'victory' | 'exhausted' | null;
  /**
   * Questions vues lors des parties précédentes (de la plus ancienne à la plus récente) :
   * reprises seulement en dernier recours. Facultatif (anciennes sauvegardes).
   */
  recentIds?: string[];
}

export type GameAction =
  /** Lancer le dé de catégorie. */
  | { type: 'ROLL' }
  /** Choisir librement la catégorie (après une question bonus réussie). */
  | { type: 'CHOOSE_CATEGORY'; category: CategoryId }
  /** Répondre à une question à choix (QCM, vrai/faux, emoji ou résumé avec choix). */
  | { type: 'ANSWER'; given: string | boolean }
  /** Valider ou non une question ouverte après « Révéler la réponse ». */
  | { type: 'JUDGE'; correct: boolean }
  /** Temps écoulé : compte comme une mauvaise réponse. */
  | { type: 'TIMEOUT' }
  /** Passer à la suite après l'affichage du résultat. */
  | { type: 'CONTINUE' };

export class GameError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'GameError';
  }
}

export type CompetitiveState = GameState;

// ---------------------------------------------------------------------------
// Mode coopératif : l'équipe contre un adversaire qui avance sur une piste
// ---------------------------------------------------------------------------

/** Niveau de l'adversaire : il fixe la longueur de la piste (voir balance.ts). */
export type CoopLevel = 'facile' | 'normal' | 'difficile' | 'perso';

export interface CoopConfig {
  themeIds: string[];
  difficulties: Difficulty[];
  /** Bonnes réponses nécessaires dans une catégorie pour la valider : 1 à 3. */
  answersPerToken: number;
  /** Chrono par question (discussion + réponse), ou null. Temps écoulé = erreur. */
  timerSeconds: number | null;
  level: CoopLevel;
  /** Nombre d'étapes de la piste : l'adversaire gagne en atteignant la dernière. */
  trackLength: number;
  /** L'équipe choisit la catégorie (« Laisser le dé décider » reste possible), ou tirage imposé. */
  categoryPick: 'choice' | 'random';
}

export interface CoopState {
  version: 1;
  mode: 'coop';
  config: CoopConfig;
  /** Joueurs de l'équipe ; `currentPlayer` désigne le porte-parole du tour. */
  players: PlayerState[];
  currentPlayer: number;
  phase: Phase;
  current: CurrentQuestion | null;
  lastResult: AnswerResult | null;
  askedIds: string[];
  recentIds?: string[];
  /** Numéro de tour : une question = un tour (le porte-parole change à chaque tour). */
  turn: number;
  rng: RngState;
  /** Catégories validées par l'équipe, et progression vers les autres. */
  team: { tokens: CategoryId[]; progress: Partial<Record<CategoryId, number>> };
  /** Position de l'adversaire : de 0 (départ) à trackLength (il atteint son but). */
  threat: number;
  /** Bonnes réponses d'affilée, et meilleure série de la partie. */
  streak: number;
  bestStreak: number;
  /** Questions posées et réussies par catégorie (statistiques de fin). */
  categoryStats: Partial<Record<CategoryId, { asked: number; correct: number }>>;
  outcome: 'victory' | 'defeat' | 'exhausted' | null;
}

/** Une partie, quel que soit son mode. */
export type AnyGameState = GameState | CoopState;

export function isCoop(state: AnyGameState): state is CoopState {
  return state.mode === 'coop';
}
