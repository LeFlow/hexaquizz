import { useEffect, useState } from 'preact/hooks';
import { personalImages } from '../../content/personalImages';
import type { ThemePack } from '../../content/types';
import { t } from '../../i18n/fr';
import { CategoryBadge } from '../components/CategoryBadge';
import { useAutoFocus } from '../hooks';

interface Props {
  packs: ThemePack[];
  initial: string[];
  /** La sélection change : l'ambiance s'affiche en aperçu. */
  onPreview: (themeIds: string[]) => void;
  onContinue: (themeIds: string[]) => void;
  onBack: () => void;
}

/** Choix d'un ou plusieurs thèmes (plusieurs = mélange). */
export function ThemeSelectScreen({ packs, initial, onPreview, onContinue, onBack }: Props) {
  const [selected, setSelected] = useState<string[]>(() => {
    const valid = initial.filter((id) => packs.some((p) => p.theme.id === id));
    return valid.length > 0 ? valid : packs[0] ? [packs[0].theme.id] : [];
  });
  const titleRef = useAutoFocus<HTMLHeadingElement>();
  useEffect(() => onPreview(selected), [selected, onPreview]);

  const toggle = (id: string) =>
    setSelected((current) =>
      current.includes(id) ? current.filter((x) => x !== id) : [...current, id],
    );

  return (
    <main class="screen">
      <h1 ref={titleRef} tabIndex={-1}>
        {t.themes.title}
      </h1>
      <p class="muted">{t.themes.hint}</p>
      {packs.length === 0 && <p>{t.themes.none}</p>}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (selected.length > 0) onContinue(selected);
        }}
      >
        <fieldset class="theme-list">
          <legend class="sr-only">{t.themes.title}</legend>
          {packs.map(({ theme, questions }) => {
            const checked = selected.includes(theme.id);
            return (
              <label key={theme.id} class={`theme-card${checked ? ' theme-card--selected' : ''}`}>
                {/* Vraie case, invisible mais utilisable au clavier et par les lecteurs d'écran. */}
                <input
                  class="sr-only"
                  type="checkbox"
                  name="theme"
                  value={theme.id}
                  checked={checked}
                  onChange={() => toggle(theme.id)}
                />
                <span class="theme-card__check" aria-hidden="true">
                  {checked ? '✓' : ''}
                </span>
                <span class="theme-card__body">
                  <span class="theme-card__name">
                    <span aria-hidden="true">{theme.style.emblem ?? '✨'} </span>
                    {theme.name}
                  </span>
                  <span class="muted small">{theme.description}</span>
                  <span class="muted small">{t.themes.questions(questions.length)}</span>
                  <span class="theme-card__cats" aria-hidden="true">
                    {theme.categories.map((c) => (
                      <CategoryBadge
                        key={c.id}
                        skin={c}
                        token={personalImages(theme.id).tokens[c.id]}
                      />
                    ))}
                  </span>
                </span>
              </label>
            );
          })}
        </fieldset>

        <p class="muted" role="status">
          {selected.length === 0
            ? t.themes.pickOne
            : selected.length > 1
              ? t.themes.mixInfo(selected.length)
              : ''}
        </p>

        <div class="actions">
          <button class="btn" type="button" onClick={onBack}>
            {t.common.back}
          </button>
          <button class="btn btn--primary" type="submit" disabled={selected.length === 0}>
            {t.themes.continue}
          </button>
        </div>
      </form>
    </main>
  );
}
