/**
 * Chargement des packs dans le navigateur, découverts automatiquement par Vite.
 * Ajouter un dossier content/<id>/ suffit : aucun code à modifier.
 * Le contenu est validé en amont (script, tests, build) : ici on ne fait que l'assembler.
 */
import type { CategorySkin, CoopSkin, Question, Theme, ThemePack } from './types';

const themeModules = import.meta.glob<Theme>('/content/*/theme.json', {
  eager: true,
  import: 'default',
});
const questionModules = import.meta.glob<Question[]>('/content/*/questions/*.json', {
  eager: true,
  import: 'default',
});
const categoriesModule = import.meta.glob<CategorySkin[]>('/content/categories.json', {
  eager: true,
  import: 'default',
});

/** Habillage neutre des 6 catégories universelles (mode mélange). */
export const universalCategories: CategorySkin[] = Object.values(categoriesModule)[0] ?? [];

/** Nom du dossier du thème dans un chemin « /content/<dir>/... ». */
const dirOf = (path: string) => path.split('/')[2]!;

/** Tous les packs, triés par nom. */
export const themePacks: ThemePack[] = Object.entries(themeModules)
  .map(([path, theme]) => {
    const dir = dirOf(path);
    const questions = Object.entries(questionModules)
      .filter(([qPath]) => dirOf(qPath) === dir)
      .sort(([a], [b]) => a.localeCompare(b))
      .flatMap(([, list]) => list);
    return { theme, questions };
  })
  .sort((a, b) => a.theme.name.localeCompare(b.theme.name, 'fr'));

const coopModule = import.meta.glob<CoopSkin>('/content/coop.json', {
  eager: true,
  import: 'default',
});

/** Adversaire générique du mode coopératif (thèmes sans bloc « coop », ou mélange). */
export const defaultCoop: CoopSkin | undefined = Object.values(coopModule)[0];
