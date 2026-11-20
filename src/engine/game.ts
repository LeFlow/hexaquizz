/**
 * Règles du jeu : création de partie et reducer d'actions.
 * Fonctions pures : (état, action, banque) → nouvel état. Aucun effet de bord.
 */
import { CATEGORY_IDS, DIFFICULTIES, type CategoryId } from '../content/categories';
import type { Question } from '../content/types';
import { LIMITS } from '../config';
import {
  availableCategories,
  drawQuestion,
  getQuestion,
  hasChoices,
  isCorrectAnswer,
  type QuestionBank,
} from './deck';
import { pick, shuffle, type RngState } from './rng';
import {
  GameError,
  type AnswerResult,
  type GameAction,
  type GameConfig,
  type GameState,
  type PlayerSetup,
  type PlayerState,
} from './types';

// ---------------------------------------------------------------------------
// Création
// ---------------------------------------------------------------------------

/** Vérifie les réglages et lève une GameError explicite si quelque chose cloche. */
export function validateSetup(config: GameConfig, players: PlayerSetup[], bank: QuestionBank) {
  if (config.themeIds.length === 0) throw new GameError('Choisis au moins un thème.');
  if (config.difficulties.length === 0) throw new GameError('Choisis au moins une difficulté.');
  if (config.difficulties.some((d) => !DIFFICULTIES.includes(d))) {
    throw new GameError('Difficulté inconnue.');
  }
  const isInt = (n: number, min: number, max: number) =>
    Number.isInteger(n) && n >= min && n <= max;
  if (!isInt(config.tokensToWin, 1, CATEGORY_IDS.length)) {
    throw new GameError(
      `Le nombre de jetons à gagner doit être entre 1 et ${CATEGORY_IDS.length}.`,
    );
  }
  if (!isInt(config.answersPerToken, 1, 3)) {
    throw new GameError('Le nombre de bonnes réponses par jeton doit être entre 1 et 3.');
  }
  if (!isInt(config.maxQuestionsPerTurn, 1, 10)) {
    throw new GameError('Le nombre de questions par tour doit être entre 1 et 10.');
  }
  if (config.timerSeconds !== null && !(config.timerSeconds > 0)) {
    throw new GameError('Le chrono doit être positif.');
  }
  if (players.length < LIMITS.minPlayers || players.length > LIMITS.maxPlayers) {
    throw new GameError(`Il faut entre ${LIMITS.minPlayers} et ${LIMITS.maxPlayers} joueurs.`);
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

export function createGame(
  config: GameConfig,
  players: PlayerSetup[],
  bank: QuestionBank,
  seed: RngState,
  /** Historique des parties précédentes (ids, du plus ancien au plus récent). */
  recentIds: readonly string[] = [],
): GameState {
  validateSetup(config, players, bank);
  return {
    version: 1,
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
    phase: 'roll',
    current: null,
    lastResult: null,
    askedIds: [],
    questionsThisTurn: 0,
    turn: 1,
    rng: seed >>> 0,
    winnerId: null,
    endReason: null,
    recentIds: recentIds.filter((id) => bank.byId.has(id)),
  };
}

// ---------------------------------------------------------------------------
// Sélecteurs (lecture seule, pratiques pour l'interface)
// ---------------------------------------------------------------------------

export function activePlayer(state: GameState): PlayerState {
  return state.players[state.currentPlayer]!;
}

export function currentQuestion(state: GameState, bank: QuestionBank): Question | null {
  return state.current ? getQuestion(bank, state.current.questionId) : null;
}

/** La question en cours se joue-t-elle en « révéler puis juger » ? */
export function needsJudgement(state: GameState, bank: QuestionBank): boolean {
  const q = currentQuestion(state, bank);
  return q !== null && !hasChoices(q);
}

/** Catégories qu'il manque au joueur, parmi celles qui ont encore des questions. */
export function missingCategories(state: GameState, bank: QuestionBank, player: PlayerState) {
  const available = availableCategories(bank, state.askedIds);
  return available.filter((c) => !player.tokens.includes(c));
}

// ---------------------------------------------------------------------------
// Reducer
// ---------------------------------------------------------------------------

function expectPhase(state: GameState, ...phases: GameState['phase'][]) {
  if (!phases.includes(state.phase)) {
    throw new GameError(`Action impossible pendant la phase « ${state.phase} ».`);
  }
}

function finishExhausted(state: GameState): GameState {
  return { ...state, phase: 'finished', current: null, endReason: 'exhausted', winnerId: null };
}

function updatePlayer(
  state: GameState,
  update: (p: PlayerState) => PlayerState,
): GameState['players'] {
  return state.players.map((p, i) => (i === state.currentPlayer ? update(p) : p));
}

/** Tire une question dans la catégorie et passe en phase « question ». */
function startQuestion(state: GameState, category: CategoryId, bank: QuestionBank): GameState {
  const [draw, rngAfterDraw] = drawQuestion(
    bank,
    category,
    state.config.difficulties,
    state.askedIds,
    state.rng,
    state.recentIds,
  );
  if (!draw) throw new GameError(`Plus aucune question dans la catégorie « ${category} ».`);

  const q = draw.question;
  let rng = rngAfterDraw;
  let choices: string[] | null = null;
  if ('choices' in q && q.choices) [choices, rng] = shuffle(rng, q.choices);

  const player = activePlayer(state);
  return {
    ...state,
    rng,
    phase: 'question',
    current: {
      category,
      questionId: q.id,
      choices,
      isBonus: player.tokens.includes(category),
      difficultyFallback: draw.difficultyFallback,
    },
    lastResult: null,
    askedIds: [...state.askedIds, q.id],
    questionsThisTurn: state.questionsThisTurn + 1,
    players: updatePlayer(state, (p) => ({
      ...p,
      stats: { ...p.stats, asked: p.stats.asked + 1 },
    })),
  };
}

/** Applique le résultat d'une réponse : jeton, progression, victoire. */
function resolveAnswer(
  state: GameState,
  correct: boolean,
  given: string | boolean | null,
  timedOut: boolean,
): GameState {
  const current = state.current!;
  const player = activePlayer(state);
  let tokenWon: CategoryId | null = null;

  const players = updatePlayer(state, (p) => {
    const stats = { asked: p.stats.asked, correct: p.stats.correct + (correct ? 1 : 0) };
    if (!correct || current.isBonus) return { ...p, stats };

    const count = (p.progress[current.category] ?? 0) + 1;
    if (count >= state.config.answersPerToken) {
      tokenWon = current.category;
      const progress = { ...p.progress };
      delete progress[current.category];
      return { ...p, stats, progress, tokens: [...p.tokens, current.category] };
    }
    return { ...p, stats, progress: { ...p.progress, [current.category]: count } };
  });

  const updated = players[state.currentPlayer]!;
  const won = updated.tokens.length >= state.config.tokensToWin;

  const lastResult: AnswerResult = {
    playerId: player.id,
    questionId: current.questionId,
    category: current.category,
    correct,
    given,
    timedOut,
    isBonus: current.isBonus,
    tokenWon,
  };

  return {
    ...state,
    players,
    phase: 'result',
    lastResult,
    winnerId: won ? player.id : null,
    endReason: won ? 'victory' : null,
  };
}

/** Ce qui se passera après le résultat affiché (utile à l'interface pour le libellé du bouton). */
export type NextStep = 'victory' | 'exhausted' | 'replay' | 'choose' | 'next-player';

export function nextStep(state: GameState, bank: QuestionBank): NextStep {
  if (state.winnerId) return 'victory';
  if (availableCategories(bank, state.askedIds).length === 0) return 'exhausted';
  const result = state.lastResult;
  const canReplay =
    result !== null && result.correct && state.questionsThisTurn < state.config.maxQuestionsPerTurn;
  if (!canReplay) return 'next-player';
  return result.isBonus ? 'choose' : 'replay';
}

export interface RankedPlayer {
  player: PlayerState;
  rank: number;
}

/**
 * Classement : vainqueur d'abord, puis nombre de jetons, puis bonnes réponses,
 * puis le moins de questions posées. Égalité parfaite = même rang.
 */
export function ranking(state: GameState): RankedPlayer[] {
  const key = (p: PlayerState) => [
    p.id === state.winnerId ? 1 : 0,
    p.tokens.length,
    p.stats.correct,
    -p.stats.asked,
  ];
  const compare = (a: PlayerState, b: PlayerState) => {
    const [ka, kb] = [key(a), key(b)];
    const i = ka.findIndex((v, k) => v !== kb[k]);
    return i === -1 ? 0 : kb[i]! - ka[i]!;
  };
  const sorted = [...state.players].sort(compare);
  const result: RankedPlayer[] = [];
  sorted.forEach((player, i) => {
    const prev = sorted[i - 1];
    const rank = prev && compare(prev, player) === 0 ? result[i - 1]!.rank : i + 1;
    result.push({ player, rank });
  });
  return result;
}

/** Après le résultat : rejouer, choisir, passer la main ou terminer. */
function continueGame(state: GameState, bank: QuestionBank): GameState {
  const step = nextStep(state, bank);
  if (step === 'victory') return { ...state, phase: 'finished', current: null };
  if (step === 'exhausted') return finishExhausted(state);
  if (step === 'replay' || step === 'choose') {
    return { ...state, current: null, phase: step === 'choose' ? 'choose' : 'roll' };
  }

  // Main au joueur suivant.
  return {
    ...state,
    current: null,
    phase: 'roll',
    currentPlayer: (state.currentPlayer + 1) % state.players.length,
    questionsThisTurn: 0,
    turn: state.turn + 1,
  };
}

export function gameReducer(state: GameState, action: GameAction, bank: QuestionBank): GameState {
  switch (action.type) {
    case 'ROLL': {
      expectPhase(state, 'roll');
      // Le dé ne tombe que sur des catégories qui ont encore des questions.
      const available = availableCategories(bank, state.askedIds);
      if (available.length === 0) return finishExhausted(state);
      const [category, rng] = pick(state.rng, available);
      return startQuestion({ ...state, rng }, category, bank);
    }

    case 'CHOOSE_CATEGORY': {
      expectPhase(state, 'choose');
      if (!availableCategories(bank, state.askedIds).includes(action.category)) {
        throw new GameError(`Catégorie indisponible : « ${action.category} ».`);
      }
      return startQuestion(state, action.category, bank);
    }

    case 'ANSWER': {
      expectPhase(state, 'question');
      const q = currentQuestion(state, bank)!;
      if (!hasChoices(q)) throw new GameError('Cette question se valide avec JUDGE.');
      return resolveAnswer(state, isCorrectAnswer(q, action.given), action.given, false);
    }

    case 'JUDGE': {
      expectPhase(state, 'question');
      const q = currentQuestion(state, bank)!;
      if (hasChoices(q)) throw new GameError('Cette question se valide avec ANSWER.');
      return resolveAnswer(state, action.correct, null, false);
    }

    case 'TIMEOUT': {
      expectPhase(state, 'question');
      return resolveAnswer(state, false, null, true);
    }

    case 'CONTINUE': {
      expectPhase(state, 'result');
      return continueGame(state, bank);
    }
  }
}
