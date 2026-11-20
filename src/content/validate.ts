/**
 * Validation complète du contenu : schéma Zod + contrôles croisés.
 * Utilisée par `npm run validate-content` et par les tests. Outillage uniquement.
 */
import type { ZodError } from 'zod';
import { CATEGORY_IDS, DIFFICULTIES } from './categories';
import { COOP_BALANCE } from '../engine/balance';
import {
  coopSchema,
  questionSchema,
  themeSchema,
  universalCategoriesSchema,
  type CategorySkin,
  type CoopSkin,
  type Question,
} from './schema';
import type { RawContent, ThemePack } from './types';

/** En dessous de ce nombre de questions par catégorie, on avertit (sans bloquer). */
export const MIN_QUESTIONS_PER_CATEGORY = 5;

export interface ContentIssue {
  /** Où : fichier, éventuellement suivi de l'id de question. */
  where: string;
  message: string;
}

export interface ValidationResult {
  errors: ContentIssue[];
  warnings: ContentIssue[];
  universalCategories: CategorySkin[];
  /** Adversaire générique du mode coopératif (content/coop.json), si valide. */
  defaultCoop: CoopSkin | null;
  packs: ThemePack[];
}

/**
 * Questions nécessaires par catégorie pour une partie coopérative sur la piste par défaut
 * la plus longue (niveau facile), avec une bonne réponse par catégorie.
 */
export const COOP_QUESTIONS_NEEDED = 1 + COOP_BALANCE.trackLength.facile - 1;

const normalize = (s: string) => s.trim().toLowerCase();

function zodIssues(where: string, error: ZodError): ContentIssue[] {
  return error.issues.map((issue) => ({
    where,
    message: `${issue.path.length ? issue.path.join('.') + ' : ' : ''}${issue.message}`,
  }));
}

/** Vérifie qu'une liste d'habillages couvre chaque catégorie universelle exactement une fois. */
function checkCategoryCoverage(where: string, skins: CategorySkin[]): ContentIssue[] {
  const issues: ContentIssue[] = [];
  const ids = skins.map((s) => s.id);
  for (const id of CATEGORY_IDS) {
    const count = ids.filter((x) => x === id).length;
    if (count === 0) issues.push({ where, message: `catégorie « ${id} » manquante` });
    if (count > 1) issues.push({ where, message: `catégorie « ${id} » présente ${count} fois` });
  }
  return issues;
}

/** Découpe une chaîne en graphèmes (un emoji composé = un seul élément). */
function graphemes(s: string): string[] {
  const segmenter = new Intl.Segmenter('fr', { granularity: 'grapheme' });
  return Array.from(segmenter.segment(s), (seg) => seg.segment);
}

/** Contrôles propres à une question déjà conforme au schéma. Renvoie la liste des problèmes. */
export function checkQuestion(q: Question, packId: string): string[] {
  const problems: string[] = [];

  if (q.theme !== packId) problems.push(`theme « ${q.theme} » différent du pack « ${packId} »`);
  if (!q.id.startsWith(`${packId}-`)) problems.push(`l'id doit commencer par « ${packId}- »`);

  if ('choices' in q && q.choices) {
    const normalized = q.choices.map(normalize);
    if (new Set(normalized).size !== normalized.length) problems.push('choix en double');
    if (typeof q.answer === 'string' && !normalized.includes(normalize(q.answer))) {
      problems.push(`la réponse « ${q.answer} » n'est pas dans les choix`);
    }
  }

  if (q.type === 'emoji') {
    const emojis = graphemes(q.prompt).filter((g) => /\p{Extended_Pictographic}/u.test(g));
    if (emojis.length < 2) problems.push("l'énigme doit contenir au moins 2 emojis");
    const dupes = emojis.filter((e, i) => emojis.indexOf(e) !== i);
    if (dupes.length) problems.push(`emoji en double : ${[...new Set(dupes)].join(' ')}`);
  }

  if (q.type === 'rebus') {
    // Un même son peut revenir : les doublons sont permis, pas les rébus d'une seule image.
    const images = graphemes(q.prompt).filter((g) => /\p{Extended_Pictographic}/u.test(g));
    if (images.length < 2) problems.push('le rébus doit contenir au moins 2 images');
  }

  if (q.acceptedAnswers && typeof q.answer === 'string') {
    const answer = normalize(q.answer);
    const accepted = q.acceptedAnswers.map(normalize);
    if (accepted.includes(answer)) problems.push('acceptedAnswers répète la réponse principale');
    if (new Set(accepted).size !== accepted.length) problems.push('acceptedAnswers en double');
  }

  if (new Set(q.tags).size !== q.tags.length) problems.push('tags en double');

  return problems;
}

