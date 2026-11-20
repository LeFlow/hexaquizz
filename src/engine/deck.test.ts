import { describe, expect, it } from 'vitest';
import {
  availableCategories,
  createQuestionBank,
  drawQuestion,
  hasChoices,
  isCorrectAnswer,
} from './deck';
import { makeBank, makePack, makeQuestion } from './testUtils';

describe('createQuestionBank', () => {
  it('ne garde que les thèmes sélectionnés (et mélange plusieurs thèmes)', () => {
    const a = makePack('alpha', 2);
    const b = makePack('beta', 2);
    expect(createQuestionBank([a, b], ['alpha']).questions).toHaveLength(12);
    const both = createQuestionBank([a, b], ['alpha', 'beta']);
    expect(both.questions).toHaveLength(24);
    expect(new Set(both.questions.map((q) => q.theme))).toEqual(new Set(['alpha', 'beta']));
  });
});

describe('drawQuestion', () => {
  const bank = makeBank([
    makeQuestion('lieux', 1),
    makeQuestion('lieux', 2),
    makeQuestion('lieux', 3),
    makeQuestion('objets', 1),
  ]);

  it('tire dans la catégorie demandée', () => {
    const [draw] = drawQuestion(bank, 'lieux', [1, 2, 3], [], 1);
    expect(draw!.question.category).toBe('lieux');
  });

  it('respecte les difficultés choisies', () => {
    for (let seed = 0; seed < 30; seed++) {
      const [draw] = drawQuestion(bank, 'lieux', [2], [], seed);
      expect(draw!.question.difficulty).toBe(2);
      expect(draw!.difficultyFallback).toBe(false);
    }
  });

  it('ne retire jamais une question déjà posée', () => {
    const asked: string[] = [];
    let rng = 5;
    for (let i = 0; i < 3; i++) {
      const [draw, next] = drawQuestion(bank, 'lieux', [1, 2, 3], asked, rng);
      expect(asked).not.toContain(draw!.question.id);
      asked.push(draw!.question.id);
      rng = next;
    }
    expect(drawQuestion(bank, 'lieux', [1, 2, 3], asked, rng)[0]).toBeNull();
  });

  it('se replie sur la difficulté la plus proche quand la difficulté choisie est épuisée', () => {
    const hard = bank.questions.find((q) => q.category === 'lieux' && q.difficulty === 3)!;
    const [draw] = drawQuestion(bank, 'lieux', [3], [hard.id], 1);
    expect(draw!.difficultyFallback).toBe(true);
    expect(draw!.question.difficulty).toBe(2);
  });
});

describe('availableCategories', () => {
  it('liste les catégories qui ont encore des questions', () => {
    const q = makeQuestion('objets');
    const bank = makeBank([makeQuestion('lieux'), q]);
    expect(availableCategories(bank, [])).toEqual(['lieux', 'objets']);
    expect(availableCategories(bank, [q.id])).toEqual(['lieux']);
  });
});

describe('réponses', () => {
  it('compare les choix sans tenir compte de la casse ni des espaces', () => {
    const q = makeQuestion('lieux');
    expect(isCorrectAnswer(q, ' bon ')).toBe(true);
    expect(isCorrectAnswer(q, 'Faux 1')).toBe(false);
  });

  it('gère le vrai/faux', () => {
    const q = makeQuestion('lieux', 1, 'vrai-faux');
    expect(isCorrectAnswer(q, true)).toBe(true);
    expect(isCorrectAnswer(q, false)).toBe(false);
  });

  it('distingue questions à choix et questions à juger', () => {
    expect(hasChoices(makeQuestion('lieux', 1, 'qcm'))).toBe(true);
    expect(hasChoices(makeQuestion('lieux', 1, 'vrai-faux'))).toBe(true);
    expect(hasChoices(makeQuestion('lieux', 1, 'ouverte'))).toBe(false);
  });
});

describe('mélange de thèmes', () => {
  it('tire équitablement entre un gros et un petit thème', () => {
    const big = Array.from({ length: 40 }, () => makeQuestion('lieux', 1, 'qcm', 'gros'));
    const small = Array.from({ length: 4 }, () => makeQuestion('lieux', 1, 'qcm', 'petit'));
    const bank = createQuestionBank(
      [
        { theme: { id: 'gros' } as never, questions: big },
        { theme: { id: 'petit' } as never, questions: small },
      ],
      ['gros', 'petit'],
    );
    let smallCount = 0;
    for (let seed = 0; seed < 400; seed++) {
      const [draw] = drawQuestion(bank, 'lieux', [1], [], seed);
      if (draw!.question.theme === 'petit') smallCount++;
    }
    // Sans équilibrage on aurait ~9 % ; avec, ~50 %.
    expect(smallCount).toBeGreaterThan(150);
    expect(smallCount).toBeLessThan(250);
  });
});

describe('historique entre parties', () => {
  const questions = Array.from({ length: 8 }, () => makeQuestion('lieux', 1));
  const bank = makeBank(questions);
  const ids = questions.map((q) => q.id);

  it('évite les questions vues récemment tant qu’il en reste des inédites', () => {
    const recent = ids.slice(0, 6);
    for (let seed = 0; seed < 50; seed++) {
      const [draw] = drawQuestion(bank, 'lieux', [1], [], seed, recent);
      expect(recent).not.toContain(draw!.question.id);
    }
  });

  it('reprend d’abord les plus anciennement vues quand tout a déjà été vu', () => {
    // Ordre : ids[0] est la plus ancienne ; le quart le plus ancien = 2 questions.
    for (let seed = 0; seed < 50; seed++) {
      const [draw] = drawQuestion(bank, 'lieux', [1], [], seed, ids);
      expect(ids.slice(0, 2)).toContain(draw!.question.id);
    }
  });

  it('la difficulté choisie reste prioritaire sur la nouveauté', () => {
    const easy = makeQuestion('objets', 1);
    const hard = makeQuestion('objets', 3);
    const b = makeBank([easy, hard]);
    const [draw] = drawQuestion(b, 'objets', [1], [], 1, [easy.id]);
    expect(draw!.question.id).toBe(easy.id);
  });
});
