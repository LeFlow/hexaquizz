// @vitest-environment happy-dom
/**
 * Test d'interface de bout en bout : on clique sur les vrais boutons, comme un joueur.
 * Vérifie qu'une partie complète se joue de l'accueil jusqu'à l'écran de fin.
 */
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { themePacks } from '../src/content/loader';
import { boolLabel, t } from '../src/i18n/fr';
import { App } from '../src/ui/App';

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

const buttons = () => [...root.querySelectorAll('button')];
const findButton = (text: string) => buttons().find((b) => b.textContent?.includes(text));
const heading = () => root.querySelector('h1, h2')?.textContent ?? '';

function click(el: Element | undefined | null) {
  if (!el) throw new Error(`Élément introuvable. Écran : « ${heading()} »`);
  act(() => (el as HTMLElement).click());
}

function clickText(text: string) {
  click(findButton(text));
}

/** Accueil → choix des thèmes (MCU par défaut) → réglages. */
function goToSetup(themeIds: string[] = ['mcu']) {
  clickText(t.home.newGame);
  for (const box of root.querySelectorAll<HTMLInputElement>('input[type=checkbox]')) {
    if (box.checked !== themeIds.includes(box.value)) click(box);
  }
  clickText(t.themes.continue);
  expect(heading()).toBe(t.setup.title);
}

/** Démonte puis remonte l'application (comme un rechargement de page). */
function reload() {
  act(() => render(null, root));
  act(() => render(<App />, root));
}

