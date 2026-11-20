import type { CoopState } from '../../engine';
import { errorsLeft, threatStage } from '../../engine';
import { t } from '../../i18n/fr';
import type { Skin } from '../skin';

interface Props {
  game: CoopState;
  skin: Skin;
  /** Vrai juste après une erreur : petite secousse de la piste. */
  hit?: boolean;
  /** Partie terminée : on n'affiche plus les erreurs restantes ni le message d'ambiance. */
  final?: boolean;
}

/**
 * Piste de progression de l'adversaire : étapes numérotées, position actuelle, but au bout.
 * L'information ne repose jamais sur la seule couleur : numéros, icône de l'adversaire,
 * texte des erreurs restantes et rôle « progressbar » pour les lecteurs d'écran.
 */
export function AntagonistTrack({ game, skin, hit = false, final = false }: Props) {
  const { antagonist, goalIcon, goalLabel, trackLabel, stageMessages } = skin.coop;
  const total = game.config.trackLength;
  const left = errorsLeft(game);
  const stage = threatStage(game);
  const steps = Array.from({ length: total }, (_, i) => i + 1);

  return (
    <section
      class={`track track--${stage}${hit ? ' track--hit' : ''}`}
      aria-labelledby="track-title"
    >
      <div class="track__head">
        <h2 id="track-title" class="track__title">
          <span aria-hidden="true">{antagonist.icon} </span>
          {trackLabel}
        </h2>
        {!final && (
          <span class={`track__left${left <= 1 ? ' track__left--alert' : ''}`}>
            {t.coop.errorsLeft(left)}
          </span>
        )}
      </div>

      <div
        class="track__bar"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={game.threat}
        aria-valuetext={t.coop.trackValue(antagonist.name, game.threat, total, left)}
        aria-label={trackLabel}
      >
        <ol class="track__steps">
          <li
            class={`track__step track__step--start${game.threat === 0 ? ' track__step--here' : ''}`}
          >
            <span class="track__dot" aria-hidden="true">
              {game.threat === 0 ? antagonist.icon : ''}
            </span>
            <span class="track__label">{t.coop.start}</span>
          </li>
          {steps.map((n) => {
            const passed = n < game.threat;
            const here = n === game.threat;
            const isGoal = n === total;
            return (
              <li
                key={n}
                class={`track__step${passed ? ' track__step--passed' : ''}${here ? ' track__step--here' : ''}${isGoal ? ' track__step--goal' : ''}`}
              >
                <span class="track__dot" aria-hidden="true">
                  {here ? antagonist.icon : isGoal ? goalIcon : n}
                </span>
                <span class="track__label">{isGoal ? t.coop.goal(goalLabel) : n}</span>
              </li>
            );
          })}
        </ol>
      </div>

      {!final && (
        <p class="track__message" aria-live="polite">
          {stageMessages[stage]}
        </p>
      )}
    </section>
  );
}
