import type { CategorySkin } from '../../content/types';
import { categoryTooltip } from './CategoryLegend';

interface Props {
  skin: CategorySkin;
  large?: boolean;
  /** Image du jeton de la catégorie, affichée à la place de l'emoji. */
  token?: string;
}

/** Catégorie : icône + nom + liseré coloré (jamais la couleur seule). */
export function CategoryBadge({ skin, large = false, token }: Props) {
  return (
    <span
      class={`category-badge${large ? ' category-badge--large' : ''}`}
      style={{ '--c': skin.color }}
      title={categoryTooltip(skin.name, skin.description)}
    >
      {token ? (
        <img class="category-badge__token" src={token} alt="" />
      ) : (
        <span class="category-badge__icon" aria-hidden="true">
          {skin.icon}
        </span>
      )}
      <span class="category-badge__name">{skin.name}</span>
    </span>
  );
}
