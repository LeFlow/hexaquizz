import { describe, expect, it } from 'vitest';
import { CATEGORY_IDS } from './categories';
import { validateContent } from './validate';
import type { RawContent } from './types';

// --- Fabriques de données valides, que chaque test « casse » à sa façon ---

const skins = () => CATEGORY_IDS.map((id) => ({ id, name: id, color: '#123456', icon: '❓' }));

const theme = (id = 'test') => ({
  id,
  name: 'Thème de test',
  description: 'Pour les tests',
  version: '1.0.0',
  categories: skins(),
  style: {
    background: '#000000',
    surface: '#111111',
    text: '#FFFFFF',
    accent: '#FFCC00',
    token: 'cercle',
  },
  vocabulary: { token: 'jeton', tokens: 'jetons', winTitle: 'Bravo !' },
});

/** Bloc « coop » valide (adversaire générique ou bloc d'un thème). */
const coop = () => ({
  antagonist: { name: 'Le Rival', description: 'Un adversaire de test.', icon: '😈' },
  goalLabel: 'le trophée',
  goalIcon: '🏆',
  trackLabel: 'La course du Rival',
  stageMessages: { start: 'Début.', middle: 'Milieu.', danger: 'Danger.', last: 'Dernière.' },
  victoryMessage: 'Gagné.',
  defeatMessage: 'Perdu.',
});

let counter = 0;
/** Question QCM valide ; une valeur `undefined` dans `overrides` supprime le champ. */
const qcm = (overrides: Record<string, unknown> = {}) => {
  const q: Record<string, unknown> = {
    id: `test-${String(++counter).padStart(4, '0')}`,
    theme: 'test',
    category: 'personnages',
    difficulty: 1,
    type: 'qcm',
    prompt: 'Question ?',
    choices: ['A', 'B', 'C', 'D'],
    answer: 'A',
    explanation: 'Parce que.',
    tags: [],
    ...overrides,
  };
  return Object.fromEntries(Object.entries(q).filter(([, v]) => v !== undefined));
};

/** Un pack valide : une question par catégorie, plus des questions supplémentaires. */
function content(
  extra: unknown[] = [],
  themeData: unknown = theme(),
  coopData: unknown = coop(),
): RawContent {
  const base = CATEGORY_IDS.map((category) => qcm({ category }));
  return {
    categories: skins(),
    coop: coopData,
    packs: [
      {
        dir: 'test',
        theme: themeData,
        questionFiles: [{ file: 'q.json', data: [...base, ...extra] }],
      },
    ],
  };
}

const messages = (raw: RawContent) =>
  validateContent(raw)
    .errors.map((e) => e.message)
    .join('\n');

