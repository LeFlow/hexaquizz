import { describe, expect, it } from 'vitest';
import { CATEGORY_IDS, type CategoryId } from '../content/categories';
import { themePacks } from '../content/loader';
import { COOP_BALANCE, trackLengthFor } from './balance';
import {
  coopNextStep,
  coopReducer,
  coopStats,
  createCoopGame,
  errorsLeft,
  remainingCategories,
  spokesperson,
  threatStage,
} from './coop';
import { createQuestionBank, type QuestionBank } from './deck';
import { gameReducer } from './modes';
import { checkCoopPool, questionsNeededPerCategory } from './pool';
import { nextRandom } from './rng';
import { answerAction, makeBank, makePack, makeQuestion, newGame } from './testUtils';
import type { CoopConfig, CoopState, GameAction, PlayerSetup } from './types';

const team = (n: number): PlayerSetup[] =>
  Array.from({ length: n }, (_, i) => ({
    name: `Joueur ${i + 1}`,
    color: `#00000${i}`,
    pawn: 'joueur',
  }));

const coopConfig = (overrides: Partial<CoopConfig> = {}): CoopConfig => ({
  themeIds: ['test'],
  difficulties: [1, 2, 3],
  answersPerToken: 1,
  timerSeconds: null,
  level: 'normal',
  trackLength: 8,
  categoryPick: 'choice',
  ...overrides,
});

/** Banque riche : 20 questions par catégorie. */
const bigBank = () => createQuestionBank([makePack('test', 20)], ['test']);

const newCoop = (bank: QuestionBank, overrides: Partial<CoopConfig> = {}, players = 2, seed = 1) =>
  createCoopGame(coopConfig(overrides), team(players), bank, seed);

const play = (state: CoopState, bank: QuestionBank, ...actions: GameAction[]) =>
  actions.reduce((s, a) => coopReducer(s, a, bank), state);

/** Choisit une catégorie, répond juste ou faux, puis passe à la suite. */
function turn(state: CoopState, bank: QuestionBank, correct: boolean, category?: CategoryId) {
  const chosen = category ?? remainingCategories(state, bank)[0]!;
  const asked = play(state, bank, { type: 'CHOOSE_CATEGORY', category: chosen });
  const answered = play(asked, bank, answerAction(asked as never, bank, correct));
  return answered;
}
const next = (state: CoopState, bank: QuestionBank) => play(state, bank, { type: 'CONTINUE' });

describe('création', () => {
  it('démarre en phase de choix, adversaire au départ, aucune catégorie validée', () => {
    const state = newCoop(bigBank());
    expect(state).toMatchObject({ mode: 'coop', phase: 'choose', threat: 0, outcome: null });
    expect(state.team.tokens).toEqual([]);
    expect(errorsLeft(state)).toBe(7);
  });

  it('démarre en phase « dé » quand la catégorie est tirée au hasard', () => {
    expect(newCoop(bigBank(), { categoryPick: 'random' }).phase).toBe('roll');
  });

  it('accepte une équipe d’un seul joueur (solo) et refuse sept joueurs', () => {
    expect(newCoop(bigBank(), {}, 1).players).toHaveLength(1);
    expect(() => newCoop(bigBank(), {}, 7)).toThrow(/entre 1 et 6/);
  });

  it('refuse une piste hors bornes', () => {
    expect(() => newCoop(bigBank(), { trackLength: 2 })).toThrow(/étapes/);
    expect(() => newCoop(bigBank(), { trackLength: 30 })).toThrow(/étapes/);
  });
});

describe('déroulement', () => {
  it('une bonne réponse valide la catégorie, qui n’est plus proposée', () => {
    const bank = bigBank();
    const state = turn(newCoop(bank), bank, true, 'lieux');
    expect(state.lastResult).toMatchObject({ correct: true, tokenWon: 'lieux' });
    expect(state.team.tokens).toEqual(['lieux']);
    expect(state.threat).toBe(0);
    const after = next(state, bank);
    expect(remainingCategories(after, bank)).not.toContain('lieux');
    expect(() => play(after, bank, { type: 'CHOOSE_CATEGORY', category: 'lieux' })).toThrow(
      /indisponible/,
    );
  });

  it('chaque erreur fait avancer l’adversaire d’une étape', () => {
    const bank = bigBank();
    let state = newCoop(bank);
    for (let i = 1; i <= 3; i++) {
      state = turn(state, bank, false);
      expect(state.threat).toBe(i);
      state = next(state, bank);
    }
    expect(state.team.tokens).toEqual([]);
  });

  it('un temps écoulé fait aussi avancer l’adversaire', () => {
    const bank = bigBank();
    const asked = play(newCoop(bank), bank, { type: 'CHOOSE_CATEGORY', category: 'objets' });
    const state = play(asked, bank, { type: 'TIMEOUT' });
    expect(state.threat).toBe(1);
    expect(state.lastResult).toMatchObject({ correct: false, timedOut: true });
  });

  it('« laisser le dé décider » tire une catégorie encore à valider', () => {
    const bank = bigBank();
    let state = turn(newCoop(bank), bank, true, 'lieux');
    state = next(state, bank);
    for (let seed = 0; seed < 20; seed++) {
      const rolled = play({ ...state, rng: seed }, bank, { type: 'ROLL' });
      expect(rolled.current!.category).not.toBe('lieux');
    }
  });

  it('avec 2 bonnes réponses requises, la première ne fait que progresser', () => {
    const bank = bigBank();
    let state = turn(newCoop(bank, { answersPerToken: 2 }), bank, true, 'lieux');
    expect(state.team).toEqual({ tokens: [], progress: { lieux: 1 } });
    state = turn(next(state, bank), bank, true, 'lieux');
    expect(state.team).toEqual({ tokens: ['lieux'], progress: {} });
  });
});

