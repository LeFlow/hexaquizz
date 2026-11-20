import { CATEGORY_IDS } from '../../content/categories';
import { t } from '../../i18n/fr';
import type { Skin } from '../skin';
import { TokenIcon } from './TokenIcon';

/**
 * Légende des jetons : à quel type de questions correspond chaque pierre / catégorie.
 * Visible sur l'écran de réglages et en cours de partie (bouton « Les gemmes »).
 */
export function CategoryLegend({ skin, id }: { skin: Skin; id?: string }) {
  return (
    <section class="legend" id={id} aria-label={t.legend.title(skin.vocabulary.tokens)}>
      <h2 class="legend__title">{t.legend.title(skin.vocabulary.tokens)}</h2>
      <p class="muted small">{t.legend.intro(skin.vocabulary.tokens)}</p>
      <ul class="legend__list">
        {CATEGORY_IDS.map((c) => {
          const cat = skin.categories[c];
          return (
            <li key={c} class="legend__item" style={{ '--c': cat.color }}>
              <span class="legend__token" aria-hidden="true">
                <TokenIcon skin={skin} category={c} size={40} />
                {!skin.images.tokens[c] && <span class="legend__icon">{cat.icon}</span>}
              </span>
              <span>
                <strong class="legend__name">{cat.name}</strong>
                <span class="legend__desc">{cat.description ?? ''}</span>
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Texte d'infobulle d'une catégorie : « Âme — Personnages et relations ». */
export const categoryTooltip = (name: string, description?: string) =>
  description ? `${name} — ${description}` : name;
