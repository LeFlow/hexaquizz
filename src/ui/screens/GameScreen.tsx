import { useState } from 'preact/hooks';
import type { GameAction, GameState, QuestionBank } from '../../engine';
import { activePlayer, currentQuestion } from '../../engine';
import { t } from '../../i18n/fr';
import { CategoryDie } from '../components/CategoryDie';
import { CategoryLegend } from '../components/CategoryLegend';
import { QuestionPanel } from '../components/QuestionPanel';
import { ResultPanel } from '../components/ResultPanel';
import { Scoreboard } from '../components/Scoreboard';
import { ThemeBar } from '../components/ThemeBar';
import { TurnIntro } from '../components/TurnIntro';
import { ChoosePanel, RollPanel } from '../components/TurnPanels';
import type { Skin } from '../skin';
import { Pawn } from '../components/Pawn';

interface Props {
  game: GameState;
  bank: QuestionBank;
  skin: Skin;
  dispatch: (action: GameAction) => void;
  onQuit: () => void;
}

export function GameScreen({ game, bank, skin, dispatch, onQuit }: Props) {
  const [confirmQuit, setConfirmQuit] = useState(false);
  /** Dernier tour dont l'écran de transition a été validé. */
  const [introDoneTurn, setIntroDoneTurn] = useState(0);
  /** Vrai entre le clic sur « Lancer le dé » et la fin de l'animation. */
  const [rolling, setRolling] = useState(false);
  /** Légende des jetons affichée ou non. */
  const [showLegend, setShowLegend] = useState(false);

  const player = activePlayer(game);
  const question = currentQuestion(game, bank);
  const panelProps = { game, bank, skin, dispatch };
  const showIntro =
    game.phase === 'roll' && game.questionsThisTurn === 0 && introDoneTurn !== game.turn;

  const quitControls = confirmQuit ? (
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
  );

  return (
    <div class="game" style={{ '--player': player.color }}>
      {/* Cadre lumineux aux couleurs du joueur actif. */}
      <div class="player-frame" aria-hidden="true" />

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
          {quitControls}
        </ThemeBar>
        {showLegend && <CategoryLegend skin={skin} id="game-legend" />}
        <Scoreboard game={game} skin={skin} />
      </header>

      <main class="game__main">
        {showIntro ? (
          <TurnIntro
            key={`intro-${game.turn}`}
            player={player}
            tokensToWin={game.config.tokensToWin}
            skin={skin}
            onGo={() => setIntroDoneTurn(game.turn)}
          />
        ) : (
          <>
            <div class="turn-banner">
              <Pawn color={player.color} size={30} />
              <span>{t.game.turnOf(player.name)}</span>
            </div>

            {/* La clé force un nouveau panneau (et le focus) à chaque étape. */}
            {game.phase === 'roll' && (
              <RollPanel
                key={`roll-${game.turn}-${game.askedIds.length}`}
                onRoll={() => {
                  setRolling(true);
                  dispatch({ type: 'ROLL' });
                }}
              />
            )}
            {game.phase === 'choose' && (
              <ChoosePanel key={`choose-${game.askedIds.length}`} {...panelProps} />
            )}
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
                turnLabel={t.game.questionNumber(
                  game.questionsThisTurn,
                  game.config.maxQuestionsPerTurn,
                )}
                skin={skin}
                dispatch={dispatch}
              />
            )}
            {game.phase === 'result' && question && (
              <ResultPanel key={`result-${question.id}`} {...panelProps} question={question} />
            )}
          </>
        )}
      </main>
    </div>
  );
}