describe('porte-parole', () => {
  it.each([1, 2, 6])('tourne à chaque question avec %i joueur(s)', (n) => {
    const bank = bigBank();
    let state = newCoop(bank, { trackLength: 15 }, n);
    const seen: number[] = [];
    for (let i = 0; i < 7; i++) {
      seen.push(state.currentPlayer);
      state = next(turn(state, bank, i % 2 === 0), bank);
    }
    expect(seen).toEqual(Array.from({ length: 7 }, (_, i) => i % n));
  });

  it('crédite les bonnes réponses au porte-parole du tour', () => {
    const bank = bigBank();
    let state = newCoop(bank);
    state = next(turn(state, bank, true), bank); // joueur 1 : juste
    state = turn(state, bank, false); // joueur 2 : faux
    expect(state.players.map((p) => p.stats)).toEqual([
      { asked: 1, correct: 1 },
      { asked: 1, correct: 0 },
    ]);
    expect(spokesperson(state).name).toBe('Joueur 2');
  });
});

describe('fin de partie', () => {
  it('victoire : toutes les catégories validées avant la fin de la piste', () => {
    const bank = bigBank();
    let state = newCoop(bank);
    for (const c of CATEGORY_IDS) {
      state = turn(state, bank, true, c);
      if (c !== 'enigmes') state = next(state, bank);
    }
    expect(state.outcome).toBe('victory');
    expect(coopNextStep(state, bank)).toBe('victory');
    expect(next(state, bank).phase).toBe('finished');
  });

  it('défaite : l’adversaire atteint la dernière étape', () => {
    const bank = bigBank();
    let state = newCoop(bank, { trackLength: 4 });
    for (let i = 0; i < 3; i++) state = next(turn(state, bank, false), bank);
    expect(errorsLeft(state)).toBe(0);
    expect(threatStage(state)).toBe('last');
    state = turn(state, bank, false);
    expect(state).toMatchObject({ threat: 4, outcome: 'defeat' });
    expect(next(state, bank).phase).toBe('finished');
  });

  it('cas limite : dernière catégorie à valider ET dernière erreur permise', () => {
    // 5 catégories validées, adversaire à une étape du but : la dernière question décide.
    const bank = bigBank();
    let base = newCoop(bank, { trackLength: 4 });
    for (const c of CATEGORY_IDS.slice(0, 5)) base = next(turn(base, bank, true, c), bank);
    for (let i = 0; i < 3; i++) base = next(turn(base, bank, false, 'enigmes'), bank);
    expect(base.team.tokens).toHaveLength(5);
    expect(base.threat).toBe(3);

    expect(turn(base, bank, true, 'enigmes').outcome).toBe('victory');
    expect(turn(base, bank, false, 'enigmes').outcome).toBe('defeat');
  });

  it('la victoire de l’équipe est prioritaire si les deux conditions sont réunies', () => {
    // Situation impossible aujourd'hui (une réponse est juste OU fausse), mais la règle
    // est fixée pour les variantes futures : on force l'état pour la vérifier.
    const bank = bigBank();
    let state = newCoop(bank, { trackLength: 4 });
    for (const c of CATEGORY_IDS.slice(0, 5)) state = next(turn(state, bank, true, c), bank);
    state = { ...state, threat: 4 };
    expect(turn(state, bank, true, 'enigmes').outcome).toBe('victory');
  });

  it('épuisement : la partie s’arrête sans défaite quand plus rien n’est jouable', () => {
    const bank = makeBank([
      ...CATEGORY_IDS.slice(0, 5).map((c) => makeQuestion(c)),
      makeQuestion('enigmes'),
    ]);
    let state = newCoop(bank);
    for (const c of CATEGORY_IDS.slice(0, 5)) state = next(turn(state, bank, true, c), bank);
    state = turn(state, bank, false, 'enigmes');
    expect(coopNextStep(state, bank)).toBe('exhausted');
    expect(next(state, bank)).toMatchObject({ phase: 'finished', outcome: 'exhausted' });
  });
});

