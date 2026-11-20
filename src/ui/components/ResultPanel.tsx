import type { Question } from '../../content/types';
import type { GameAction, GameState, QuestionBank } from '../../engine';
import { nextStep } from '../../engine';
import { workImage } from '../../content/personalImages';
import { boolLabel, t } from '../../i18n/fr';
import { useAutoFocus } from '../hooks';
import type { Skin } from '../skin';
import { TokenIcon } from './TokenIcon';

interface Props {
  game: GameState;
  bank: QuestionBank;
  question: Question;
  skin: Skin;
  dispatch: (action: GameAction) => void;
}

const label = (v: string | boolean) => (typeof v === 'boolean' ? boolLabel(v) : v);

/** Résultat d'une réponse : bon/faux, bonne réponse, explication, jeton gagné, suite. */
export function ResultPanel({ game, bank, question, skin, dispatch }: Props) {
  const result = game.lastResult!;
  const player = game.players.find((p) => p.id === result.playerId)!;
  const category = skin.categories[result.category];
  const titleRef = useAutoFocus<HTMLHeadingElement>();
  const step = nextStep(game, bank);
  const nextPlayer = game.players[(game.currentPlayer + 1) % game.players.length]!;
  const progress = player.progress[result.category];
  // Image de l'œuvre (fournie par l'utilisateur) : seulement après la réponse.
  const work = workImage(skin.images, question.tags);

  const title = result.timedOut
    ? t.result.timeout
    : result.correct
      ? t.result.correct
      : t.result.wrong;
  const continueLabel =
    step === 'next-player'
      ? t.result.continue['next-player'](nextPlayer.name)
      : t.result.continue[step];

  return (
    <section class={`panel result ${result.correct ? 'result--correct' : 'result--wrong'}`}>
      <h2 ref={titleRef} tabIndex={-1} class="result__title">
        <span aria-hidden="true">{result.correct ? '✓ ' : '✗ '}</span>
        {title}
      </h2>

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
          <span>
            {/* La pierre est déjà affichée à gauche : l'emoji ferait doublon. */}
            {!skin.images.tokens[result.category] && (
              <span aria-hidden="true">{category.icon} </span>
            )}
            {t.result.tokenWon(player.name, skin.vocabulary, category.name)}
          </span>
        </p>
      )}
      {result.correct && !result.isBonus && !result.tokenWon && progress && (
        <p class="muted">
          {t.result.progress(progress, game.config.answersPerToken, category.name, skin.vocabulary)}
        </p>
      )}
      {result.correct && result.isBonus && step === 'choose' && (
        <p class="muted">{t.result.bonusWon}</p>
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
