import { useEffect, useRef, useState } from 'preact/hooks';
import type { Question } from '../../content/types';
import type { AnyGameState, GameAction } from '../../engine';
import { hasChoices, isCorrectAnswer } from '../../engine';
import { boolLabel, t } from '../../i18n/fr';
import { motionMs, useAutoFocus } from '../hooks';
import type { Skin } from '../skin';
import { CategoryBadge } from './CategoryBadge';
import { Timer } from './Timer';

/** Temps pendant lequel on montre bonne/mauvaise réponse avant l'écran de résultat. */
const FEEDBACK_MS = 1100;

interface Props {
  /** Ce dont la question a besoin, quel que soit le mode de jeu. */
  game: Pick<AnyGameState, 'current'> & { config: { timerSeconds: number | null } };
  question: Question;
  /** Petite ligne d'information facultative (ex. « Question 2 sur 3 max ce tour »). */
  turnLabel?: string;
  skin: Skin;
  dispatch: (action: GameAction) => void;
}

type Given = string | boolean;

/** Affiche la question en cours, quel que soit son type. */
export function QuestionPanel({ game, question, turnLabel, skin, dispatch }: Props) {
  const current = game.current!;
  const [revealed, setRevealed] = useState(false);
  const [hintShown, setHintShown] = useState(false);
  /** Réponse cliquée : on montre le verdict un instant avant de passer au résultat. */
  const [picked, setPicked] = useState<Given | null>(null);
  const pendingRef = useRef<ReturnType<typeof setTimeout>>();
  const titleRef = useAutoFocus<HTMLHeadingElement>();

  useEffect(() => () => clearTimeout(pendingRef.current), []);

  const timer = game.config.timerSeconds;
  const judged = !hasChoices(question);
  const hint = question.type === 'emoji' || question.type === 'rebus' ? question.hint : undefined;
  const pictorial = question.type === 'emoji' || question.type === 'rebus';
  const category = skin.categories[current.category];
  const image = skin.images.categories[current.category];

  const pick = (given: Given) => {
    if (picked !== null) return;
    setPicked(given);
    pendingRef.current = setTimeout(
      () => dispatch({ type: 'ANSWER', given }),
      motionMs(FEEDBACK_MS),
    );
  };

  /** Classe d'un bouton de réponse une fois la réponse choisie. */
  const choiceClass = (value: Given) => {
    if (picked === null) return 'btn choice';
    if (isCorrectAnswer(question, value)) return 'btn choice choice--correct';
    if (value === picked) return 'btn choice choice--wrong';
    return 'btn choice choice--dim';
  };

  const verdict =
    picked === null ? null : isCorrectAnswer(question, picked) ? t.result.correct : t.result.wrong;

  return (
    <section
      class="panel question"
      style={{ '--c': category.color }}
      aria-labelledby="question-prompt"
    >
      {image && <img class="question__image" src={image} alt="" />}
      <div class="question__meta">
        {skin.mixed && skin.themeTags[question.theme] && (
          <span
            class="tag tag--theme"
            aria-label={t.question.themeTag(skin.themeTags[question.theme]!.name)}
          >
            <span aria-hidden="true">{skin.themeTags[question.theme]!.emblem} </span>
            <span aria-hidden="true">{skin.themeTags[question.theme]!.name}</span>
          </span>
        )}
        <CategoryBadge skin={category} large token={skin.images.tokens[current.category]} />
        <span class="tag">{t.questionTypes[question.type]}</span>
        <span class="tag" title={t.question.difficulty(t.difficulty[question.difficulty]!)}>
          <span aria-hidden="true">
            {'★'.repeat(question.difficulty) + '☆'.repeat(3 - question.difficulty)}
          </span>
          <span class="sr-only">{t.question.difficulty(t.difficulty[question.difficulty]!)}</span>
        </span>
        {current.isBonus && <span class="tag tag--accent">{t.question.bonus}</span>}
      </div>

      {current.isBonus && <p class="muted small">{t.question.bonusHint(skin.vocabulary)}</p>}
      {current.difficultyFallback && <p class="muted small">{t.question.fallback}</p>}
      {turnLabel && <p class="muted small">{turnLabel}</p>}

      {timer !== null && (
        <Timer
          seconds={timer}
          running={!revealed && picked === null}
          onExpire={() => dispatch({ type: 'TIMEOUT' })}
        />
      )}

      <h2
        id="question-prompt"
        ref={titleRef}
        tabIndex={-1}
        class={`question__prompt${pictorial ? ' question__prompt--emoji' : ''}`}
      >
        {question.prompt}
      </h2>
      {question.type === 'rebus' && <p class="muted small rebus-rule">{t.question.rebusRule}</p>}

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
              class={choiceClass(value)}
              aria-disabled={picked !== null}
              onClick={() => pick(value)}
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
              class={choiceClass(choice)}
              aria-disabled={picked !== null}
              onClick={() => pick(choice)}
            >
              <span class="choice__letter" aria-hidden="true">
                {String.fromCharCode(65 + i)}
              </span>
              {choice}
            </button>
          ))}
        </div>
      )}

      {verdict && (
        <p class="sr-only" role="status">
          {verdict}
        </p>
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
