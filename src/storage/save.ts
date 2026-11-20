/**
 * Sauvegarde locale (localStorage) : partie en cours et préférences.
 * Tout accès est protégé : navigation privée ou stockage bloqué → le jeu fonctionne sans.
 * Format versionné ; une sauvegarde illisible ou incompatible est simplement ignorée.
 */
import { STORAGE_PREFIX } from '../config';
import { CATEGORY_IDS, DIFFICULTIES } from '../content/categories';
import type { ThemePack } from '../content/types';
import { createQuestionBank, type GameConfig, type GameState, type PlayerSetup } from '../engine';

const GAME_KEY = `${STORAGE_PREFIX}partie`;
const PREFS_KEY = `${STORAGE_PREFIX}preferences`;

function read(key: string): unknown {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? null : JSON.parse(raw);
  } catch {
    return null;
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Stockage indisponible ou plein : on continue sans sauvegarder.
  }
}

function remove(key: string) {
  try {
    localStorage.removeItem(key);
  } catch {
    // idem
  }
}

const isObject = (x: unknown): x is Record<string, unknown> =>
  typeof x === 'object' && x !== null && !Array.isArray(x);

// ---------------------------------------------------------------------------
// Partie en cours
// ---------------------------------------------------------------------------

export interface SavedGame {
  version: 1;
  savedAt: string;
  game: GameState;
}

export function saveGame(game: GameState, now = new Date()) {
  const save: SavedGame = { version: 1, savedAt: now.toISOString(), game };
  write(GAME_KEY, save);
}

export function clearSavedGame() {
  remove(GAME_KEY);
}

/**
 * Vérifie qu'une partie sauvegardée est encore jouable avec le contenu actuel :
 * thèmes présents, questions posées toujours existantes, état cohérent.
 */
export function isPlayable(game: unknown, packs: readonly ThemePack[]): game is GameState {
  if (!isObject(game) || game.version !== 1) return false;
  if (!['roll', 'choose', 'question', 'result'].includes(game.phase as string)) return false;
  if (!isObject(game.config) || !Array.isArray(game.players) || !Array.isArray(game.askedIds)) {
    return false;
  }
  const config = game.config as unknown as GameConfig;
  if (!Array.isArray(config.themeIds) || config.themeIds.length === 0) return false;
  if (!config.themeIds.every((id) => packs.some((p) => p.theme.id === id))) return false;
  if (!config.difficulties?.every((d) => DIFFICULTIES.includes(d))) return false;

  const players = game.players as unknown[];
  if (players.length < 2) return false;
  for (const p of players) {
    if (!isObject(p) || typeof p.name !== 'string' || !Array.isArray(p.tokens)) return false;
    if (!(p.tokens as unknown[]).every((c) => CATEGORY_IDS.includes(c as never))) return false;
  }
  if (
    typeof game.currentPlayer !== 'number' ||
    game.currentPlayer < 0 ||
    game.currentPlayer >= players.length
  ) {
    return false;
  }

  const bank = createQuestionBank(packs, config.themeIds);
  if (!(game.askedIds as unknown[]).every((id) => bank.byId.has(id as string))) return false;
  if (game.phase === 'question' || game.phase === 'result') {
    const current = game.current;
    if (!isObject(current) || !bank.byId.has(current.questionId as string)) return false;
  }
  return true;
}

/** Partie sauvegardée, ou null si absente / illisible / plus compatible avec le contenu. */
export function loadGame(packs: readonly ThemePack[]): SavedGame | null {
  const save = read(GAME_KEY);
  if (!isObject(save) || save.version !== 1 || typeof save.savedAt !== 'string') return null;
  if (!isPlayable(save.game, packs)) {
    clearSavedGame();
    return null;
  }
  return save as unknown as SavedGame;
}

// ---------------------------------------------------------------------------
// Préférences (derniers thèmes, joueurs et réglages)
// ---------------------------------------------------------------------------

export interface Preferences {
  themeIds: string[];
  players: PlayerSetup[];
  config: Omit<GameConfig, 'themeIds'>;
}

export function savePreferences(prefs: Preferences) {
  write(PREFS_KEY, { version: 1, ...prefs });
}

/** Préférences enregistrées, nettoyées (thèmes disparus retirés), ou null. */
export function loadPreferences(packs: readonly ThemePack[]): Preferences | null {
  const raw = read(PREFS_KEY);
  if (!isObject(raw) || raw.version !== 1) return null;
  if (!Array.isArray(raw.themeIds) || !Array.isArray(raw.players) || !isObject(raw.config)) {
    return null;
  }
  const players = (raw.players as unknown[]).filter(
    (p): p is PlayerSetup =>
      isObject(p) &&
      typeof p.name === 'string' &&
      typeof p.color === 'string' &&
      typeof p.pawn === 'string',
  );
  if (players.length < 2) return null;
  return {
    themeIds: (raw.themeIds as unknown[]).filter(
      (id): id is string => typeof id === 'string' && packs.some((p) => p.theme.id === id),
    ),
    players,
    config: raw.config as unknown as Preferences['config'],
  };
}

// ---------------------------------------------------------------------------
// Historique des questions vues (toutes parties confondues)
// ---------------------------------------------------------------------------

const HISTORY_KEY = `${STORAGE_PREFIX}historique`;
/** Au-delà, on oublie les plus anciennes. */
export const HISTORY_MAX = 1500;

/** Ids des questions déjà vues, de la plus ancienne à la plus récente. */
export function loadHistory(): string[] {
  const raw = read(HISTORY_KEY);
  return Array.isArray(raw) ? raw.filter((id): id is string => typeof id === 'string') : [];
}

/** Ajoute des questions vues (déplacées en fin de liste si elles y étaient déjà). */
export function recordHistory(ids: readonly string[]) {
  if (ids.length === 0) return;
  const added = new Set(ids);
  const next = [...loadHistory().filter((id) => !added.has(id)), ...added];
  write(HISTORY_KEY, next.slice(-HISTORY_MAX));
}

export function clearHistory() {
  remove(HISTORY_KEY);
}
