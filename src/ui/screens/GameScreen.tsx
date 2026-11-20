import { useState } from 'preact/hooks';
import type { GameAction, GameState, QuestionBank } from '../../engine';
import { currentQuestion } from '../../engine';
import { t } from '../../i18n/fr';
import { QuestionPanel } from '../components/QuestionPanel';
import { ResultPanel } from '../components/ResultPanel';
import { Scoreboard } from '../components/Scoreboard';
import { ChoosePanel, RollPanel } from '../components/TurnPanels';
import type { Skin } from '../skin';

interface Props {
  game: GameState;
  bank: QuestionBank;
  skin: Skin;
  dispatch: (action: GameAction) => void;
  onQuit: () => void;
}

export function GameScreen({ game, bank, skin, dispatch, onQuit }: Props) {
  const [confirmQuit, setConfirmQuit] = useState(false);
  const question = currentQuestion(game, bank);
  const panelProps = { game, bank, skin, dispatch };

  return (
    <div class="game">
      <header class="game__header">
        <Scoreboard game={game} skin={skin} />
        <div class="game__quit">
          {confirmQuit ? (
            <div class="confirm" role="group" aria-label={t.game.quitConfirm}>
              <span>{t.game.quitConfirm}</span>
              <button class="btn btn--small btn--danger" type="button" onClick={onQuit}>
                {t.game.quitYes}
              </button>
              <button class="btn btn--small" type="button" onClick={() => setConfirmQuit(false)}>
                {t.common.cancel}
              </button>
            </div>
          ) : (
            <button class="btn btn--small" type="button" onClick={() => setConfirmQuit(true)}>
              {t.game.quit}
            </button>
          )}
        </div>
      </header>

      <main class="game__main">
        {/* La clé force un nouveau panneau (et le focus) à chaque changement d'étape. */}
        {game.phase === 'roll' && (
          <RollPanel key={`roll-${game.turn}-${game.askedIds.length}`} {...panelProps} />
        )}
        {game.phase === 'choose' && (
          <ChoosePanel key={`choose-${game.askedIds.length}`} {...panelProps} />
        )}
        {game.phase === 'question' && question && (
          <QuestionPanel
            key={question.id}
            game={game}
            question={question}
            skin={skin}
            dispatch={dispatch}
          />
        )}
        {game.phase === 'result' && question && (
          <ResultPanel key={`result-${question.id}`} {...panelProps} question={question} />
        )}
      </main>
    </div>
  );
}
