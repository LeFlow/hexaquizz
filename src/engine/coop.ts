/**
 * Mode coopératif : toute l'équipe joue ensemble contre un adversaire qui avance sur
 * une piste. Chaque erreur (ou temps écoulé) le fait avancer d'une étape ; l'équipe gagne
 * en validant toutes les catégories avant qu'il n'atteigne la dernière étape.
 * Aucun vocabulaire de thème ici : l'adversaire et sa piste sont décrits par le contenu.
 */
import { CATEGORY_IDS, DIFFICULTIES, type CategoryId } from '../content/categories';
import { COOP_BALANCE } from './balance';
import { availableCategories, type QuestionBank } from './deck';
import { pick, type RngState } from './rng';
import { drawFor, evaluate, expectPhase, questionOf } from './turn';
import {
  GameError,
  type AnswerResult,
  type CoopConfig,
  type CoopState,
  type GameAction,
  type PlayerSetup,
  type PlayerState,
} from './types';

// ---------------------------------------------------------------------------
// Création
// ---------------------------------------------------------------------------

export function validateCoopSetup(config: CoopConfig, players: PlayerSetup[], bank: QuestionBank) {
  if (config.themeIds.length === 0) throw new GameError('Choisis au moins un thème.');
  if (config.difficulties.length === 0) throw new GameError('Choisis au moins une difficulté.');
  if (config.difficulties.some((d) => !DIFFICULTIES.includes(d))) {
    throw new GameError('Difficulté inconnue.');
  }
  const isInt = (n: number, min: number, max: number) =>
    Number.isInteger(n) && n >= min && n <= max;
  if (!isInt(config.answersPerToken, 1, 3)) {
    throw new GameError('Le nombre de bonnes réponses par catégorie doit être entre 1 et 3.');
  }
  const { min, max } = COOP_BALANCE.customTrack;
  if (!isInt(config.trackLength, min, max)) {
    throw new GameError(`La piste doit compter entre ${min} et ${max} étapes.`);
  }
  if (config.timerSeconds !== null && !(config.timerSeconds > 0)) {
    throw new GameError('Le chrono doit être positif.');
  }
  const team = COOP_BALANCE.players;
  if (players.length < team.min || players.length > team.max) {
    throw new GameError(`L'équipe doit compter entre ${team.min} et ${team.max} joueurs.`);
  }
  const names = players.map((p) => p.name.trim().toLowerCase());
  if (names.some((n) => n.length === 0)) throw new GameError('Chaque joueur doit avoir un nom.');
  if (new Set(names).size !== names.length) throw new GameError('Deux joueurs ont le même nom.');
  const colors = players.map((p) => p.color.toLowerCase());
  if (new Set(colors).size !== colors.length) {
    throw new GameError(
      'Deux joueurs ont la même couleur : choisis-en une différente pour chacun.',
    );
  }
  if (bank.questions.length === 0) throw new GameError('Aucune question pour ces thèmes.');
}

export function createCoopGame(
  config: CoopConfig,
  players: PlayerSetup[],
  bank: QuestionBank,
  seed: RngState,
  /** Historique des parties précédentes (ids, du plus ancien au plus récent). */
  recentIds: readonly string[] = [],
): CoopState {
  validateCoopSetup(config, players, bank);
  return {
    version: 1,
    mode: 'coop',
    config: { ...config, themeIds: [...config.themeIds], difficulties: [...config.difficulties] },
    players: players.map((p, i): PlayerState => ({
      id: `p${i + 1}`,
      name: p.name.trim(),
      color: p.color,
      pawn: p.pawn,
      tokens: [],
      progress: {},
      stats: { asked: 0, correct: 0 },
    })),
    currentPlayer: 0,
    phase: config.categoryPick === 'choice' ? 'choose' : 'roll',
    current: null,
    lastResult: null,
    askedIds: [],
    recentIds: recentIds.filter((id) => bank.byId.has(id)),
    turn: 1,
    rng: seed >>> 0,
    team: { tokens: [], progress: {} },
    threat: 0,
    streak: 0,
    bestStreak: 0,
    categoryStats: {},
    outcome: null,
  };
}

