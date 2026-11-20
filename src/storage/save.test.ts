// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest';
import { STORAGE_PREFIX } from '../config';
import { themePacks } from '../content/loader';
import {
  createCoopGame,
  createGame,
  createQuestionBank,
  DEFAULT_CONFIG,
  gameReducer,
  type CoopState,
} from '../engine';
import { PLAYERS } from '../engine/testUtils';
import {
  clearHistory,
  clearSavedGame,
  HISTORY_MAX,
  loadGame,
  loadHistory,
  loadPreferences,
  migrateSave,
  recordHistory,
  SAVE_VERSION,
  saveGame,
  savePreferences,
} from './save';

const bank = createQuestionBank(themePacks, ['mcu']);
const newGame = () => createGame({ ...DEFAULT_CONFIG, themeIds: ['mcu'] }, PLAYERS, bank, 123);
const newCoop = (players = PLAYERS.slice(0, 1)): CoopState =>
  createCoopGame(
    {
      themeIds: ['mcu'],
      difficulties: [1, 2, 3],
      answersPerToken: 1,
      timerSeconds: null,
      level: 'normal',
      trackLength: 6,
      categoryPick: 'choice',
    },
    players,
    bank,
    7,
  );
const store = (value: unknown) =>
  localStorage.setItem(`${STORAGE_PREFIX}partie`, JSON.stringify(value));

beforeEach(() => localStorage.clear());

describe('sauvegarde de partie', () => {
  it('restitue exactement la partie sauvegardée', () => {
    const game = gameReducer(newGame(), { type: 'ROLL' }, bank);
    saveGame(game, new Date('2026-01-02T10:00:00Z'));
    const loaded = loadGame(themePacks);
    expect(loaded?.savedAt).toBe('2026-01-02T10:00:00.000Z');
    expect(loaded?.game).toEqual(game);
  });

  it('renvoie null sans sauvegarde, puis après effacement', () => {
    expect(loadGame(themePacks)).toBeNull();
    saveGame(newGame());
    clearSavedGame();
    expect(loadGame(themePacks)).toBeNull();
  });

  it('ignore (et efface) une sauvegarde illisible', () => {
    localStorage.setItem(`${STORAGE_PREFIX}partie`, '{ pas du json');
    expect(loadGame(themePacks)).toBeNull();
  });

  it('ignore une partie dont une question n’existe plus dans le contenu', () => {
    const game = gameReducer(newGame(), { type: 'ROLL' }, bank);
    saveGame({ ...game, askedIds: ['mcu-9999'] });
    expect(loadGame(themePacks)).toBeNull();
    expect(localStorage.getItem(`${STORAGE_PREFIX}partie`)).toBeNull();
  });

  it('ignore une partie dont le thème a disparu', () => {
    saveGame({ ...newGame(), config: { ...newGame().config, themeIds: ['inconnu'] } });
    expect(loadGame(themePacks)).toBeNull();
  });

  it('ignore une partie terminée', () => {
    saveGame({ ...newGame(), phase: 'finished' });
    expect(loadGame(themePacks)).toBeNull();
  });
});