function setInput(input: HTMLInputElement, value: string) {
  act(() => {
    input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
}

describe('interface', () => {
  it('affiche l’accueil et les règles', () => {
    expect(root.querySelector('h1')!.textContent).toBe(t.home.title);
    clickText(t.home.rules);
    expect(heading()).toBe(t.rules.title);
    clickText(t.common.back);
    expect(root.querySelector('h1')!.textContent).toBe(t.home.title);
  });

  it('applique l’ambiance du thème choisi', () => {
    goToSetup();
    expect(document.documentElement.style.getPropertyValue('--accent')).toBe('#F5C518');
  });

  it('refuse deux joueurs du même nom, avec un message clair', () => {
    goToSetup();
    const [first, second] = root.querySelectorAll<HTMLInputElement>('input[type=text]');
    setInput(first!, 'Sam');
    setInput(second!, 'sam');
    act(() => root.querySelector('form')!.requestSubmit());
    expect(root.querySelector('[role=alert]')?.textContent).toContain('même nom');
  });

  it('permet d’ajouter et de retirer des joueurs', () => {
    goToSetup();
    clickText(t.setup.addPlayer);
    expect(root.querySelectorAll('input[type=text]')).toHaveLength(3);
    click(root.querySelector(`button[aria-label="${t.setup.removePlayer('Joueur 3')}"]`));
    expect(root.querySelectorAll('input[type=text]')).toHaveLength(2);
  });

  it('permet de quitter une partie après confirmation', () => {
    goToSetup();
    clickText(t.setup.start);
    clickText(t.game.quit);
    clickText(t.game.quitYes);
    expect(root.querySelector('h1')!.textContent).toBe(t.home.title);
  });

  it('joue une partie complète, de l’accueil à l’écran de fin', () => {
    const errors = vi.spyOn(console, 'error');
    vi.useFakeTimers();
    goToSetup();
    clickText(t.setup.start);

    const seen = playToEnd();

    expect(root.querySelector('.ranking')).not.toBeNull();
    for (const screen of ['transition', 'dé', 'dé 3D', 'question à choix', 'résultat']) {
      expect(seen).toContain(screen);
    }
    expect(errors).not.toHaveBeenCalled();

    // « Rejouer » relance une partie avec les mêmes joueurs.
    clickText(t.end.playAgain);
    expect(findButton(t.turnIntro.go)).toBeDefined();
    vi.useRealTimers();
  });

  it('mélange deux thèmes et affiche le thème de chaque question', () => {
    const errors = vi.spyOn(console, 'error');
    vi.useFakeTimers();
    goToSetup(['mcu', 'culture-generale']);
    expect(root.textContent).toContain('Culture G + MCU');
    clickText(t.setup.start);

    const themesSeen = new Set<string>();
    playToEnd(() => {
      const tag = root.querySelector('.tag--theme');
      if (tag) themesSeen.add(tag.textContent ?? '');
    });

    expect([...themesSeen].some((x) => x.includes('MCU'))).toBe(true);
    expect([...themesSeen].some((x) => x.includes('Culture G'))).toBe(true);
    expect(errors).not.toHaveBeenCalled();
    vi.useRealTimers();
  });

  it('reprend une partie après un rechargement de la page', () => {
    vi.useFakeTimers();
    goToSetup();
    clickText(t.setup.start);
    clickText(t.turnIntro.go);
    clickText(t.game.roll);
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    const prompt = root.querySelector('#question-prompt')!.textContent;

    reload();
    expect(findButton(t.home.resume)).toBeDefined();
    expect(root.textContent).toContain('Joueur 1, Joueur 2');
    clickText(t.home.resume);
    // Même question, même joueur : la partie reprend exactement où elle était.
    expect(root.querySelector('#question-prompt')!.textContent).toBe(prompt);
    vi.useRealTimers();
  });

  it('mémorise les joueurs et les thèmes pour la partie suivante', () => {
    goToSetup(['culture-generale']);
    setInput(root.querySelector<HTMLInputElement>('input[type=text]')!, 'Zoé');
    clickText(t.setup.start);

    reload();
    clickText(t.home.newGame);
    const checked = [...root.querySelectorAll<HTMLInputElement>('input[type=checkbox]')]
      .filter((b) => b.checked)
      .map((b) => b.value);
    expect(checked).toEqual(['culture-generale']);
    clickText(t.themes.continue);
    expect(root.querySelector<HTMLInputElement>('input[type=text]')!.value).toBe('Zoé');
  });
});

/**
 * Joue jusqu'à l'écran de fin en cliquant comme un joueur (minuteries simulées).
 * `onStep` est appelé avant chaque action. Renvoie les types d'écrans traversés.
 */
function playToEnd(onStep: () => void = () => {}): Set<string> {
  const seen = new Set<string>();
  for (let step = 0; step < 2000; step++) {
    const title = heading();
    if (title.includes('a gagné') || title === t.end.exhaustedTitle) return seen;
    onStep();

    if (findButton(t.turnIntro.go)) {
      seen.add('transition');
      clickText(t.turnIntro.go);
    } else if (findButton(t.die.showQuestion)) {
      seen.add('dé 3D');
      // On laisse le dé rouler jusqu'au bout.
      act(() => {
        vi.advanceTimersByTime(5000);
      });
    } else if (findButton(t.game.roll)) {
      seen.add('dé');
      clickText(t.game.roll);
    } else if (root.querySelector('.category-choice')) {
      seen.add('choix');
      click(root.querySelector('.category-choice'));
    } else if (root.querySelector('.choice')) {
      seen.add('question à choix');
      click(root.querySelector('.choice'));
      // Le verdict s'affiche un instant avant l'écran de résultat.
      expect(root.querySelector('.choice--correct')).not.toBeNull();
      act(() => {
        vi.advanceTimersByTime(2000);
      });
    } else if (findButton(t.question.reveal)) {
      seen.add('question à révéler');
      clickText(t.question.reveal);
      clickText(t.question.judgeYes);
    } else if (root.querySelector('.result')) {
      seen.add('résultat');
      click(root.querySelector('.result .btn--primary'));
    } else {
      throw new Error(`Écran inattendu : « ${title} »`);
    }
  }
  throw new Error('La partie ne se termine pas');
}

describe('historique entre parties', () => {
  it('compte les questions déjà vues et permet de les oublier', () => {
    vi.useFakeTimers();
    goToSetup();
    expect(root.textContent).toContain('toutes inédites');
    clickText(t.setup.start);
    clickText(t.turnIntro.go);
    clickText(t.game.roll);
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    clickText(t.game.quit);
    clickText(t.game.quitYes);

    goToSetup();
    expect(root.textContent).toContain('1 question(s) sur');
    clickText(t.setup.forgetHistory);
    expect(root.textContent).toContain('toutes inédites');
    vi.useRealTimers();
  });
});

describe('légende des jetons', () => {
  it('explique chaque catégorie sur les réglages et en partie', () => {
    goToSetup();
    const legend = root.querySelector('.legend')!;
    expect(legend.textContent).toContain('Les 6 gemmes');
    expect(legend.textContent).toContain('Âme');
    expect(legend.textContent).toContain('Personnages et relations');
    expect(legend.textContent).toContain('Chronologie, dates, ordre des films');

    clickText(t.setup.start);
    expect(root.querySelector('#game-legend')).toBeNull();
    const toggle = findButton(t.legend.show('gemmes'))!;
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    click(toggle);
    expect(root.querySelector('#game-legend')?.textContent).toContain('Esprit');
    clickText(t.legend.hide);
    expect(root.querySelector('#game-legend')).toBeNull();
  });

  it('donne une infobulle à chaque jeton du tableau des scores', () => {
    goToSetup();
    clickText(t.setup.start);
    const titles = [...root.querySelectorAll('.token')].map((el) => el.getAttribute('title'));
    expect(titles).toContain('Temps — Chronologie, dates, ordre des films');
  });
});

describe('couleurs des joueurs', () => {
  it('ne propose plus de choix de pion, seulement la couleur', () => {
    goToSetup();
    const labels = [...root.querySelectorAll('.field__label')].map((l) => l.textContent);
    expect(labels).toContain(t.setup.color);
    expect(labels).not.toContain('Pion');
  });

  it('refuse deux joueurs de la même couleur, avec un message clair', () => {
    goToSetup();
    const [first, second] = root.querySelectorAll<HTMLSelectElement>('.player-setup select');
    act(() => {
      second!.value = first!.value;
      second!.dispatchEvent(new Event('change', { bubbles: true }));
    });
    act(() => root.querySelector('form')!.requestSubmit());
    expect(root.querySelector('[role=alert]')?.textContent).toContain('même couleur');
  });
});

// ---------------------------------------------------------------------------
// Mode coopératif
// ---------------------------------------------------------------------------

const allQuestions = themePacks.flatMap((p) => p.questions);

/** Passe en mode coopératif sur l'écran de réglages. */
function chooseCoop() {
  click(root.querySelector<HTMLInputElement>('input[name=mode][value=coop]'));
}

/** Répond à la question affichée, volontairement juste ou faux (d'après le contenu). */
function answer(correct: boolean) {
  const prompt = root.querySelector('#question-prompt')!.textContent;
  const q = allQuestions.find((x) => x.prompt === prompt)!;
  if (q.type === 'vrai-faux') {
    clickText(boolLabel(correct ? q.answer : !q.answer));
  } else if (root.querySelector('.choice')) {
    const target = [...root.querySelectorAll<HTMLElement>('.choice')].find(
      (b) => (b.textContent!.slice(1) === q.answer) === correct,
    );
    click(target);
  } else {
    clickText(t.question.reveal);
    clickText(correct ? t.question.judgeYes : t.question.judgeNo);
  }
  act(() => {
    vi.advanceTimersByTime(2000);
  });
}

/** Joue une partie coopérative jusqu'à la fin, en répondant toujours juste ou toujours faux. */
function playCoop(correct: boolean) {
  for (let step = 0; step < 200; step++) {
    if (root.querySelector('.coop-stats')) return;
    // Défaite : l'interface tombe en poussière ; on passe l'animation.
    if (root.querySelector('.snap')) {
      clickText(t.coop.skipSnap);
      continue;
    }
    if (root.querySelector('.category-choice')) click(root.querySelector('.category-choice'));
    else if (findButton(t.die.showQuestion)) {
      act(() => {
        vi.advanceTimersByTime(5000);
      });
    } else if (root.querySelector('#question-prompt')) answer(correct);
    else if (root.querySelector('.result')) click(root.querySelector('.result .btn--primary'));
    else throw new Error(`Écran inattendu : « ${heading()} »`);
  }
  throw new Error('La partie coopérative ne se termine pas');
}

describe('mode coopératif', () => {
  it('se lance directement depuis le bouton « Partie coopérative » de l’accueil', () => {
    clickText(t.home.coopGame);
    clickText(t.themes.continue);
    expect(heading()).toBe(t.setup.title);
    expect(root.querySelector<HTMLInputElement>('input[name=mode][value=coop]')!.checked).toBe(
      true,
    );
    expect(root.textContent).toContain(t.coop.level);
  });

  it('se choisit sur les réglages et accepte une équipe d’un seul joueur', () => {
    goToSetup();
    chooseCoop();
    expect(root.textContent).toContain('Thanos');
    expect(root.textContent).toContain(t.coop.level);
    click(root.querySelector(`button[aria-label="${t.setup.removePlayer('Joueur 2')}"]`));
    expect(root.querySelectorAll('input[type=text]')).toHaveLength(1);
    clickText(t.setup.start);
    expect(root.querySelector('[role=progressbar]')).not.toBeNull();
    expect(root.textContent).toContain('La marche de Thanos');
  });

  it('bloque la partie et nomme les catégories quand le stock de questions manque', () => {
    goToSetup(['culture-generale']);
    chooseCoop();
    const level = root.querySelector<HTMLSelectElement>('.options-grid select')!;
    act(() => {
      level.value = 'perso';
      level.dispatchEvent(new Event('change', { bubbles: true }));
    });
    // Piste la plus longue : il faut 15 questions par catégorie, la Géographie n'en a que 14.
    const track = root.querySelectorAll<HTMLSelectElement>('.options-grid select')[1]!;
    act(() => {
      track.value = '15';
      track.dispatchEvent(new Event('change', { bubbles: true }));
    });
    expect(root.textContent).toContain('Pas assez de questions');
    expect(root.textContent).toContain('Géographie');
    expect(findButton(t.setup.start)!.disabled).toBe(true);
  });

  it('une partie coopérative quittée se reprend depuis l’accueil', () => {
    goToSetup();
    chooseCoop();
    clickText(t.setup.start);
    click(root.querySelector('.category-choice'));
    clickText(t.game.quit);
    clickText(t.game.quitYes);
    expect(root.textContent).toContain('Équipe contre Thanos');
    clickText(t.home.resume);
    expect(root.querySelector('[role=progressbar]')).not.toBeNull();
    expect(root.querySelector('#question-prompt')).not.toBeNull();
  });

  it('victoire : l’équipe valide les 6 catégories', () => {
    vi.useFakeTimers();
    const errors = vi.spyOn(console, 'error');
    goToSetup();
    chooseCoop();
    clickText(t.setup.start);
    playCoop(true);
    expect(heading()).toContain(t.coop.victoryTitle);
    expect(root.textContent).toContain('Thanos repart les mains vides');
    expect(root.textContent).toContain(t.coop.statRate(100));
    expect(errors).not.toHaveBeenCalled();
    vi.useRealTimers();
  });

  it('défaite : l’adversaire atteint son but, la piste l’annonce clairement', () => {
    vi.useFakeTimers();
    goToSetup();
    chooseCoop();
    clickText(t.setup.start);
    clickText(root.querySelector('.category-choice')!.textContent!.slice(0, 4));
    answer(false);
    expect(root.textContent).toContain(t.coop.enemyAdvances('Thanos'));
    const bar = root.querySelector('[role=progressbar]')!;
    expect(bar.getAttribute('aria-valuenow')).toBe('1');
    expect(bar.getAttribute('aria-valuetext')).toContain('Erreurs encore permises : 4');
    click(root.querySelector('.result .btn--primary'));
    playCoop(false);
    expect(heading()).toContain(t.coop.defeatTitle('Thanos'));
    vi.useRealTimers();
  });

  it('défaite : sans clic, la poussière puis l’écran de fin s’enchaînent seuls', () => {
    vi.useFakeTimers();
    goToSetup();
    chooseCoop();
    const level = root.querySelector<HTMLSelectElement>('.options-grid select')!;
    act(() => {
      level.value = 'perso';
      level.dispatchEvent(new Event('change', { bubbles: true }));
    });
    const track = root.querySelectorAll<HTMLSelectElement>('.options-grid select')[1]!;
    act(() => {
      track.value = '4';
      track.dispatchEvent(new Event('change', { bubbles: true }));
    });
    clickText(t.setup.start);
    // Trois erreurs « cliquées », la quatrième est fatale.
    for (let i = 0; i < 4; i++) {
      if (root.querySelector('.category-choice')) click(root.querySelector('.category-choice'));
      answer(false);
      if (i < 3) click(root.querySelector('.result .btn--primary'));
    }
    expect(root.textContent).toContain(t.coop.defeatComing('Thanos'));
    act(() => {
      vi.advanceTimersByTime(3000);
    });
    expect(root.querySelector('.snap')).not.toBeNull();
    act(() => {
      vi.advanceTimersByTime(15000);
    });
    expect(heading()).toContain(t.coop.defeatTitle('Thanos'));
    expect(root.querySelector('.coop-stats')).not.toBeNull();
    expect(root.textContent).toContain('claque des doigts');
    vi.useRealTimers();
  });
});
