import { CATEGORY_IDS } from '../../content/categories';
import type { GameState } from '../../engine';
import { ranking } from '../../engine';
import { t } from '../../i18n/fr';
import { Confetti } from '../components/Confetti';
import { Scoreboard } from '../components/Scoreboard';
import { Shape } from '../components/Shape';
import { ThemeBar } from '../components/ThemeBar';
import { TokenIcon } from '../components/TokenIcon';
import { useAutoFocus } from '../hooks';
import type { Skin } from '../skin';

/**
 * Position des 6 jetons en arc sur le bandeau de victoire (en % de sa largeur et hauteur),
 * dans l'ordre des catégories. Pour le MCU : Âme, Espace, Pouvoir, Réalité, Temps, Esprit
 * → orange, bleu, violet, rouge, vert, jaune, répartis de gauche à droite.
 */
const ARC: [number, number][] = [
  [54.4, 38], // personnages
  [31.2, 62], // lieux
  [45.6, 38], // objets
  [37.5, 47], // intrigue
  [62.5, 47], // chronologie
  [68.8, 62], // enigmes
];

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
          {skin.images.victory && (
            // Bandeau de victoire : l'illustration + les jetons du thème en arc par-dessus
            // (gagnés par le vainqueur = lumineux, les autres estompés).
            <div class="end__banner" aria-hidden="true">
              <img class="end__image" src={skin.images.victory} alt="" />
              {CATEGORY_IDS.map((c, i) => (
                <span
                  key={c}
                  class="end__arc-token"
                  style={{ left: `${ARC[i]![0]}%`, top: `${ARC[i]![1]}%` }}
                >
                  <TokenIcon
                    skin={skin}
                    category={c}
                    size={52}
                    owned={winner.tokens.includes(c)}
                    class="end__token"
                  />
                </span>
              ))}
            </div>
          )}
          <div class="end__trophy" aria-hidden="true">
            <Shape shape={winner.pawn} color={winner.color} size={96} />
            {/* Sans bandeau, les jetons du vainqueur s'affichent sous son pion. */}
            {!skin.images.victory && (
              <span class="end__tokens">
                {winner.tokens.map((c) => (
                  <TokenIcon key={c} skin={skin} category={c} size={44} class="end__token" />
                ))}
              </span>
            )}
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