describe('sauvegarde : mode coopératif et migration', () => {
  it('restitue une partie coopérative en cours, même en solo', () => {
    let game = newCoop();
    game = gameReducer(game, { type: 'CHOOSE_CATEGORY', category: 'lieux' }, bank);
    saveGame(game);
    const loaded = loadGame(themePacks);
    expect(loaded?.version).toBe(SAVE_VERSION);
    expect(loaded?.game).toEqual(game);
  });

  it('ignore une partie coopérative incohérente (adversaire hors de la piste)', () => {
    saveGame({ ...newCoop(), threat: 99 });
    expect(loadGame(themePacks)).toBeNull();
    saveGame({ ...newCoop(), team: { tokens: ['inconnue' as never], progress: {} } });
    expect(loadGame(themePacks)).toBeNull();
  });

  it('migre une sauvegarde v1 (compétitive, sans mode) vers la v2', () => {
    const game = gameReducer(newGame(), { type: 'ROLL' }, bank);
    const legacy: Record<string, unknown> = { ...game };
    delete legacy.mode;
    store({ version: 1, savedAt: '2026-01-02T10:00:00.000Z', game: legacy });
    const loaded = loadGame(themePacks);
    expect(loaded?.version).toBe(SAVE_VERSION);
    expect(loaded?.game).toEqual({ ...legacy, mode: 'competitive' });
    // La partie migrée se joue normalement (aiguillée vers le moteur compétitif).
    expect(gameReducer(loaded!.game, { type: 'TIMEOUT' }, bank).phase).toBe('result');
  });

  it('ignore une version inconnue ou un mode inconnu', () => {
    store({ version: 99, savedAt: 'x', game: newGame() });
    expect(loadGame(themePacks)).toBeNull();
    saveGame({ ...newGame(), mode: 'duel' as never });
    expect(loadGame(themePacks)).toBeNull();
  });

  it('migrateSave ne touche pas une sauvegarde déjà en v2', () => {
    const save = { version: SAVE_VERSION, savedAt: 'x', game: {} };
    expect(migrateSave(save)).toBe(save);
    expect(migrateSave(null)).toBeNull();
  });
});

describe('préférences', () => {
  it('mémorise le mode coopératif et une équipe d’un joueur', () => {
    const config = {
      ...DEFAULT_CONFIG,
      mode: 'coop' as const,
      coopLevel: 'perso' as const,
      coopTrack: 12,
      categoryPick: 'random' as const,
    };
    savePreferences({ themeIds: ['mcu'], players: PLAYERS.slice(0, 1), config });
    expect(loadPreferences(themePacks)).toEqual({
      themeIds: ['mcu'],
      players: PLAYERS.slice(0, 1),
      config,
    });
  });

  it('écarte les options coopératives invalides', () => {
    const config = {
      ...DEFAULT_CONFIG,
      mode: 'x',
      coopLevel: 'extrême',
      coopTrack: 99,
      categoryPick: 1,
    };
    savePreferences({ themeIds: ['mcu'], players: PLAYERS, config: config as never });
    expect(loadPreferences(themePacks)?.config).toEqual(DEFAULT_CONFIG);
  });

  it('mémorise thèmes, joueurs et réglages', () => {
    savePreferences({ themeIds: ['mcu'], players: PLAYERS, config: DEFAULT_CONFIG });
    expect(loadPreferences(themePacks)).toEqual({
      themeIds: ['mcu'],
      players: PLAYERS,
      config: DEFAULT_CONFIG,
    });
  });

  it('retire les thèmes qui n’existent plus', () => {
    savePreferences({ themeIds: ['mcu', 'disparu'], players: PLAYERS, config: DEFAULT_CONFIG });
    expect(loadPreferences(themePacks)?.themeIds).toEqual(['mcu']);
  });

  it('résiste à un stockage corrompu', () => {
    localStorage.setItem(`${STORAGE_PREFIX}preferences`, '42');
    expect(loadPreferences(themePacks)).toBeNull();
  });
});

describe('historique des questions vues', () => {
  it('ajoute les questions dans l’ordre, sans doublon, la plus récente à la fin', () => {
    recordHistory(['a', 'b']);
    recordHistory(['c', 'a']);
    expect(loadHistory()).toEqual(['b', 'c', 'a']);
  });

  it('oublie les plus anciennes au-delà du plafond', () => {
    recordHistory(Array.from({ length: HISTORY_MAX + 10 }, (_, i) => `q${i}`));
    const history = loadHistory();
    expect(history).toHaveLength(HISTORY_MAX);
    expect(history[0]).toBe('q10');
  });

  it('peut être effacé', () => {
    recordHistory(['a']);
    clearHistory();
    expect(loadHistory()).toEqual([]);
  });
});
