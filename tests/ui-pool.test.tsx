// @vitest-environment happy-dom
/**
 * Mode coopératif : message de stock insuffisant. Indépendant du volume réel de contenu :
 * le chargeur est simulé pour ne garder que 5 questions par catégorie et par thème.
 */
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { t } from '../src/i18n/fr';
import { App } from '../src/ui/App';

vi.mock('../src/content/loader', async (importOriginal) => {
  const real = await importOriginal<typeof import('../src/content/loader')>();
  return {
    ...real,
    themePacks: real.themePacks.map((pack) => {
      const kept: Record<string, number> = {};
      return {
        ...pack,
        questions: pack.questions.filter((q) => {
          kept[q.category] = (kept[q.category] ?? 0) + 1;
          return kept[q.category]! <= 5;
        }),
      };
    }),
  };
});

let root: HTMLElement;

beforeEach(() => {
  localStorage.clear();
  root = document.createElement('div');
  document.body.appendChild(root);
  act(() => render(<App />, root));
});

afterEach(() => {
  act(() => render(null, root));
  root.remove();
});

const click = (el: Element | null | undefined) => {
  if (!el) throw new Error('Élément introuvable');
  act(() => (el as HTMLElement).click());
};
const button = (text: string) =>
  [...root.querySelectorAll('button')].find((b) => b.textContent?.includes(text));

it('bloque la partie coopérative et nomme les catégories quand le stock de questions manque', () => {
  click(button(t.home.coopGame));
  for (const box of root.querySelectorAll<HTMLInputElement>('input[type=checkbox]')) {
    if (box.checked !== (box.value === 'culture-generale')) click(box);
  }
  click(button(t.themes.continue));
  // Niveau facile : 8 étapes, il faut jusqu'à 8 questions par catégorie (5 disponibles).
  const level = root.querySelector<HTMLSelectElement>('.options-grid select')!;
  act(() => {
    level.value = 'facile';
    level.dispatchEvent(new Event('change', { bubbles: true }));
  });
  expect(root.textContent).toContain('Pas assez de questions');
  expect(root.textContent).toContain('Géographie');
  expect(button(t.setup.start)!.disabled).toBe(true);

  // Une piste plus courte (5 étapes) suffit : le lancement redevient possible.
  act(() => {
    level.value = 'difficile';
    level.dispatchEvent(new Event('change', { bubbles: true }));
  });
  expect(root.textContent).not.toContain('Pas assez de questions');
  expect(button(t.setup.start)!.disabled).toBe(false);
});
