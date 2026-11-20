/**
 * Images personnelles, fournies par l'utilisateur pour son usage privé.
 * Elles vivent dans content/<theme>/perso/ : dossier ignoré par git, donc jamais versionné
 * ni publié depuis le dépôt. Sans fichier, le jeu garde ses visuels originaux.
 *
 * Noms reconnus (extensions : jpg, jpeg, png, webp, gif, avif) :
 *   fond.*                 image de fond de la partie
 *   victoire.*             image de l'écran de victoire
 *   categorie-<id>.*       image d'une catégorie (ex. categorie-lieux.jpg)
 */
import { CATEGORY_IDS, type CategoryId } from './categories';

const files = import.meta.glob<string>('/content/*/perso/*.{jpg,jpeg,png,webp,gif,avif}', {
  eager: true,
  query: '?url',
  import: 'default',
});

export interface PersonalImages {
  background?: string;
  victory?: string;
  categories: Partial<Record<CategoryId, string>>;
}

/** Analyse un chemin « /content/<theme>/perso/<nom>.<ext> ». */
export function parseImagePath(path: string): { theme: string; slot: string } | null {
  const match = /^\/content\/([^/]+)\/perso\/([^/]+)\.[a-z]+$/i.exec(path);
  return match ? { theme: match[1]!, slot: match[2]!.toLowerCase() } : null;
}

export function collectImages(entries: [string, string][]): Record<string, PersonalImages> {
  const result: Record<string, PersonalImages> = {};
  for (const [path, url] of entries) {
    const parsed = parseImagePath(path);
    if (!parsed) continue;
    const images = (result[parsed.theme] ??= { categories: {} });
    if (parsed.slot === 'fond') images.background = url;
    else if (parsed.slot === 'victoire') images.victory = url;
    else {
      const id = parsed.slot.replace(/^categorie-/, '');
      if (
        parsed.slot.startsWith('categorie-') &&
        (CATEGORY_IDS as readonly string[]).includes(id)
      ) {
        images.categories[id as CategoryId] = url;
      }
    }
  }
  return result;
}

const byTheme = collectImages(Object.entries(files));

/** Images perso d'un thème (vide si aucune). */
export function personalImages(themeId: string | undefined): PersonalImages {
  return (themeId && byTheme[themeId]) || { categories: {} };
}
