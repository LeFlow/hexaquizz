import { describe, expect, it } from 'vitest';
import { CATEGORY_IDS } from '../content/categories';
import { themePacks } from '../content/loader';
import { createQuestionBank, getQuestion } from './deck';
import {
  activePlayer,
  createGame,
  gameReducer,
  missingCategories,
  needsJudgement,
  nextStep,
  ranking,
} from './game';
import { nextRandom } from './rng';
import {
  answerAction,
  makeBank,
  makePack,
  makeQuestion,
  newGame,
  play,
  PLAYERS,
} from './testUtils';
import {
  DEFAULT_CONFIG,
  GameError,
  type GameConfig,
  type GameState,
  type PlayerSetup,
  type PlayerState,
} from './types';

const fullBank = () => createQuestionBank([makePack('test', 6)], ['test']);

/**
 * Obtient la question suivante (dé, ou libre choix d'une catégorie manquante après un bonus)
 * puis répond juste ou faux.
 */
function rollAndAnswer(state: GameState, bank = fullBank(), correct = true): GameState {
  const asked =
    state.phase === 'choose'
      ? gameReducer(
          state,
          {
            type: 'CHOOSE_CATEGORY',
            category: missingCategories(state, bank, activePlayer(state))[0]!,
          },
          bank,
        )
      : gameReducer(state, { type: 'ROLL' }, bank);
  return gameReducer(asked, answerAction(asked, bank, correct), bank);
}

/** Force la phase « choix de catégorie » (pour cibler une catégorie précise dans un test). */
const choosing = (state: GameState): GameState => ({ ...state, phase: 'choose' });

interface InvalidSetup {
  players?: PlayerSetup[];
  config?: Partial<GameConfig>;
}

describe('createGame', () => {
  it('crée une partie prête à lancer le dé', () => {
    const state = newGame(fullBank());
    expect(state.phase).toBe('roll');
    expect(state.players.map((p) => p.id)).toEqual(['p1', 'p2']);
    expect(state.players[0]!.tokens).toEqual([]);
    expect(state.turn).toBe(1);
  });

  it.each<[string, InvalidSetup, RegExp]>([
    ['un seul joueur', { players: PLAYERS.slice(0, 1) }, /entre 2 et 6/],
    [
      'sept joueurs',
      { players: Array.from({ length: 7 }, (_, i) => ({ ...PLAYERS[0]!, name: `J${i}` })) },
      /entre 2 et 6/,
    ],
    ['un nom vide', { players: [PLAYERS[0]!, { ...PLAYERS[1]!, name: '  ' }] }, /nom/],
    [
      'deux noms identiques',
      { players: [PLAYERS[0]!, { ...PLAYERS[1]!, name: 'alice' }] },
      /même nom/,
    ],
    [
      'deux couleurs identiques',
      { players: [PLAYERS[0]!, { ...PLAYERS[1]!, color: PLAYERS[0]!.color.toUpperCase() }] },
      /même couleur/,
    ],
    ['aucune difficulté', { config: { difficulties: [] } }, /difficulté/],
    ['0 jeton à gagner', { config: { tokensToWin: 0 } }, /jetons/],
    ['7 jetons à gagner', { config: { tokensToWin: 7 } }, /jetons/],
    ['aucun thème', { config: { themeIds: [] } }, /thème/],
  ])('refuse %s', (_, { players = PLAYERS, config = {} }, message) => {
    expect(() => newGame(fullBank(), config, 1, players)).toThrow(message);
  });

  it('refuse une banque vide', () => {
    expect(() => newGame(makeBank([]))).toThrow(GameError);
  });
});

