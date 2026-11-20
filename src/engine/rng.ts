/**
 * Générateur pseudo-aléatoire à graine (mulberry32), PUR : on passe l'état, on récupère
 * la valeur et le nouvel état. L'état (un entier 32 bits) est stocké dans la partie, ce qui
 * rend les parties reproductibles en test et sauvegardables.
 */

export type RngState = number;

/** Renvoie un nombre dans [0, 1) et le nouvel état. */
export function nextRandom(state: RngState): [number, RngState] {
  const next = (state + 0x6d2b79f5) >>> 0;
  let t = next;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return [value, next];
}

/** Entier dans [0, max). */
export function randomInt(state: RngState, max: number): [number, RngState] {
  const [value, next] = nextRandom(state);
  return [Math.floor(value * max), next];
}

/** Élément au hasard d'une liste non vide. */
export function pick<T>(state: RngState, items: readonly T[]): [T, RngState] {
  if (items.length === 0) throw new Error('pick : liste vide');
  const [index, next] = randomInt(state, items.length);
  return [items[index]!, next];
}

/** Copie mélangée (Fisher-Yates). */
export function shuffle<T>(state: RngState, items: readonly T[]): [T[], RngState] {
  const result = [...items];
  let s = state;
  for (let i = result.length - 1; i > 0; i--) {
    let j: number;
    [j, s] = randomInt(s, i + 1);
    [result[i], result[j]] = [result[j]!, result[i]!];
  }
  return [result, s];
}

/** Graine initiale à partir de l'horloge (à n'utiliser qu'en dehors du moteur). */
export function seedFromClock(): RngState {
  return (Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0;
}
