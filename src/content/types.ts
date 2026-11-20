import type { CategorySkin, CoopSkin, Question, Theme } from './schema';

export type { CategorySkin, CoopSkin, Question, Theme };

/** Un pack de thème chargé : métadonnées + toutes ses questions. */
export interface ThemePack {
  theme: Theme;
  questions: Question[];
}

/** Contenu brut lu depuis les fichiers, avant validation. */
export interface RawContent {
  /** Contenu de content/categories.json */
  categories: unknown;
  /** Contenu de content/coop.json (adversaire générique du mode coopératif). */
  coop: unknown;
  packs: RawPack[];
}

export interface RawPack {
  /** Nom du dossier (doit être égal à theme.id). */
  dir: string;
  theme: unknown;
  questionFiles: { file: string; data: unknown }[];
}
