// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest';
import { STORAGE_PREFIX } from '../config';
import { themePacks } from '../content/loader';
import { createGame, createQuestionBank, DEFAULT_CONFIG, gameReducer } from '../engine';
import { PLAYERS } from '../engine/testUtils';
import {
  clearHistory,
  clearSavedGame,
  HISTORY_MAX,
  loadGame,
  loadHistory,
  loadPreferences,
  recordHistory,
  saveGame,
  savePreferences,
} from './save';

const bank = createQuestionBank(themePacks, ['mcu']);
const newGame = () => createGame({ ...DEFAULT_CONFIG, themeIds: ['mcu'] }, PLAYERS, bank, 123);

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

describe('préférences', () => {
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
