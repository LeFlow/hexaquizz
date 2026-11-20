import type { CategoryId } from '../../content/categories';
import type { Skin } from '../skin';
import { Shape } from './Shape';

interface Props {
  skin: Skin;
  category: CategoryId;
  size: number;
  /** Jeton possédé (plein, lumineux) ou manquant (estompé). */
  owned?: boolean;
  class?: string;
}

/**
 * Jeton d'une catégorie : image du thème (ex. une pierre) si elle existe,
 * sinon la forme géométrique dessinée, à la couleur de la catégorie. Toujours décoratif :
 * le nom de la catégorie est donné à côté ou en texte accessible.
 */
export function TokenIcon({ skin, category, size, owned = true, class: className }: Props) {
  const image = skin.images.tokens[category];
  const color = skin.categories[category].color;
  if (!image) {
    return (
      <Shape shape={skin.tokenShape} color={color} filled={owned} size={size} class={className} />
    );
  }
  return (
    <img
      class={`token-img${owned ? '' : ' token-img--missing'}${className ? ` ${className}` : ''}`}
      src={image}
      alt=""
      width={size}
      height={size}
      style={{ '--c': color }}
      draggable={false}
    />
  );
}
