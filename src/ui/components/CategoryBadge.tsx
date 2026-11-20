import type { CategorySkin } from '../../content/types';

interface Props {
  skin: CategorySkin;
  large?: boolean;
}

/** Catégorie : icône + nom + liseré coloré (jamais la couleur seule). */
export function CategoryBadge({ skin, large = false }: Props) {
  return (
    <span
      class={`category-badge${large ? ' category-badge--large' : ''}`}
      style={{ '--c': skin.color }}
    >
      <span class="category-badge__icon" aria-hidden="true">
        {skin.icon}
      </span>
      <span class="category-badge__name">{skin.name}</span>
    </span>
  );
}