// ---------------------------------------------------------------------------
// Sélecteurs
// ---------------------------------------------------------------------------

/** Porte-parole du tour : celui qui donne la réponse finale de l'équipe. */
export function spokesperson(state: CoopState): PlayerState {
  return state.players[state.currentPlayer]!;
}

/** Catégories encore à valider ET qui ont encore des questions disponibles. */
export function remainingCategories(state: CoopState, bank: QuestionBank): CategoryId[] {
  const available = availableCategories(bank, state.askedIds);
  return available.filter((c) => !state.team.tokens.includes(c));
}

/** Erreurs encore permises avant que l'adversaire n'atteigne son but. */
export function errorsLeft(state: CoopState): number {
  return Math.max(0, state.config.trackLength - 1 - state.threat);
}

/** Palier d'ambiance selon l'avancement de l'adversaire. */
export type ThreatStage = 'start' | 'middle' | 'danger' | 'last';

export function threatStage(state: CoopState): ThreatStage {
  if (state.threat >= state.config.trackLength - 1) return 'last';
  const ratio = state.threat / state.config.trackLength;
  if (ratio >= COOP_BALANCE.stageThresholds.danger) return 'danger';
  if (ratio >= COOP_BALANCE.stageThresholds.middle) return 'middle';
  return 'start';
}

export type CoopNextStep = 'victory' | 'defeat' | 'exhausted' | 'choose' | 'roll';

/** Ce qui se passera après le résultat affiché. */
export function coopNextStep(state: CoopState, bank: QuestionBank): CoopNextStep {
  if (state.outcome === 'victory' || state.outcome === 'defeat') return state.outcome;
  if (remainingCategories(state, bank).length === 0) return 'exhausted';
  return state.config.categoryPick === 'choice' ? 'choose' : 'roll';
}

export interface CoopStats {
  answered: number;
  correct: number;
  /** Taux de réussite, de 0 à 1 (0 si aucune question). */
  successRate: number;
  bestStreak: number;
  /** Catégories au meilleur et au plus faible taux de réussite (au moins 2 questions). */
  strongest: CategoryId | null;
  weakest: CategoryId | null;
  /** Porte-parole(s) ayant donné le plus de bonnes réponses (mention spéciale). */
  topSpokespeople: PlayerState[];
}

/** Statistiques de fin de partie, pensées pour un affichage bienveillant. */
export function coopStats(state: CoopState): CoopStats {
  const answered = state.players.reduce((n, p) => n + p.stats.asked, 0);
  const correct = state.players.reduce((n, p) => n + p.stats.correct, 0);

  const rated = CATEGORY_IDS.flatMap((c) => {
    const s = state.categoryStats[c];
    return s && s.asked >= 2 ? [{ c, rate: s.correct / s.asked }] : [];
  });
  const byRate = [...rated].sort((a, b) => b.rate - a.rate);
  const strongest = byRate[0]?.c ?? null;
  const weakest = byRate.length >= 2 ? byRate[byRate.length - 1]!.c : null;

  const best = Math.max(0, ...state.players.map((p) => p.stats.correct));
  const topSpokespeople = best > 0 ? state.players.filter((p) => p.stats.correct === best) : [];

  return {
    answered,
    correct,
    successRate: answered > 0 ? correct / answered : 0,
    bestStreak: state.bestStreak,
    strongest,
    weakest: weakest !== strongest ? weakest : null,
    topSpokespeople,
  };
}

// ---------------------------------------------------------------------------
// Reducer
// ---------------------------------------------------------------------------

function startQuestion(state: CoopState, category: CategoryId, bank: QuestionBank): CoopState {
  if (!remainingCategories(state, bank).includes(category)) {
    throw new GameError(`Catégorie indisponible : « ${category} ».`);
  }
  const drawn = drawFor(state, category, bank);
  return {
    ...state,
    rng: drawn.rng,
    phase: 'question',
    current: { ...drawn.current, isBonus: false },
    lastResult: null,
    askedIds: drawn.askedIds,
    players: state.players.map((p, i) =>
      i === state.currentPlayer ? { ...p, stats: { ...p.stats, asked: p.stats.asked + 1 } } : p,
    ),
  };
}

