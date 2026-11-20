import type { GameState } from '../../engine';
import { ranking } from '../../engine';
import { t } from '../../i18n/fr';
import { Confetti } from '../components/Confetti';
import { Scoreboard } from '../components/Scoreboard';
import { Shape } from '../components/Shape';
import { ThemeBar } from '../components/ThemeBar';
import { useAutoFocus } from '../hooks';
import type { Skin } from '../skin';

interface Props {
  game: GameState;
  skin: Skin;
  onPlayAgain: () => void;
  onHome: () => void;
}

export function EndScreen({ game, skin, onPlayAgain, onHome }: Props) {
  const titleRef = useAutoFocus<HTMLHeadingElement>();
  const winner = game.players.find((p) => p.id === game.winnerId);
  const colors = Object.values(skin.categories).map((c) => c.color);

  return (
    <main class="screen end">
      <ThemeBar skin={skin} />
      {winner ? (
        <>
          <Confetti colors={[...colors, winner.color]} />
          {skin.images.victory && <img class="end__image" src={skin.images.victory} alt="" />}
          <div class="end__trophy" aria-hidden="true">
            <Shape shape={winner.pawn} color={winner.color} size={96} />
            <span class="end__tokens">
              {winner.tokens.map((c) => (
                <Shape
                  key={c}
                  shape={skin.tokenShape}
                  color={skin.categories[c].color}
                  size={34}
                  class="end__token"
                />
              ))}
            </span>
          </div>
          <h1 ref={titleRef} tabIndex={-1}>
            {t.end.victoryTitle(winner.name)}
          </h1>
          <p class="end__subtitle">{skin.vocabulary.winTitle}</p>
        </>
      ) : (
        <>
          <h1 ref={titleRef} tabIndex={-1}>
            {t.end.exhaustedTitle}
          </h1>
          <p>{t.end.exhaustedText}</p>
        </>
      )}

      <section class="card">
        <h2>{t.end.rankingTitle}</h2>
        <ol class="ranking">
          {ranking(game).map(({ player, rank }) => (
            <li key={player.id} class="ranking__row">
              <span class="ranking__rank">{t.end.rankLine(rank)}</span>
              <Shape shape={player.pawn} color={player.color} size={24} />
              <span class="ranking__name">{player.name}</span>
              <span class="muted small">
                {t.game.tokensCount(
                  player.tokens.length,
                  game.config.tokensToWin,
                  skin.vocabulary.tokens,
                )}
                {' · '}
                {t.end.stats(player.stats.correct, player.stats.asked)}
              </span>
            </li>
          ))}
        </ol>
      </section>

      <Scoreboard game={game} skin={skin} />

      <div class="actions">
        <button class="btn" type="button" onClick={onHome}>
          {t.end.home}
        </button>
        <button class="btn btn--primary" type="button" onClick={onPlayAgain}>
          {t.end.playAgain}
        </button>
      </div>
    </main>
  );
}