export function validateContent(raw: RawContent): ValidationResult {
  const errors: ContentIssue[] = [];
  const warnings: ContentIssue[] = [];
  const packs: ThemePack[] = [];

  // 1. Catégories universelles
  let universalCategories: CategorySkin[] = [];
  const cats = universalCategoriesSchema.safeParse(raw.categories);
  if (cats.success) {
    universalCategories = cats.data;
    errors.push(...checkCategoryCoverage('content/categories.json', cats.data));
  } else {
    errors.push(...zodIssues('content/categories.json', cats.error));
  }

  // 1 bis. Adversaire générique du mode coopératif
  let defaultCoop: CoopSkin | null = null;
  const coop = coopSchema.safeParse(raw.coop);
  if (coop.success) defaultCoop = coop.data;
  else errors.push(...zodIssues('content/coop.json', coop.error));

  if (raw.packs.length === 0) errors.push({ where: 'content/', message: 'aucun pack de thème' });

  // 2. Packs
  const seenIds = new Map<string, string>(); // id de question -> fichier
  for (const pack of raw.packs) {
    const themeWhere = `content/${pack.dir}/theme.json`;
    const themeResult = themeSchema.safeParse(pack.theme);
    // Même si theme.json est invalide, on vérifie quand même les questions (id du pack = dossier).
    const theme = themeResult.success ? themeResult.data : undefined;
    if (!themeResult.success) {
      errors.push(...zodIssues(themeWhere, themeResult.error));
    } else if (themeResult.data.id !== pack.dir) {
      errors.push({
        where: themeWhere,
        message: `id « ${themeResult.data.id} » ≠ dossier « ${pack.dir} »`,
      });
    }
    if (theme) errors.push(...checkCategoryCoverage(themeWhere, theme.categories));
    const packId = theme?.id ?? pack.dir;

    if (pack.questionFiles.length === 0) {
      errors.push({
        where: `content/${pack.dir}/questions/`,
        message: 'aucun fichier de questions',
      });
    }

    const questions: Question[] = [];
    for (const { file, data } of pack.questionFiles) {
      const fileWhere = `content/${pack.dir}/questions/${file}`;
      if (!Array.isArray(data)) {
        errors.push({
          where: fileWhere,
          message: 'le fichier doit contenir un tableau de questions',
        });
        continue;
      }
      data.forEach((item: unknown, index) => {
        const label = (item as { id?: unknown } | null)?.id;
        const where = `${fileWhere} › ${typeof label === 'string' ? label : `#${index}`}`;
        const parsed = questionSchema.safeParse(item);
        if (!parsed.success) {
          errors.push(...zodIssues(where, parsed.error));
          return;
        }
        const q = parsed.data;
        const previous = seenIds.get(q.id);
        if (previous) errors.push({ where, message: `id déjà utilisé dans ${previous}` });
        else seenIds.set(q.id, fileWhere);
        for (const message of checkQuestion(q, packId)) errors.push({ where, message });
        questions.push(q);
      });
    }

    // 3. Équilibre : erreur si une catégorie est vide, avertissement si elle est maigre.
    for (const category of CATEGORY_IDS) {
      const count = questions.filter((q) => q.category === category).length;
      const where = `content/${pack.dir}`;
      if (count === 0) {
        errors.push({ where, message: `aucune question dans la catégorie « ${category} »` });
      } else if (count < MIN_QUESTIONS_PER_CATEGORY) {
        warnings.push({
          where,
          message: `seulement ${count} question(s) en « ${category} » (conseillé : ${MIN_QUESTIONS_PER_CATEGORY}+)`,
        });
      }
    }

    // 4. Mode coopératif : assez de questions dans chaque catégorie ? (avertissement)
    for (const category of CATEGORY_IDS) {
      const count = questions.filter((q) => q.category === category).length;
      if (count > 0 && count < COOP_QUESTIONS_NEEDED) {
        warnings.push({
          where: `content/${pack.dir}`,
          message: `mode coopératif : ${count} question(s) en « ${category} », il en faut jusqu'à ${COOP_QUESTIONS_NEEDED} pour la piste la plus longue`,
        });
      }
    }

    if (theme) packs.push({ theme, questions });
  }

  return { errors, warnings, universalCategories, defaultCoop, packs };
}

/** Statistiques d'un pack : nombre de questions par catégorie × difficulté, et par type. */
export function packStats(pack: ThemePack) {
  const byCategory = {} as Record<string, Record<number, number>>;
  for (const c of CATEGORY_IDS) {
    byCategory[c] = {};
    for (const d of DIFFICULTIES) {
      byCategory[c][d] = pack.questions.filter(
        (q) => q.category === c && q.difficulty === d,
      ).length;
    }
  }
  const byType: Record<string, number> = {};
  for (const q of pack.questions) byType[q.type] = (byType[q.type] ?? 0) + 1;
  return { total: pack.questions.length, byCategory, byType };
}
