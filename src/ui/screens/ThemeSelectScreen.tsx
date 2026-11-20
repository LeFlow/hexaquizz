import { useEffect, useState } from 'preact/hooks';
import type { ThemePack } from '../../content/types';
import { t } from '../../i18n/fr';
import { CategoryBadge } from '../components/CategoryBadge';
import { useAutoFocus } from '../hooks';

interface Props {
  packs: ThemePack[];
  initial: string | null;
  /** Le thème sélectionné change : l'ambiance s'affiche en aperçu. */
  onPreview: (themeId: string | null) => void;
  onContinue: (themeId: string) => void;
  onBack: () => void;
}

/** Choix du thème (un seul pour l'instant ; le mélange arrive au jalon 6). */
export function ThemeSelectScreen({ packs, initial, onPreview, onContinue, onBack }: Props) {
  const [selected, setSelected] = useState(initial ?? packs[0]?.theme.id ?? null);
  const titleRef = useAutoFocus<HTMLHeadingElement>();
  useEffect(() => onPreview(selected), [selected, onPreview]);

  return (
    <main class="screen">
      <h1 ref={titleRef} tabIndex={-1}>
        {t.themes.title}
      </h1>
      {packs.length === 0 && <p>{t.themes.none}</p>}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (selected) onContinue(selected);
        }}
      >
        <fieldset class="theme-list">
          <legend class="sr-only">{t.themes.title}</legend>
          {packs.map(({ theme, questions }) => (
            <label
              key={theme.id}
              class={`theme-card${selected === theme.id ? ' theme-card--selected' : ''}`}
            >
              <input
                type="radio"
                name="theme"
                value={theme.id}
                checked={selected === theme.id}
                onChange={() => setSelected(theme.id)}
              />
              <span class="theme-card__body">
                <span class="theme-card__name">
                  <span aria-hidden="true">{theme.style.emblem ?? '✨'} </span>
                  {theme.name}
                </span>
                <span class="muted small">{theme.description}</span>
                <span class="muted small">{t.themes.questions(questions.length)}</span>
                <span class="theme-card__cats" aria-hidden="true">
                  {theme.categories.map((c) => (
                    <CategoryBadge key={c.id} skin={c} />
                  ))}
                </span>
              </span>
            </label>
          ))}
        </fieldset>
        <div class="actions">
          <button class="btn" type="button" onClick={onBack}>
            {t.common.back}
          </button>
          <button class="btn btn--primary" type="submit" disabled={!selected}>
            {t.themes.continue}
          </button>
        </div>
      </form>
    </main>
  );
}
