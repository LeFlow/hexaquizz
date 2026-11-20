import { describe, expect, it } from 'vitest';
import { ce, le, t, un } from '../src/i18n/fr';
import { defaultPlayers } from '../src/ui/screens/SetupScreen';

describe('accords du français', () => {
  const gemme = { token: 'gemme', feminine: true };
  const jeton = { token: 'jeton' };
  const etoile = { token: 'étoile', feminine: true };

  it('accorde les articles selon le genre du jeton', () => {
    expect([le(gemme), un(gemme), ce(gemme)]).toEqual(['la gemme', 'une gemme', 'cette gemme']);
    expect([le(jeton), un(jeton), ce(jeton)]).toEqual(['le jeton', 'un jeton', 'ce jeton']);
    expect([le(etoile), ce(etoile)]).toEqual(['l’étoile', 'cette étoile']);
  });

  it('écrit « la gemme » quand un joueur la gagne', () => {
    expect(t.result.tokenWon('Alice', gemme, 'Espace')).toBe('Alice gagne la gemme « Espace » !');
  });

  it('élide « de » devant une voyelle', () => {
    expect(t.game.turnOf('Alice')).toBe('Au tour d’Alice');
    expect(t.game.turnOf('Bruno')).toBe('Au tour de Bruno');
  });
});

describe('joueurs par défaut', () => {
  it('ont chacun une couleur et un pion différents', () => {
    const players = defaultPlayers(6);
    expect(new Set(players.map((p) => p.color)).size).toBe(6);
    expect(new Set(players.map((p) => p.pawn)).size).toBe(6);
  });
});