describe('déroulement d’un tour', () => {
  it('le dé tire une question et mélange ses choix', () => {
    const bank = fullBank();
    const state = gameReducer(newGame(bank), { type: 'ROLL' }, bank);
    expect(state.phase).toBe('question');
    expect(state.askedIds).toEqual([state.current!.questionId]);
    expect(state.questionsThisTurn).toBe(1);
    const q = getQuestion(bank, state.current!.questionId);
    expect(q.category).toBe(state.current!.category);
    expect([...state.current!.choices!].sort()).toEqual(['Bon', 'Faux 1', 'Faux 2', 'Faux 3']);
  });

  it('bonne réponse : gagne le jeton et rejoue', () => {
    const bank = fullBank();
    const state = rollAndAnswer(newGame(bank), bank, true);
    const category = state.current!.category;
    expect(state.phase).toBe('result');
    expect(state.lastResult).toMatchObject({ correct: true, tokenWon: category, isBonus: false });
    expect(state.players[0]!.tokens).toEqual([category]);
    expect(state.players[0]!.stats).toEqual({ asked: 1, correct: 1 });

    const next = gameReducer(state, { type: 'CONTINUE' }, bank);
    expect(next.phase).toBe('roll');
    expect(next.currentPlayer).toBe(0);
    expect(next.current).toBeNull();
  });

  it('mauvaise réponse : pas de jeton, la main passe', () => {
    const bank = fullBank();
    const state = rollAndAnswer(newGame(bank), bank, false);
    expect(state.lastResult!.correct).toBe(false);
    expect(state.players[0]!.tokens).toEqual([]);

    const next = gameReducer(state, { type: 'CONTINUE' }, bank);
    expect(next.currentPlayer).toBe(1);
    expect(next.questionsThisTurn).toBe(0);
    expect(next.turn).toBe(2);
    expect(next.phase).toBe('roll');
  });

  it('la main revient au premier joueur après le dernier', () => {
    const bank = fullBank();
    let state = newGame(bank);
    state = play(rollAndAnswer(state, bank, false), bank, { type: 'CONTINUE' });
    state = play(rollAndAnswer(state, bank, false), bank, { type: 'CONTINUE' });
    expect(state.currentPlayer).toBe(0);
  });

  it('limite le nombre de questions d’affilée (3 par défaut)', () => {
    const bank = fullBank();
    let state = newGame(bank);
    for (let i = 0; i < 2; i++) {
      state = play(rollAndAnswer(state, bank, true), bank, { type: 'CONTINUE' });
      expect(state.currentPlayer).toBe(0);
    }
    state = play(rollAndAnswer(state, bank, true), bank, { type: 'CONTINUE' });
    expect(state.currentPlayer).toBe(1);
  });

  it('respecte une limite personnalisée', () => {
    const bank = fullBank();
    const state = play(rollAndAnswer(newGame(bank, { maxQuestionsPerTurn: 1 }), bank), bank, {
      type: 'CONTINUE',
    });
    expect(state.currentPlayer).toBe(1);
  });
});

describe('question bonus', () => {
  // Petite banque à deux catégories ; CHOOSE_CATEGORY permet de cibler une catégorie.
  const bonusBank = () =>
    makeBank([
      makeQuestion('lieux'),
      makeQuestion('lieux'),
      makeQuestion('lieux'),
      makeQuestion('objets'),
      makeQuestion('objets'),
    ]);

  function ownLieux(bank: ReturnType<typeof bonusBank>): GameState {
    // Le joueur 1 gagne le jeton « lieux ».
    const state = choosing(newGame(bank));
    const asked = play(state, bank, { type: 'CHOOSE_CATEGORY', category: 'lieux' });
    return play(asked, bank, answerAction(asked, bank, true), { type: 'CONTINUE' });
  }

  it('une catégorie déjà possédée donne une question bonus sans jeton', () => {
    const bank = bonusBank();
    let state = ownLieux(bank);
    expect(state.players[0]!.tokens).toEqual(['lieux']);
    state = choosing(state);
    state = play(state, bank, { type: 'CHOOSE_CATEGORY', category: 'lieux' });
    expect(state.current!.isBonus).toBe(true);
    state = play(state, bank, answerAction(state, bank, true));
    expect(state.lastResult).toMatchObject({ correct: true, isBonus: true, tokenWon: null });
    expect(state.players[0]!.tokens).toEqual(['lieux']);
  });

  it('bonus réussi : le joueur choisit la catégorie suivante', () => {
    const bank = bonusBank();
    let state = choosing(ownLieux(bank));
    state = play(state, bank, { type: 'CHOOSE_CATEGORY', category: 'lieux' });
    state = play(state, bank, answerAction(state, bank, true), { type: 'CONTINUE' });
    expect(state.phase).toBe('choose');
    state = play(state, bank, { type: 'CHOOSE_CATEGORY', category: 'objets' });
    expect(state.current).toMatchObject({ category: 'objets', isBonus: false });
  });

  it('le dé peut tomber sur une catégorie possédée (question bonus)', () => {
    const bank = makeBank([makeQuestion('lieux'), makeQuestion('lieux')]);
    let state = choosing(newGame(bank));
    state = play(state, bank, { type: 'CHOOSE_CATEGORY', category: 'lieux' });
    state = play(
      state,
      bank,
      answerAction(state, bank, true),
      { type: 'CONTINUE' },
      { type: 'ROLL' },
    );
    expect(state.current).toMatchObject({ category: 'lieux', isBonus: true });
  });

  it('refuse le choix d’une catégorie épuisée', () => {
    const bank = makeBank([makeQuestion('lieux')]);
    const state = choosing(newGame(bank));
    expect(() => play(state, bank, { type: 'CHOOSE_CATEGORY', category: 'objets' })).toThrow(
      /indisponible/,
    );
  });

  it('missingCategories liste ce qu’il reste à gagner', () => {
    const bank = bonusBank();
    const state = ownLieux(bank);
    expect(missingCategories(state, bank, state.players[0]!)).toEqual(['objets']);
  });
});