/**
 * Applique une réponse. Une bonne réponse fait progresser (puis valider) la catégorie ;
 * une erreur fait avancer l'adversaire d'une étape. La victoire de l'équipe est vérifiée
 * AVANT la défaite (règle utile si de futures variantes rendaient les deux simultanées).
 */
function resolve(
  state: CoopState,
  correct: boolean,
  given: string | boolean | null,
  timedOut: boolean,
): CoopState {
  const current = state.current!;
  const category = current.category;
  const speaker = spokesperson(state);

  let team = state.team;
  let tokenWon: CategoryId | null = null;
  if (correct) {
    const count = (team.progress[category] ?? 0) + 1;
    if (count >= state.config.answersPerToken) {
      const progress = { ...team.progress };
      delete progress[category];
      team = { tokens: [...team.tokens, category], progress };
      tokenWon = category;
    } else {
      team = { ...team, progress: { ...team.progress, [category]: count } };
    }
  }

  const threat = correct ? state.threat : Math.min(state.config.trackLength, state.threat + 1);
  const streak = correct ? state.streak + 1 : 0;
  const prev = state.categoryStats[category] ?? { asked: 0, correct: 0 };

  const won = team.tokens.length >= CATEGORY_IDS.length;
  const lost = !won && threat >= state.config.trackLength;

  const lastResult: AnswerResult = {
    playerId: speaker.id,
    questionId: current.questionId,
    category,
    correct,
    given,
    timedOut,
    isBonus: false,
    tokenWon,
  };

  return {
    ...state,
    phase: 'result',
    lastResult,
    team,
    threat,
    streak,
    bestStreak: Math.max(state.bestStreak, streak),
    categoryStats: {
      ...state.categoryStats,
      [category]: { asked: prev.asked + 1, correct: prev.correct + (correct ? 1 : 0) },
    },
    players: state.players.map((p, i) =>
      i === state.currentPlayer && correct
        ? { ...p, stats: { ...p.stats, correct: p.stats.correct + 1 } }
        : p,
    ),
    outcome: won ? 'victory' : lost ? 'defeat' : null,
  };
}

/** Après le résultat : fin de partie, ou tour suivant avec le porte-parole suivant. */
function continueGame(state: CoopState, bank: QuestionBank): CoopState {
  const step = coopNextStep(state, bank);
  if (step === 'victory' || step === 'defeat') {
    return { ...state, phase: 'finished', current: null };
  }
  if (step === 'exhausted') {
    return { ...state, phase: 'finished', current: null, outcome: 'exhausted' };
  }
  return {
    ...state,
    phase: step,
    current: null,
    currentPlayer: (state.currentPlayer + 1) % state.players.length,
    turn: state.turn + 1,
  };
}

export function coopReducer(state: CoopState, action: GameAction, bank: QuestionBank): CoopState {
  switch (action.type) {
    case 'ROLL': {
      // En mode « choix », l'équipe peut aussi laisser le dé décider.
      expectPhase(state.phase, 'roll', 'choose');
      const remaining = remainingCategories(state, bank);
      if (remaining.length === 0) {
        return { ...state, phase: 'finished', current: null, outcome: 'exhausted' };
      }
      const [category, rng] = pick(state.rng, remaining);
      return startQuestion({ ...state, rng }, category, bank);
    }

    case 'CHOOSE_CATEGORY':
      expectPhase(state.phase, 'choose');
      return startQuestion(state, action.category, bank);

    case 'ANSWER':
    case 'JUDGE':
    case 'TIMEOUT': {
      expectPhase(state.phase, 'question');
      const { correct, given, timedOut } = evaluate(action, questionOf(state, bank)!);
      return resolve(state, correct, given, timedOut);
    }

    case 'CONTINUE':
      expectPhase(state.phase, 'result');
      return continueGame(state, bank);
  }
}
