/** Panneaux de tour du mode coopératif : choix de la catégorie et résultat. */
import { useEffect } from 'preact/hooks';
import type { CategoryId } from '../../content/categories';
import type { Question } from '../../content/types';
import { workImage } from '../../content/personalImages';
import type { CoopState, GameAction, QuestionBank } from '../../engine';
import { coopNextStep, remainingCategories } from '../../engine';
import { boolLabel, t, un } from '../../i18n/fr';
import { useAutoFocus } from '../hooks';
import type { Skin } from '../skin';
import { CategoryBadge } from './CategoryBadge';
import { TokenIcon } from './TokenIcon';

interface ChooseProps {
  game: CoopState;
  bank: QuestionBank;
  skin: Skin;
  onChoose: (category: CategoryId) => void;
  onRoll: () => void;
}

export function CoopChoosePanel({ game, bank, skin, onChoose, onRoll }: ChooseProps) {
  const titleRef = useAutoFocus<HTMLHeadingElement>();
  const remaining = remainingCategories(game, bank);
  return (
    <section class="panel">
      <h2 ref={titleRef} tabIndex={-1}>
        {t.coop.chooseTitle}
      </h2>
      <p class="muted">{t.coop.chooseHint}</p>
      <div class="category-grid">
        {remaining.map((c) => (
          <button key={c} type="button" class="btn category-choice" onClick={() => onChoose(c)}>
            <CategoryBadge skin={skin.categories[c]} token={skin.images.tokens[c]} />
            <span class="muted small">{skin.categories[c].description}</span>
          </button>
        ))}
      </div>
      <div class="coop-roll">
        <button class="btn" type="button" onClick={onRoll}>
          <span aria-hidden="true">🎲 </span>
          {t.coop.letDieDecide}
        </button>
      </div>
    </section>
  );
}

interface ResultProps {
  game: CoopState;
  bank: QuestionBank;
  question: Question;
  skin: Skin;
  dispatch: (action: GameAction) => void;
}

/** Après la réponse fatale, délai avant que l'interface ne tombe en poussière. */
export const DEFEAT_DELAY_MS = 3000;

const label = (v: string | boolean) => (typeof v === 'boolean' ? boolLabel(v) : v);

export function CoopResultPanel({ game, bank, question, skin, dispatch }: ResultProps) {
  const result = game.lastResult!;
  const category = skin.categories[result.category];
  const titleRef = useAutoFocus<HTMLHeadingElement>();
  const step = coopNextStep(game, bank);
  const work = workImage(skin.images, question.tags);
  const progress = game.team.progress[result.category];
  const nextSpeaker = game.players[(game.currentPlayer + 1) % game.players.length]!;

  // Défaite : pas besoin de cliquer, la suite s'enchaîne d'elle-même.
  useEffect(() => {
    if (step !== 'defeat') return;
    const timer = setTimeout(() => dispatch({ type: 'CONTINUE' }), DEFEAT_DELAY_MS);
    return () => clearTimeout(timer);
  }, [step, dispatch]);

  const title = result.timedOut
    ? t.result.timeout
    : result.correct
      ? t.result.correct
      : t.result.wrong;
  const continueLabel =
    step === 'victory' || step === 'defeat' || step === 'exhausted'
      ? t.coop.continue[step]
      : t.coop.continue.next(nextSpeaker.name);

  return (
    <section class={`panel result ${result.correct ? 'result--correct' : 'result--wrong'}`}>
      <h2 ref={titleRef} tabIndex={-1} class="result__title">
        <span aria-hidden="true">{result.correct ? '✓ ' : '✗ '}</span>
        {title}
      </h2>

      {step === 'defeat' && (
        <p class="enemy-advances enemy-advances--final" role="status">
          <span aria-hidden="true">{skin.coop.antagonist.icon} </span>
          {t.coop.defeatComing(skin.coop.antagonist.name)}
        </p>
      )}
      {!result.correct && step !== 'defeat' && (
        <p class="enemy-advances" role="status">
          <span aria-hidden="true">{skin.coop.antagonist.icon} </span>
          {t.coop.enemyAdvances(skin.coop.antagonist.name)}
        </p>
      )}

      {result.given !== null && !result.correct && (
        <p class="muted">{t.result.yourAnswer(label(result.given))}</p>
      )}
      <p class="answer">{t.result.answerWas(label(question.answer))}</p>
      <div class={`result__body${work ? ' result__body--image' : ''}`}>
        {work && <img class="result__work" src={work} alt="" />}
        <p class="explanation">{question.explanation}</p>
      </div>

      {result.tokenWon && (
        <p class="token-won">
          <TokenIcon skin={skin} category={result.category} size={44} />
          <span>{t.coop.teamWins(un(skin.vocabulary), category.name)}</span>
        </p>
      )}
      {result.correct && !result.tokenWon && progress && (
        <p class="muted">
          {t.coop.teamProgress(progress, game.config.answersPerToken, category.name)}
        </p>
      )}

      <button
        class="btn btn--primary btn--big"
        type="button"
        onClick={() => dispatch({ type: 'CONTINUE' })}
      >
        {continueLabel}
      </button>
    </section>
  );
}
