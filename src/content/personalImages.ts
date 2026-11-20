/**
 * Images des thèmes, deux sources :
 *  - content/<theme>/images/ : illustrations ORIGINALES fournies avec le jeu (versionnées) ;
 *  - content/<theme>/perso/  : images personnelles de l'utilisateur, pour son usage privé
 *    (dossier ignoré par git, jamais publié depuis le dépôt). Elles ont la priorité.
 * Sans fichier, le jeu garde ses visuels dessinés en CSS.
 *
 * Noms reconnus (extensions : svg, jpg, jpeg, png, webp, gif, avif) :
 *   fond.*                       image de fond de la partie
 *   victoire.*                   image de l'écran de victoire
 *   categorie-<id>.*             image d'une catégorie (ex. categorie-lieux.jpg)
 *   jeton-<id>.*                 jeton de la catégorie (gemme…), à la place de la forme dessinée
 *   film-<slug>.* / serie-<slug>.*  image d'une œuvre, d'après les tags des questions
 *                                (tag « film:iron-man » → film-iron-man.jpg)
 */
import { collectImages, emptyImages, type PersonalImages } from './imageSlots';

export { workImage, workSlot, type PersonalImages } from './imageSlots';

const bundled = import.meta.glob<string>('/content/*/images/*.{svg,jpg,jpeg,png,webp,gif,avif}', {
  eager: true,
  query: '?url',
  import: 'default',
});
const personal = import.meta.glob<string>('/content/*/perso/*.{svg,jpg,jpeg,png,webp,gif,avif}', {
  eager: true,
  query: '?url',
  import: 'default',
});

// Les images perso passent après : elles remplacent celles fournies avec le jeu.
const byTheme = collectImages([...Object.entries(bundled), ...Object.entries(personal)]);

/** Images d'un thème (vide si aucune). */
export function personalImages(themeId: string | undefined): PersonalImages {
  return (themeId && byTheme[themeId]) || emptyImages();
}
