/**
 * Emplacements d'images (fonctions pures, sans Vite) : utilisés par le jeu et par les scripts.
 * Voir personalImages.ts pour la description des noms de fichiers.
 */
import { CATEGORY_IDS, type CategoryId } from './categories';

export interface PersonalImages {
  background?: string;
  victory?: string;
  categories: Partial<Record<CategoryId, string>>;
  /** Image par tag d'œuvre (« film:iron-man » → url). */
  works: Record<string, string>;
}

export const emptyImages = (): PersonalImages => ({ categories: {}, works: {} });

/** Analyse un chemin « /content/<theme>/<images|perso>/<nom>.<ext> ». */
export function parseImagePath(path: string): { theme: string; slot: string } | null {
  const match = /^\/content\/([^/]+)\/(?:perso|images)\/([^/]+)\.[a-z]+$/i.exec(path);
  return match ? { theme: match[1]!, slot: match[2]!.toLowerCase() } : null;
}

/** Nom de fichier attendu (sans extension) pour un tag d'œuvre : « film:x » → « film-x ». */
export const workSlot = (tag: string) => tag.replace(':', '-');

/** Range les fichiers par thème. Les entrées suivantes écrasent les précédentes. */
export function collectImages(entries: [string, string][]): Record<string, PersonalImages> {
  const result: Record<string, PersonalImages> = {};
  for (const [path, url] of entries) {
    const parsed = parseImagePath(path);
    if (!parsed) continue;
    const images = (result[parsed.theme] ??= emptyImages());
    const { slot } = parsed;
    if (slot === 'fond') images.background = url;
    else if (slot === 'victoire') images.victory = url;
    else if (slot.startsWith('categorie-')) {
      const id = slot.slice('categorie-'.length);
      if ((CATEGORY_IDS as readonly string[]).includes(id)) {
        images.categories[id as CategoryId] = url;
      }
    } else if (/^(film|serie)-[a-z0-9-]+$/.test(slot)) {
      images.works[slot.replace('-', ':')] = url;
    }
  }
  return result;
}

/** Image de l'œuvre d'une question (premier tag qui a une image), s'il y en a une. */
export function workImage(images: PersonalImages, tags: readonly string[]): string | undefined {
  for (const tag of tags) if (images.works[tag]) return images.works[tag];
  return undefined;
}