describe('réglages de victoire', () => {
  it('avec 2 bonnes réponses par jeton, la première ne fait que progresser', () => {
    const bank = makeBank([makeQuestion('lieux'), makeQuestion('lieux'), makeQuestion('objets')]);
    let state = choosing(newGame(bank, { answersPerToken: 2 }));
    state = play(state, bank, { type: 'CHOOSE_CATEGORY', category: 'lieux' });
    state = play(state, bank, answerAction(state, bank, true));
    expect(state.players[0]!.tokens).toEqual([]);
    expect(state.players[0]!.progress).toEqual({ lieux: 1 });
    expect(state.lastResult!.tokenWon).toBeNull();

    state = play(state, bank, { type: 'CONTINUE' });
    state = choosing(state);
    state = play(state, bank, { type: 'CHOOSE_CATEGORY', category: 'lieux' });
    state = play(state, bank, answerAction(state, bank, true));
    expect(state.players[0]!.tokens).toEqual(['lieux']);
    expect(state.players[0]!.progress).toEqual({});
    expect(state.lastResult!.tokenWon).toBe('lieux');
  });

  it('victoire dès que le nombre de jetons requis est atteint', () => {
    const bank = fullBank();
    const state = rollAndAnswer(newGame(bank, { tokensToWin: 1 }), bank, true);
    expect(state.phase).toBe('result');
    expect(state.winnerId).toBe('p1');
    expect(state.endReason).toBe('victory');
    const end = play(state, bank, { type: 'CONTINUE' });
    expect(end.phase).toBe('finished');
    expect(() => play(end, bank, { type: 'ROLL' })).toThrow(GameError);
  });

  it('respecte les difficultés choisies, et signale le repli quand elles sont épuisées', () => {
    const bank = fullBank(); // 2 questions de difficulté 2 par catégorie
    let state = newGame(bank, { difficulties: [2] });
    let fallbacks = 0;
    for (let i = 0; i < 30; i++) {
      state = play(state, bank, { type: 'ROLL' });
      const q = getQuestion(bank, state.current!.questionId);
      if (state.current!.difficultyFallback) fallbacks++;
      else expect(q.difficulty).toBe(2);
      state = play(state, bank, answerAction(state, bank, false), { type: 'CONTINUE' });
    }
    // 12 questions de difficulté 2 au total : les 18 suivantes sont forcément des replis.
    expect(fallbacks).toBe(18);
  });
});

