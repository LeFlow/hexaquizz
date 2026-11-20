import type { CoopState } from '../../engine';
import { coopStats } from '../../engine';
import { t } from '../../i18n/fr';
import { AntagonistTrack } from '../components/AntagonistTrack';
import { useState } from 'preact/hooks';
import { Confetti } from '../components/Confetti';
import { DefeatSnap } from '../components/DefeatSnap';
import { TeamTokens } from '../components/TeamTokens';
import { ThemeBar } from '../components/ThemeBar';
import { prefersReducedMotion, useAutoFocus } from '../hooks';
import type { Skin } from '../skin';

interface Props {
  game: CoopState;
  skin: Skin;
  onPlayAgain: () => void;
  onHome: () => void;
}

/** Fin de partie coopérative : victoire, défaite ou épuisement, avec un bilan bienveillant. */
export function CoopEndScreen(props: Props) {
  // En cas de défaite, l'interface de l'équipe tombe d'abord en poussière.
  const [snapping, setSnapping] = useState(
    () => props.game.outcome === 'defeat' && !prefersReducedMotion(),
  );
  if (snapping) {
    return <DefeatSnap game={props.game} skin={props.skin} onDone={() => setSnapping(false)} />;
  }
  return <CoopEnd {...props} />;
}

function CoopEnd({ game, skin, onPlayAgain, onHome }: Props) {
  const titleRef = useAutoFocus<HTMLHeadingElement>();
  const stats = coopStats(game);
  const { antagonist, victoryMessage, defeatMessage } = skin.coop;
  const colors = Object.values(skin.categories).map((c) => c.color);
  const catName = (c: keyof Skin['categories']) => skin.categories[c].name;

  const title =
    game.outcome === 'victory'
      ? t.coop.victoryTitle
      : game.outcome === 'defeat'
        ? t.coop.defeatTitle(antagonist.name)
        : t.coop.exhaustedTitle;
  const message =
    game.outcome === 'victory'
      ? victoryMessage
      : game.outcome === 'defeat'
        ? defeatMessage
        : t.coop.exhaustedText;

  return (
    <main class={`screen end end--${game.outcome ?? 'exhausted'}`}>
      <ThemeBar skin={skin} />
      {game.outcome === 'victory' && <Confetti colors={colors} />}
      {game.outcome === 'victory' && skin.images.victory && (
        <img class="end__image end__image--solo" src={skin.images.victory} alt="" />
      )}
      <div class="end__antagonist" aria-hidden="true">
        {antagonist.icon}
      </div>
      <h1 ref={titleRef} tabIndex={-1}>
        {title}
      </h1>
      <p class="end__subtitle">{message}</p>

      <TeamTokens game={game} skin={skin} />
      <AntagonistTrack game={game} skin={skin} final />

      <section class="card">
        <h2>{t.coop.statsTitle}</h2>
        <ul class="coop-stats">
          <li>{t.coop.statAnswered(stats.answered)}</li>
          <li>{t.coop.statRate(Math.round(stats.successRate * 100))}</li>
          <li>{t.coop.statStreak(stats.bestStreak)}</li>
          {stats.strongest && <li>{t.coop.statStrongest(catName(stats.strongest))}</li>}
          {stats.weakest && <li>{t.coop.statWeakest(catName(stats.weakest))}</li>}
          {game.players.length > 1 && stats.topSpokespeople.length > 0 && (
            <li>{t.coop.statMention(stats.topSpokespeople.map((p) => p.name).join(' et '))}</li>
          )}
          <li>{t.coop.statFinalTrack(game.threat, game.config.trackLength)}</li>
        </ul>
      </section>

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
