/**
 * Équilibrage du mode coopératif : TOUS les réglages chiffrés sont ici, pour pouvoir
 * les ajuster après des parties tests sans chercher dans le code.
 */
import type { CoopLevel } from './types';

export const COOP_BALANCE = {
  /**
   * Longueur de la piste selon le niveau de l'adversaire (erreurs permises = longueur − 1).
   * Chances de victoire (1 bonne réponse par gemme) selon le taux de bonnes réponses :
   *   piste 8 : 71 % à 50 %, 90 % à 60 % ; piste 6 : 50 % / 75 % ; piste 5 : 38 % / 63 %.
   */
  trackLength: { facile: 8, normal: 6, difficile: 5 } as Record<
    Exclude<CoopLevel, 'perso'>,
    number
  >,
  /** Bornes du niveau « Personnalisé ». */
  customTrack: { min: 4, max: 15 },
  /**
   * Étapes ajoutées (ou retirées si négatif) par joueur au-delà du premier.
   * 0 au départ : une équipe nombreuse répond déjà mieux. À ajuster après des parties tests.
   */
  perExtraPlayer: 0,
  defaultLevel: 'normal' as CoopLevel,
  /** Taille de l'équipe. */
  players: { min: 1, max: 6 },
  /**
   * Seuils des messages d'ambiance, en part de la piste parcourue :
   * « début » en dessous de middle, « milieu » jusqu'à danger, puis « danger ».
   * Le message « dernière étape » s'affiche quand il ne reste qu'une erreur possible.
   */
  stageThresholds: { middle: 1 / 3, danger: 2 / 3 },
  /** Choix de chrono proposés (secondes). */
  timerChoices: [20, 30, 45, 60],
} as const;

/** Longueur de piste pour un niveau et une taille d'équipe donnés. */
export function trackLengthFor(level: CoopLevel, playerCount: number, custom?: number): number {
  const { min, max } = COOP_BALANCE.customTrack;
  const base =
    level === 'perso'
      ? (custom ?? COOP_BALANCE.trackLength.normal)
      : COOP_BALANCE.trackLength[level];
  const adjusted = base + COOP_BALANCE.perExtraPlayer * Math.max(0, playerCount - 1);
  return Math.min(max, Math.max(min, Math.round(adjusted)));
}
