import { CATEGORY_IDS } from '../../content/categories';
import type { GameState, PlayerState } from '../../engine';
import { t } from '../../i18n/fr';
import type { Skin } from '../skin';
import { Shape } from './Shape';
import { categoryTooltip } from './CategoryLegend';
import { TokenIcon } from './TokenIcon';

interface Props {
  game: GameState;
  skin: Skin;
}

/** Tableau des joueurs : pion, nom, jetons gagnés (forme + icône + nom accessible). */
export function Scoreboard({ game, skin }: Props) {
  return (
    <section class="scoreboard" aria-label={t.game.scoreboard}>
      <ul class="scoreboard__list">
        {game.players.map((player, index) => (
          <PlayerCard
            key={player.id}
            player={player}
            active={index === game.currentPlayer && game.phase !== 'finished'}
            game={game}
            skin={skin}
          />
        ))}
      </ul>
    </section>
  );
}

function PlayerCard({
  player,
  active,
  game,
  skin,
}: {
  player: PlayerState;
  active: boolean;
  game: GameState;
  skin: Skin;
}) {
  const { tokens: toks } = skin.vocabulary;
  const total = game.config.tokensToWin;
  const owned = player.tokens.map((c) => skin.categories[c].name).join(', ');

  return (
    <li
      class={`player-card${active ? ' player-card--active' : ''}`}
      style={{ '--player': player.color }}
      aria-current={active ? 'true' : undefined}
    >
      <div class="player-card__head">
        <Shape shape={player.pawn} color={player.color} size={22} />
        <span class="player-card__name">{player.name}</span>
        {active && <span class="player-card__turn">{t.game.yourTurn}</span>}
        <span class="player-card__count" aria-hidden="true">
          {t.game.tokensCount(player.tokens.length, total, toks)}
        </span>
      </div>
      <p class="sr-only">
        {t.game.playerSummary(player.name, player.tokens.length, total, toks, owned)}
      </p>
      <ul class="token-row" aria-hidden="true">
        {CATEGORY_IDS.map((c) => {
          const has = player.tokens.includes(c);
          const isNew =
            game.phase === 'result' &&
            game.lastResult?.playerId === player.id &&
            game.lastResult.tokenWon === c;
          const progress = player.progress[c];
          const cat = skin.categories[c];
          return (
            <li
              key={c}
              class={`token${has ? ' token--owned' : ''}${isNew ? ' token--new' : ''}`}
              style={{ '--c': cat.color }}
              title={categoryTooltip(cat.name, cat.description)}
            >
              <TokenIcon skin={skin} category={c} owned={has} size={30} />
              {/* Avec une image de jeton, l'emoji ferait doublon. */}
              {!skin.images.tokens[c] && <span class="token__icon">{cat.icon}</span>}
              {!has && progress ? (
                <span class="token__progress">
                  {t.game.progress(progress, game.config.answersPerToken)}
                </span>
              ) : null}
            </li>
          );
        })}
      </ul>
    </li>
  );
}