describe('équilibrage et stock de questions', () => {
  it('longueur de piste selon le niveau et la configuration', () => {
    expect(trackLengthFor('facile', 2)).toBe(COOP_BALANCE.trackLength.facile);
    expect(trackLengthFor('normal', 2)).toBe(COOP_BALANCE.trackLength.normal);
    expect(trackLengthFor('difficile', 2)).toBe(COOP_BALANCE.trackLength.difficile);
    expect(trackLengthFor('perso', 2, 12)).toBe(12);
    expect(trackLengthFor('perso', 2, 99)).toBe(COOP_BALANCE.customTrack.max);
    expect(trackLengthFor('perso', 2, 1)).toBe(COOP_BALANCE.customTrack.min);
  });

  it('signale les catégories qui n’ont pas assez de questions', () => {
    const bank = createQuestionBank([makePack('test', 5)], ['test']);
    const config = { answersPerToken: 1, trackLength: 8 };
    expect(questionsNeededPerCategory(config)).toBe(8);
    const shortages = checkCoopPool(bank, config);
    expect(shortages).toHaveLength(6);
    expect(shortages[0]).toEqual({ category: 'personnages', available: 5, needed: 8 });
    expect(checkCoopPool(bank, { answersPerToken: 1, trackLength: 4 })).toEqual([]);
  });

  it('le thème MCU a assez de questions pour la piste la plus longue', () => {
    const bank = createQuestionBank(themePacks, ['mcu']);
    const longest = { answersPerToken: 2, trackLength: COOP_BALANCE.customTrack.max };
    expect(checkCoopPool(bank, longest)).toEqual([]);
  });

  it('paliers d’ambiance selon l’avancement', () => {
    const state = newCoop(bigBank(), { trackLength: 9 });
    const at = (threat: number) => threatStage({ ...state, threat });
    expect([0, 3, 6, 8].map(at)).toEqual(['start', 'middle', 'danger', 'last']);
  });
});

describe('statistiques de fin', () => {
  it('taux de réussite, meilleure série, catégories forte et faible, mention spéciale', () => {
    const bank = bigBank();
    let state = newCoop(bank, { trackLength: 15, answersPerToken: 3 });
    const script: [CategoryId, boolean][] = [
      ['lieux', true],
      ['lieux', true],
      ['objets', false],
      ['objets', false],
      ['lieux', true],
      ['objets', true],
    ];
    for (const [c, ok] of script) state = next(turn(state, bank, ok, c), bank);
    const stats = coopStats(state);
    expect(stats).toMatchObject({ answered: 6, correct: 4, bestStreak: 2 });
    expect(stats.successRate).toBeCloseTo(4 / 6);
    expect(stats.strongest).toBe('lieux');
    expect(stats.weakest).toBe('objets');
    // Chacun a donné 2 bonnes réponses : la mention spéciale est partagée.
    expect(stats.topSpokespeople.map((p) => p.name)).toEqual(['Joueur 1', 'Joueur 2']);
  });
});

describe('partie complète et non-régression', () => {
  it.each([
    [1, 1],
    [3, 2],
    [6, 3],
  ])('%i joueur(s), graine %i : fin propre, sans répétition de question', (players, seed) => {
    const bank = createQuestionBank(themePacks, ['mcu']);
    let state = createCoopGame(
      coopConfig({ themeIds: ['mcu'], trackLength: 6 }),
      team(players),
      bank,
      seed,
    );
    let luck = seed * 31;
    for (let step = 0; state.phase !== 'finished'; step++) {
      if (step > 500) throw new Error('La partie ne se termine pas');
      if (state.phase === 'choose') state = gameReducer(state, { type: 'ROLL' }, bank);
      else if (state.phase === 'question') {
        let r: number;
        [r, luck] = nextRandom(luck);
        state = gameReducer(state, answerAction(state as never, bank, r < 0.6), bank);
      } else state = gameReducer(state, { type: 'CONTINUE' }, bank);
      expect(new Set(state.askedIds).size).toBe(state.askedIds.length);
      expect(state.threat).toBeLessThanOrEqual(state.config.trackLength);
    }
    expect(['victory', 'defeat']).toContain(state.outcome);
  });

  it('l’aiguillage gameReducer laisse le mode compétitif inchangé', () => {
    const bank = bigBank();
    const comp = newGame(bank);
    expect(comp.mode).toBe('competitive');
    const rolled = gameReducer(comp, { type: 'ROLL' }, bank);
    expect(rolled.phase).toBe('question');
    expect('threat' in rolled).toBe(false);
  });
});
