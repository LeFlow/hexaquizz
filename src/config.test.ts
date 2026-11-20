import { describe, expect, it } from 'vitest';
import { GAME, STORAGE_PREFIX } from './config';

// Règle du projet : aucun nom de marque dans le nom du jeu.
const FORBIDDEN = ['marvel', 'avengers', 'infinity', 'infini', 'mcu', 'disney'];

describe('config', () => {
  it('définit un nom de jeu non vide', () => {
    expect(GAME.name.trim().length).toBeGreaterThan(0);
  });

  it("n'utilise aucun nom de marque dans le nom ou l'accroche", () => {
    const text = `${GAME.name} ${GAME.tagline}`.toLowerCase();
    for (const word of FORBIDDEN) expect(text).not.toContain(word);
  });

  it('dérive le préfixe de stockage du nom', () => {
    expect(STORAGE_PREFIX.startsWith(GAME.name.toLowerCase())).toBe(true);
  });
});
