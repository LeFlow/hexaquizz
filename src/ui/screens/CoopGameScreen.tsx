import { useState } from 'preact/hooks';
import type { CoopState, GameAction, QuestionBank } from '../../engine';
import { currentQuestion, spokesperson } from '../../engine';
import { t } from '../../i18n/fr';
import { AntagonistTrack } from '../components/AntagonistTrack';
import { CategoryDie } from '../components/CategoryDie';
import { CategoryLegend } from '../components/CategoryLegend';
import { CoopChoosePanel, CoopResultPanel } from '../components/CoopPanels';
import { Pawn } from '../components/Pawn';
import { QuestionPanel } from '../components/QuestionPanel';
import { TeamTokens } from '../components/TeamTokens';
import { ThemeBar } from '../components/ThemeBar';
import { RollPanel } from '../components/TurnPanels';
import type { Skin } from '../skin';

interface Props {
  game: CoopState;
  bank: QuestionBank;
  skin: Skin;
  dispatch: (action: GameAction) => void;
  onQuit: () => void;
}

/** Écran de partie du mode coopératif : l'équipe contre l'adversaire. */
export function CoopGameScreen({ game, bank, skin, dispatch, onQuit }: Props) {
  const [confirmQuit, setConfirmQuit] = useState(false);
  const [showLegend, setShowLegend] = useState(false);
  /** Vrai entre « Laisser le dé décider » et la fin de l'animation du dé. */
  const [rolling, setRolling] = useState(false);

  const speaker = spokesperson(game);
  const question = currentQuestion(game, bank);
  const roll = () => {
    setRolling(true);
    dispatch({ type: 'ROLL' });
  };
  const hit = game.phase === 'result' && game.lastResult !== null && !game.lastResult.correct;

  return (
    <div class="game game--coop" style={{ '--player': speaker.color }}>
      <header class="game__header">
        <ThemeBar skin={skin}>
          <button
            class="btn btn--small"
            type="button"
            aria-expanded={showLegend}
            aria-controls="game-legend"
            onClick={() => setShowLegend(!showLegend)}
          >
            {showLegend ? t.legend.hide : t.legend.show(skin.vocabulary.tokens)}
          </button>
          {confirmQuit ? (
            <span class="confirm" role="group" aria-label={t.game.quitConfirm}>
              <span>{t.game.quitConfirm}</span>
              <button class="btn btn--small btn--danger" type="button" onClick={onQuit}>
                {t.game.quitYes}
              </button>
              <button class="btn btn--small" type="button" onClick={() => setConfirmQuit(false)}>
                {t.common.cancel}
              </button>
            </span>
          ) : (
            <button class="btn btn--small" type="button" onClick={() => setConfirmQuit(true)}>
              {t.game.quit}
            </button>
          )}
        </ThemeBar>
        {showLegend && <CategoryLegend skin={skin} id="game-legend" />}
        <AntagonistTrack game={game} skin={skin} hit={hit} />
        <TeamTokens game={game} skin={skin} />
      </header>

      <main class="game__main">
        <div class="turn-banner">
          <Pawn color={speaker.color} size={30} />
          <span>
            {t.coop.spokesperson} : {speaker.name}
          </span>
          {game.players.length > 1 && (
            <span class="turn-banner__hint">{t.coop.spokespersonHint(speaker.name)}</span>
          )}
        </div>

        {game.phase === 'choose' && (
          <CoopChoosePanel
            key={`choose-${game.turn}`}
            game={game}
            bank={bank}
            skin={skin}
            onChoose={(category) => dispatch({ type: 'CHOOSE_CATEGORY', category })}
            onRoll={roll}
          />
        )}
        {game.phase === 'roll' && <RollPanel key={`roll-${game.turn}`} onRoll={roll} />}
        {game.phase === 'question' && question && rolling && (
          <CategoryDie
            key={`die-${question.id}`}
            category={game.current!.category}
            skin={skin}
            onDone={() => setRolling(false)}
          />
        )}
        {game.phase === 'question' && question && !rolling && (
          <QuestionPanel
            key={question.id}
            game={game}
            question={question}
            skin={skin}
            dispatch={dispatch}
          />
        )}
        {game.phase === 'result' && question && (
          <CoopResultPanel
            key={`result-${question.id}`}
            game={game}
            bank={bank}
            question={question}
            skin={skin}
            dispatch={dispatch}
          />
        )}
      </main>
    </div>
  );
}
