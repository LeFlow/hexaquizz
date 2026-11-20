/**
 * Vérifie le VRAI contenu du dépôt : `npm test` échoue si un pack est invalide.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CATEGORY_IDS } from '../src/content/categories';
import { defaultCoop, themePacks, universalCategories } from '../src/content/loader';
import { validateContent } from '../src/content/validate';
import { readContent } from '../scripts/readContent';

const result = validateContent(readContent(resolve(import.meta.dirname, '..', 'content')));

describe('contenu du dépôt', () => {
  it('ne contient aucune erreur de validation', () => {
    expect(result.errors).toEqual([]);
  });

  it('contient le pack MCU avec au moins 60 questions', () => {
    const mcu = result.packs.find((p) => p.theme.id === 'mcu');
    expect(mcu).toBeDefined();
    expect(mcu!.questions.length).toBeGreaterThanOrEqual(60);
  });

  it('le pack MCU couvre chaque catégorie avec les 3 niveaux de difficulté', () => {
    const mcu = result.packs.find((p) => p.theme.id === 'mcu')!;
    for (const category of CATEGORY_IDS) {
      for (const difficulty of [1, 2, 3]) {
        const count = mcu.questions.filter(
          (q) => q.category === category && q.difficulty === difficulty,
        ).length;
        expect(count, `${category} / difficulté ${difficulty}`).toBeGreaterThan(0);
      }
    }
  });

  it('le pack MCU utilise les 6 types de questions', () => {
    const mcu = result.packs.find((p) => p.theme.id === 'mcu')!;
    const types = new Set(mcu.questions.map((q) => q.type));
    expect([...types].sort()).toEqual(['emoji', 'ouverte', 'qcm', 'rebus', 'resume', 'vrai-faux']);
  });
});

describe('chargeur navigateur (import.meta.glob)', () => {
  it('découvre les mêmes packs que le script de validation', () => {
    const ids = themePacks.map((p) => p.theme.id).sort();
    expect(ids).toEqual(result.packs.map((p) => p.theme.id).sort());
  });

  it('assemble toutes les questions de chaque pack', () => {
    for (const pack of themePacks) {
      const expected = result.packs.find((p) => p.theme.id === pack.theme.id)!;
      expect(pack.questions.length).toBe(expected.questions.length);
    }
  });

  it('charge les 6 catégories universelles', () => {
    expect(universalCategories.map((c) => c.id)).toEqual([...CATEGORY_IDS]);
  });
});

describe('mode coopératif (vrai contenu)', () => {
  it('le MCU a un adversaire et l’adversaire générique est chargé', () => {
    const mcu = result.packs.find((p) => p.theme.id === 'mcu')!;
    expect(mcu.theme.coop?.antagonist.name).toBe('Thanos');
    expect(result.defaultCoop).not.toBeNull();
    expect(defaultCoop?.antagonist.name).toBe(result.defaultCoop?.antagonist.name);
  });

  it('le moteur ne contient aucun vocabulaire du MCU', () => {
    const files = readdirSync(resolve(import.meta.dirname, '..', 'src', 'engine')).filter(
      (f) => f.endsWith('.ts') && !f.endsWith('.test.ts'),
    );
    for (const f of files) {
      const code = readFileSync(resolve(import.meta.dirname, '..', 'src', 'engine', f), 'utf8');
      expect(code, f).not.toMatch(/thanos|gant|infinit/i);
    }
  });
});
