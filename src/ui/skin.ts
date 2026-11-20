/**
 * Habillage visuel selon les thèmes de la partie.
 * Un seul thème : ses noms, couleurs, icônes et vocabulaire.
 * Plusieurs thèmes (mélange) : habillage neutre des catégories universelles.
 */
import type { CategoryId } from '../content/categories';
import { defaultCoop, universalCategories } from '../content/loader';
import { personalImages, type PersonalImages } from '../content/personalImages';
import type { CategorySkin, CoopSkin, Theme } from '../content/types';

export interface Vocabulary {
  token: string;
  tokens: string;
  winTitle: string;
  feminine?: boolean;
}

export const DEFAULT_VOCABULARY: Vocabulary = {
  token: 'jeton',
  tokens: 'jetons',
  winTitle: 'Tu as réuni tous les jetons !',
};

export type TokenShape = Theme['style']['token'];
export type Backdrop = NonNullable<Theme['style']['backdrop']>;

export interface Skin {
  /** Nom affiché dans le bandeau (« Thème A + Thème B » en mélange). */
  label: string;
  emblem: string;
  backdrop: Backdrop;
  categories: Record<CategoryId, CategorySkin>;
  vocabulary: Vocabulary;
  tokenShape: TokenShape;
  /** Images personnelles de l'utilisateur (thème unique seulement). */
  images: PersonalImages;
  /** Plusieurs thèmes mélangés : chaque question affiche le badge de son thème. */
  mixed: boolean;
  /** Adversaire du mode coopératif (celui du thème, sinon l'adversaire générique). */
  coop: CoopSkin;
  /** Badge court de chaque thème (emblème + nom court), par id. */
  themeTags: Record<string, { emblem: string; name: string }>;
}

/** Adversaire générique (content/coop.json), avec une valeur de secours si absent. */
const GENERIC_COOP: CoopSkin = defaultCoop ?? {
  antagonist: { name: 'Le Chaos', description: 'Une force aveugle.', icon: '🌀' },
  goalLabel: 'le cœur du monde',
  goalIcon: '💠',
  trackLabel: 'La marée du Chaos',
  stageMessages: { start: '…', middle: '…', danger: '…', last: '…' },
  victoryMessage: 'Victoire !',
  defeatMessage: 'Défaite…',
};

const byId = (list: CategorySkin[]) =>
  Object.fromEntries(list.map((c) => [c.id, c])) as Record<CategoryId, CategorySkin>;

const emblemOf = (theme: Theme) => theme.style.emblem ?? '✨';
const shortNameOf = (theme: Theme) => theme.shortName ?? theme.name;

export function getSkin(themes: Theme[]): Skin {
  const themeTags = Object.fromEntries(
    themes.map((th) => [th.id, { emblem: emblemOf(th), name: shortNameOf(th) }]),
  );
  const [only] = themes;
  if (themes.length === 1 && only) {
    return {
      label: only.name,
      emblem: emblemOf(only),
      backdrop: only.style.backdrop ?? 'uni',
      categories: byId(only.categories),
      vocabulary: only.vocabulary,
      tokenShape: only.style.token,
      images: personalImages(only.id),
      mixed: false,
      coop: only.coop ?? GENERIC_COOP,
      themeTags,
    };
  }
  return {
    label: themes.map(shortNameOf).join(' + '),
    emblem: themes.map(emblemOf).join(''),
    backdrop: 'aurore',
    categories: byId(universalCategories),
    vocabulary: DEFAULT_VOCABULARY,
    tokenShape: 'cercle',
    images: personalImages(undefined),
    mixed: true,
    coop: GENERIC_COOP,
    themeTags,
  };
}

const STYLE_VARS = ['background', 'surface', 'text', 'accent'] as const;
const CSS_NAMES: Record<(typeof STYLE_VARS)[number], string> = {
  background: '--bg',
  surface: '--surface',
  text: '--text',
  accent: '--accent',
};

/** Applique la palette d'un thème (ou la palette par défaut) via les variables CSS. */
export function applyThemeStyle(themes: Theme[]) {
  const root = document.documentElement.style;
  const theme = themes.length === 1 ? themes[0] : undefined;
  for (const key of STYLE_VARS) {
    if (theme) root.setProperty(CSS_NAMES[key], theme.style[key]);
    else root.removeProperty(CSS_NAMES[key]);
  }
}