describe('types de réponses', () => {
  it('temps écoulé = mauvaise réponse', () => {
    const bank = fullBank();
    const state = play(newGame(bank), bank, { type: 'ROLL' }, { type: 'TIMEOUT' });
    expect(state.lastResult).toMatchObject({ correct: false, timedOut: true, given: null });
  });

  it('question ouverte : validée par JUDGE, pas par ANSWER', () => {
    const bank = makeBank([makeQuestion('lieux', 1, 'ouverte')]);
    const state = play(newGame(bank), bank, { type: 'ROLL' });
    expect(needsJudgement(state, bank)).toBe(true);
    expect(() => play(state, bank, { type: 'ANSWER', given: 'x' })).toThrow(/JUDGE/);
    const judged = play(state, bank, { type: 'JUDGE', correct: true });
    expect(judged.lastResult).toMatchObject({ correct: true, tokenWon: 'lieux' });
  });

  it('question à choix : JUDGE est refusé', () => {
    const bank = fullBank();
    const state = play(newGame(bank), bank, { type: 'ROLL' });
    expect(needsJudgement(state, bank)).toBe(false);
    expect(() => play(state, bank, { type: 'JUDGE', correct: true })).toThrow(/ANSWER/);
  });

  it('vrai/faux', () => {
    const bank = makeBank([makeQuestion('lieux', 1, 'vrai-faux')]);
    const state = play(newGame(bank), bank, { type: 'ROLL' });
    expect(state.current!.choices).toBeNull();
    expect(play(state, bank, { type: 'ANSWER', given: true }).lastResult!.correct).toBe(true);
    expect(play(state, bank, { type: 'ANSWER', given: false }).lastResult!.correct).toBe(false);
  });
});

describe('robustesse', () => {
  it('refuse les actions hors de leur phase', () => {
    const bank = fullBank();
    const state = newGame(bank);
    expect(() => play(state, bank, { type: 'ANSWER', given: 'Bon' })).toThrow(/phase/);
    expect(() => play(state, bank, { type: 'CONTINUE' })).toThrow(/phase/);
    const asked = play(state, bank, { type: 'ROLL' });
    expect(() => play(asked, bank, { type: 'ROLL' })).toThrow(/phase/);
  });

  it('ne modifie jamais l’état reçu (immuabilité)', () => {
    const bank = fullBank();
    const state = newGame(bank);
    const snapshot = JSON.stringify(state);
    rollAndAnswer(state, bank, true);
    expect(JSON.stringify(state)).toBe(snapshot);
  });

  it('est reproductible avec la même graine', () => {
    const bank = fullBank();
    expect(rollAndAnswer(newGame(bank, {}, 7), bank)).toEqual(
      rollAndAnswer(newGame(bank, {}, 7), bank),
    );
  });

  it('l’état survit à une sérialisation JSON (sauvegarde)', () => {
    const bank = fullBank();
    const state = rollAndAnswer(newGame(bank), bank);
    const restored = JSON.parse(JSON.stringify(state)) as GameState;
    expect(restored).toEqual(state);
    expect(play(restored, bank, { type: 'CONTINUE' })).toEqual(
      play(state, bank, { type: 'CONTINUE' }),
    );
  });

  it('termine la partie quand il n’y a plus de questions', () => {
    const bank = makeBank([makeQuestion('lieux')]);
    const state = play(rollAndAnswer(newGame(bank), bank, false), bank, { type: 'CONTINUE' });
    expect(state.phase).toBe('finished');
    expect(state.endReason).toBe('exhausted');
    expect(state.winnerId).toBeNull();
  });
});

