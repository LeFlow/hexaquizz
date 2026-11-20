/**
 * Banque de questions et tirage sans répétition.
 * Ne dépend d'aucun thème précis : seulement du modèle de question.
 */
import { CATEGORY_IDS, type CategoryId, type Difficulty } from '../content/categories';
import type { Question, ThemePack } from '../content/types';
import { pick, type RngState } from './rng';

export interface QuestionBank {
  questions: readonly Question[];
  byId: ReadonlyMap<string, Question>;
}

/** Construit la banque à partir des packs sélectionnés. */
export function createQuestionBank(packs: readonly ThemePack[], themeIds: string[]): QuestionBank {
  const selected = packs.filter((p) => themeIds.includes(p.theme.id));
  const questions = selected.flatMap((p) => p.questions);
  return { questions, byId: new Map(questions.map((q) => [q.id, q])) };
}

export function getQuestion(bank: QuestionBank, id: string): Question {
  const q = bank.byId.get(id);
  if (!q) throw new Error(`Question introuvable : ${id}`);
  return q;
}

/** Questions encore disponibles (jamais posées) dans une catégorie, toutes difficultés. */
function remaining(bank: QuestionBank, category: CategoryId, asked: ReadonlySet<string>) {
  return bank.questions.filter((q) => q.category === category && !asked.has(q.id));
}

/** Catégories qui ont encore au moins une question disponible. */
export function availableCategories(bank: QuestionBank, askedIds: readonly string[]): CategoryId[] {
  const asked = new Set(askedIds);
  return CATEGORY_IDS.filter((c) => remaining(bank, c, asked).length > 0);
}

export interface Draw {
  question: Question;
  /** Vrai si on a dû sortir des difficultés choisies. */
  difficultyFallback: boolean;
}

/**
 * Tire équitablement entre thèmes : on choisit d'abord un thème au hasard parmi ceux
 * qui ont des candidates, puis une question de ce thème. Sans cela, un gros pack
 * écraserait un petit en mode mélange.
 */
function pickBalanced(rng: RngState, candidates: Question[]): [Question, RngState] {
  const themes = [...new Set(candidates.map((q) => q.theme))];
  const [theme, afterTheme] = pick(rng, themes);
  return pick(
    afterTheme,
    candidates.filter((q) => q.theme === theme),
  );
}

/**
 * Choix parmi des candidates en tenant compte de l'historique des parties précédentes :
 * d'abord les questions jamais vues récemment ; sinon, les plus anciennement vues
 * (le quart le plus ancien), pour retarder au maximum les répétitions.
 */
function pickFresh(
  rng: RngState,
  candidates: Question[],
  recentIds: readonly string[],
): [Question, RngState] {
  const age = new Map(recentIds.map((id, i) => [id, i])); // 0 = le plus ancien
  const fresh = candidates.filter((q) => !age.has(q.id));
  if (fresh.length > 0) return pickBalanced(rng, fresh);
  const oldestFirst = [...candidates].sort((a, b) => age.get(a.id)! - age.get(b.id)!);
  return pickBalanced(rng, oldestFirst.slice(0, Math.max(1, Math.ceil(oldestFirst.length / 4))));
}

/**
 * Tire une question non posée dans la catégorie.
 * 1. parmi les difficultés choisies ;
 * 2. sinon, parmi la difficulté la plus proche disponible (repli) ;
 * 3. sinon null (catégorie épuisée).
 * À chaque étape, les questions vues lors des parties précédentes (`recentIds`, de la plus
 * ancienne à la plus récente) ne sont reprises qu'en dernier recours.
 */
export function drawQuestion(
  bank: QuestionBank,
  category: CategoryId,
  difficulties: readonly Difficulty[],
  askedIds: readonly string[],
  rng: RngState,
  recentIds: readonly string[] = [],
): [Draw | null, RngState] {
  const pool = remaining(bank, category, new Set(askedIds));
  if (pool.length === 0) return [null, rng];

  const preferred = pool.filter((q) => difficulties.includes(q.difficulty));
  if (preferred.length > 0) {
    const [question, next] = pickFresh(rng, preferred, recentIds);
    return [{ question, difficultyFallback: false }, next];
  }

  // Repli : difficulté la plus proche des difficultés choisies.
  const distance = (d: Difficulty) => Math.min(...difficulties.map((x) => Math.abs(x - d)));
  const best = Math.min(...pool.map((q) => distance(q.difficulty)));
  const [question, next] = pickFresh(
    rng,
    pool.filter((q) => distance(q.difficulty) === best),
    recentIds,
  );
  return [{ question, difficultyFallback: true }, next];
}

/** La question se joue-t-elle avec des choix (sinon : révéler puis juger) ? */
export function hasChoices(q: Question): boolean {
  return q.type === 'vrai-faux' || ('choices' in q && Array.isArray(q.choices));
}

const normalize = (s: string) => s.trim().toLowerCase();

/** Vérifie une réponse donnée à une question à choix. */
export function isCorrectAnswer(q: Question, given: string | boolean): boolean {
  if (q.type === 'vrai-faux') return given === q.answer;
  return typeof given === 'string' && normalize(given) === normalize(q.answer);
}