describe('validateContent', () => {
  it('accepte un pack valide', () => {
    const result = validateContent(content());
    expect(result.errors).toEqual([]);
    expect(result.packs[0]!.questions).toHaveLength(CATEGORY_IDS.length);
  });

  it('refuse une réponse absente des choix', () => {
    expect(messages(content([qcm({ answer: 'Z' })]))).toMatch(/n'est pas dans les choix/);
  });

  it('refuse des choix en double', () => {
    expect(messages(content([qcm({ choices: ['A', 'a', 'C', 'D'] })]))).toMatch(/choix en double/);
  });

  it("refuse un QCM qui n'a pas 4 choix", () => {
    expect(messages(content([qcm({ choices: ['A', 'B', 'C'] })]))).toMatch(/4 choix/);
  });

  it('refuse un id en double', () => {
    const q = qcm();
    expect(messages(content([q, { ...q }]))).toMatch(/id déjà utilisé/);
  });

  it('refuse une catégorie inconnue', () => {
    const result = validateContent(content([qcm({ category: 'sport' })]));
    expect(result.errors.some((e) => e.message.startsWith('category'))).toBe(true);
  });

  it('refuse un champ inconnu (faute de frappe)', () => {
    expect(messages(content([qcm({ explication: 'oups' })]))).toMatch(/explication/);
  });

  it('refuse une explication vide', () => {
    expect(messages(content([qcm({ explanation: '  ' })]))).toMatch(/explanation/);
  });

  it('refuse une question dont le thème ne correspond pas au pack', () => {
    expect(messages(content([qcm({ theme: 'autre' })]))).toMatch(/différent du pack/);
  });

  it('refuse un id sans le préfixe du thème', () => {
    expect(messages(content([qcm({ id: 'autre-0001' })]))).toMatch(/doit commencer par/);
  });

  it('refuse un emoji en double dans une énigme', () => {
    const emoji = qcm({ type: 'emoji', prompt: '🐺👧🐺', choices: undefined, answer: 'X' });
    expect(messages(content([emoji]))).toMatch(/emoji en double/);
  });

  it('refuse une énigme emoji sans emoji', () => {
    const emoji = qcm({ type: 'emoji', prompt: 'pas d’emoji', choices: undefined, answer: 'X' });
    expect(messages(content([emoji]))).toMatch(/au moins 2 emojis/);
  });

  it('rébus : refuse une seule image, accepte une image répétée (même son)', () => {
    const rebus = (prompt: string) =>
      qcm({ type: 'rebus', prompt, choices: undefined, answer: 'Bonbon' });
    expect(messages(content([rebus('👍')]))).toMatch(/au moins 2 images/);
    expect(validateContent(content([rebus('👍 + 👍')])).errors).toEqual([]);
  });

  it('rébus : refuse des choix (réponse toujours révélée puis validée)', () => {
    const rebus = qcm({ type: 'rebus', prompt: '🐱 + 🍯', answer: 'Chapeau' });
    expect(messages(content([rebus]))).toMatch(/choices|clé|key/i);
  });

  it('accepte un vrai-faux avec réponse booléenne et refuse une chaîne', () => {
    const ok = qcm({ type: 'vrai-faux', choices: undefined, answer: true });
    const ko = qcm({ type: 'vrai-faux', choices: undefined, answer: 'vrai' });
    expect(validateContent(content([ok])).errors).toEqual([]);
    expect(messages(content([ko]))).toMatch(/answer/);
  });

  it('refuse un thème dont une catégorie universelle manque', () => {
    const broken = theme();
    broken.categories = [...skins().slice(0, 5), { ...skins()[0]! }];
    expect(messages(content([], broken))).toMatch(/« enigmes » manquante/);
  });

  it("refuse un thème dont l'id ne correspond pas au dossier", () => {
    expect(messages(content([], theme('autre')))).toMatch(/≠ dossier/);
  });

  it('signale une catégorie vide comme une erreur', () => {
    const raw = content();
    raw.packs[0]!.questionFiles[0]!.data = [qcm()];
    expect(messages(raw)).toMatch(/aucune question dans la catégorie « lieux »/);
  });

  it('avertit (sans erreur) quand une catégorie a peu de questions', () => {
    const result = validateContent(content());
    expect(result.errors).toEqual([]);
    const lean = result.warnings.filter((w) => w.message.includes('conseillé'));
    expect(lean).toHaveLength(CATEGORY_IDS.length);
  });
});

describe('mode coopératif', () => {
  it('accepte un thème avec un bloc « coop » valide', () => {
    const result = validateContent(content([], { ...theme(), coop: coop() }));
    expect(result.errors).toEqual([]);
    expect(result.packs[0]!.theme.coop?.antagonist.name).toBe('Le Rival');
  });

  it('accepte un thème sans bloc « coop » (adversaire générique)', () => {
    const result = validateContent(content());
    expect(result.errors).toEqual([]);
    expect(result.packs[0]!.theme.coop).toBeUndefined();
    expect(result.defaultCoop?.trackLabel).toBe('La course du Rival');
  });

  it('refuse un bloc « coop » incomplet ou avec un champ inconnu', () => {
    const incomplete = coop() as Record<string, unknown>;
    incomplete.stageMessages = { start: 'a', middle: 'b', danger: 'c' };
    expect(messages(content([], { ...theme(), coop: incomplete }))).toMatch(/stageMessages.last/);
    expect(messages(content([], { ...theme(), coop: { ...coop(), boss: 'x' } }))).toMatch(/boss/);
    expect(messages(content([], { ...theme(), coop: { ...coop(), goalLabel: ' ' } }))).toMatch(
      /goalLabel/,
    );
  });

  it('refuse un adversaire générique (content/coop.json) invalide', () => {
    const result = validateContent(content([], theme(), { antagonist: { name: 'X' } }));
    expect(result.defaultCoop).toBeNull();
    expect(result.errors.some((e) => e.where === 'content/coop.json')).toBe(true);
  });

  it('avertit quand une catégorie manque de questions pour une partie coopérative', () => {
    const result = validateContent(content());
    expect(result.warnings.some((w) => w.message.includes('mode coopératif'))).toBe(true);
  });
});