describe('simulation de parties complètes (vrai contenu)', () => {
  /** Joue une partie entière en répondant au hasard ; renvoie l'état final. */
  function simulate(themeIds: string[], seed: number, playerCount: number) {
    const bank = createQuestionBank(themePacks, themeIds);
    const players = Array.from({ length: playerCount }, (_, i) => ({
      name: `Joueur ${i + 1}`,
      color: `#00000${i}`,
      pawn: 'cercle',
    }));
    let state = newGame(bank, { ...DEFAULT_CONFIG, themeIds }, seed, players);
    let luck = seed + 1000;
    let steps = 0;

    while (state.phase !== 'finished') {
      if (++steps > 5000) throw new Error('La partie ne se termine pas');
      switch (state.phase) {
        case 'roll':
          state = gameReducer(state, { type: 'ROLL' }, bank);
          break;
        case 'choose': {
          const options = missingCategories(state, bank, activePlayer(state));
          const category =
            options[0] ?? CATEGORY_IDS.find((c) => c !== state.lastResult!.category)!;
          state = gameReducer(state, { type: 'CHOOSE_CATEGORY', category }, bank);
          break;
        }
        case 'question': {
          let r: number;
          [r, luck] = nextRandom(luck);
          state = gameReducer(state, answerAction(state, bank, r < 0.6), bank);
          break;
        }
        case 'result':
          state = gameReducer(state, { type: 'CONTINUE' }, bank);
          break;
      }
      // Invariants vérifiés à chaque étape.
      expect(new Set(state.askedIds).size).toBe(state.askedIds.length);
      for (const p of state.players) {
        expect(new Set(p.tokens).size).toBe(p.tokens.length);
        expect(p.tokens.length).toBeLessThanOrEqual(6);
      }
      expect(state.questionsThisTurn).toBeLessThanOrEqual(state.config.maxQuestionsPerTurn);
    }
    return state;
  }

  it.each([
    [['mcu'], 1, 2],
    [['mcu'], 2, 4],
    [['mcu'], 3, 6],
    [['mcu', 'culture-generale'], 4, 3],
    [['culture-generale'], 5, 2],
  ])('thèmes %j, graine %i, %i joueurs : la partie se termine proprement', (themeIds, seed, n) => {
    const end = simulate(themeIds, seed, n);
    if (end.endReason === 'victory') {
      const winner = end.players.find((p) => p.id === end.winnerId)!;
      expect(winner.tokens).toHaveLength(6);
    } else {
      expect(end.endReason).toBe('exhausted');
    }
  });
});

describe('nextStep et ranking', () => {
  it('annonce la suite : rejouer, joueur suivant, victoire', () => {
    const bank = fullBank();
    expect(nextStep(rollAndAnswer(newGame(bank), bank, true), bank)).toBe('replay');
    expect(nextStep(rollAndAnswer(newGame(bank), bank, false), bank)).toBe('next-player');
    const won = rollAndAnswer(newGame(bank, { tokensToWin: 1 }), bank, true);
    expect(nextStep(won, bank)).toBe('victory');
  });

  it('annonce le libre choix après un bonus réussi', () => {
    const bank = makeBank([makeQuestion('lieux'), makeQuestion('lieux'), makeQuestion('objets')]);
    let state = choosing(newGame(bank));
    state = play(state, bank, { type: 'CHOOSE_CATEGORY', category: 'lieux' });
    state = play(state, bank, answerAction(state, bank, true), { type: 'CONTINUE' });
    state = play(choosing(state), bank, { type: 'CHOOSE_CATEGORY', category: 'lieux' });
    state = play(state, bank, answerAction(state, bank, true));
    expect(nextStep(state, bank)).toBe('choose');
  });

  it('classe par jetons puis bonnes réponses, avec ex aequo', () => {
    const base = newGame(fullBank(), {}, 1, [
      ...PLAYERS,
      { name: 'Chloé', color: '#0000ff', pawn: 'etoile' },
    ]);
    const [a, b, c] = base.players as [PlayerState, PlayerState, PlayerState];
    const state: GameState = {
      ...base,
      players: [
        { ...a, tokens: ['lieux'], stats: { asked: 3, correct: 1 } },
        { ...b, tokens: ['lieux', 'objets'], stats: { asked: 4, correct: 2 } },
        { ...c, tokens: ['objets'], stats: { asked: 3, correct: 1 } },
      ],
    };
    expect(ranking(state).map((r) => [r.player.name, r.rank])).toEqual([
      ['Bruno', 1],
      ['Alice', 2],
      ['Chloé', 2],
    ]);
  });

  it('place toujours le vainqueur en premier', () => {
    const bank = fullBank();
    const won = rollAndAnswer(newGame(bank, { tokensToWin: 1 }), bank, true);
    expect(ranking(won)[0]!.player.id).toBe('p1');
  });
});

describe('historique transmis à la partie', () => {
  it('conserve les ids connus de la banque et les utilise au tirage', () => {
    const bank = makeBank([makeQuestion('lieux'), makeQuestion('lieux')]);
    const [first, second] = bank.questions;
    const state = createGame({ ...DEFAULT_CONFIG, themeIds: ['test'] }, PLAYERS, bank, 3, [
      'inconnue-0001',
      first!.id,
    ]);
    expect(state.recentIds).toEqual([first!.id]);
    expect(play(state, bank, { type: 'ROLL' }).current!.questionId).toBe(second!.id);
  });
});
