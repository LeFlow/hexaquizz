import { useState } from 'preact/hooks';
import type { Question } from '../../content/types';
import type { GameAction, GameState } from '../../engine';
import { hasChoices } from '../../engine';
import { boolLabel, t } from '../../i18n/fr';
import { useAutoFocus } from '../hooks';
import type { Skin } from '../skin';
import { CategoryBadge } from './CategoryBadge';
import { Timer } from './Timer';

interface Props {
  game: GameState;
  question: Question;
  skin: Skin;
  dispatch: (action: GameAction) => void;
}

/** Affiche la question en cours, quel que soit son type. */
export function QuestionPanel({ game, question, skin, dispatch }: Props) {
  const current = game.current!;
  const [revealed, setRevealed] = useState(false);
  const [hintShown, setHintShown] = useState(false);
  const titleRef = useAutoFocus<HTMLHeadingElement>();
  const timer = game.config.timerSeconds;
  const judged = !hasChoices(question);
  const hint = question.type === 'emoji' ? question.hint : undefined;

  return (
    <section class="panel question" aria-labelledby="question-prompt">
      <div class="question__meta">
        <CategoryBadge skin={skin.categories[current.category]} large />
        <span class="tag">{t.questionTypes[question.type]}</span>
        <span class="tag" title={t.question.difficulty(t.difficulty[question.difficulty]!)}>
          <span aria-hidden="true">
            {'★'.repeat(question.difficulty) + '☆'.repeat(3 - question.difficulty)}
          </span>
          <span class="sr-only">{t.question.difficulty(t.difficulty[question.difficulty]!)}</span>
        </span>
        {current.isBonus && <span class="tag tag--accent">{t.question.bonus}</span>}
      </div>

      {current.isBonus && <p class="muted small">{t.question.bonusHint(skin.vocabulary.token)}</p>}
      {current.difficultyFallback && <p class="muted small">{t.question.fallback}</p>}
      <p class="muted small">
        {t.game.questionNumber(game.questionsThisTurn, game.config.maxQuestionsPerTurn)}
      </p>

      {timer !== null && (
        <Timer seconds={timer} running={!revealed} onExpire={() => dispatch({ type: 'TIMEOUT' })} />
      )}

      <h2
        id="question-prompt"
        ref={titleRef}
        tabIndex={-1}
        class={`question__prompt${question.type === 'emoji' ? ' question__prompt--emoji' : ''}`}
      >
        {question.prompt}
      </h2>

      {hint &&
        (hintShown ? (
          <p class="hint">{t.question.hint(hint)}</p>
        ) : (
          <button class="btn btn--small" type="button" onClick={() => setHintShown(true)}>
            {t.question.showHint}
          </button>
        ))}

      {question.type === 'vrai-faux' && (
        <div class="choices choices--two" role="group" aria-label={t.question.choicesLabel}>
          {[true, false].map((value) => (
            <button
              key={String(value)}
              type="button"
              class="btn choice"
              onClick={() => dispatch({ type: 'ANSWER', given: value })}
            >
              {boolLabel(value)}
            </button>
          ))}
        </div>
      )}

      {current.choices && (
        <div class="choices" role="group" aria-label={t.question.choicesLabel}>
          {current.choices.map((choice, i) => (
            <button
              key={choice}
              type="button"
              class="btn choice"
              onClick={() => dispatch({ type: 'ANSWER', given: choice })}
            >
              <span class="choice__letter" aria-hidden="true">
                {String.fromCharCode(65 + i)}
              </span>
              {choice}
            </button>
          ))}
        </div>
      )}

      {judged && !revealed && (
        <div class="reveal">
          <p class="muted">{t.question.revealHint}</p>
          <button class="btn btn--primary" type="button" onClick={() => setRevealed(true)}>
            {t.question.reveal}
          </button>
        </div>
      )}

      {judged && revealed && <JudgePanel question={question} dispatch={dispatch} />}
    </section>
  );
}

function JudgePanel({
  question,
  dispatch,
}: {
  question: Question;
  dispatch: (action: GameAction) => void;
}) {
  const ref = useAutoFocus<HTMLDivElement>();
  const answer =
    typeof question.answer === 'boolean' ? boolLabel(question.answer) : question.answer;
  return (
    <div class="judge" ref={ref} tabIndex={-1} role="status">
      <p class="answer">
        <span class="muted">{t.question.answerIs} : </span>
        <strong>{answer}</strong>
      </p>
      {question.acceptedAnswers && question.acceptedAnswers.length > 0 && (
        <p class="muted small">{t.question.alsoAccepted(question.acceptedAnswers.join(', '))}</p>
      )}
      <p>{t.question.judgeTitle}</p>
      <div class="choices choices--two">
        <button
          type="button"
          class="btn btn--success"
          onClick={() => dispatch({ type: 'JUDGE', correct: true })}
        >
          <span aria-hidden="true">✓ </span>
          {t.question.judgeYes}
        </button>
        <button
          type="button"
          class="btn btn--danger"
          onClick={() => dispatch({ type: 'JUDGE', correct: false })}
        >
          <span aria-hidden="true">✗ </span>
          {t.question.judgeNo}
        </button>
      </div>
    </div>
  );
}
