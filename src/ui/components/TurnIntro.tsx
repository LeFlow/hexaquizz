import type { PlayerState } from '../../engine';
import { t } from '../../i18n/fr';
import { useAutoFocus } from '../hooks';
import type { Skin } from '../skin';
import { Shape } from './Shape';

interface Props {
  player: PlayerState;
  tokensToWin: number;
  skin: Skin;
  onGo: () => void;
}

/** Écran de transition entre deux joueurs : impossible de rater qui joue. */
export function TurnIntro({ player, tokensToWin, skin, onGo }: Props) {
  const titleRef = useAutoFocus<HTMLHeadingElement>();
  return (
    <section class="turn-intro" style={{ '--player': player.color }}>
      <div class="turn-intro__pawn" aria-hidden="true">
        <Shape shape={player.pawn} color={player.color} size={110} />
      </div>
      <h2 ref={titleRef} tabIndex={-1} class="turn-intro__title">
        {t.game.turnOf(player.name)}
      </h2>
      <p class="turn-intro__hint">{t.turnIntro.pass(player.name)}</p>
      <p class="muted">
        {t.turnIntro.progress(player.tokens.length, tokensToWin, skin.vocabulary.tokens)}
      </p>
      <button class="btn btn--primary btn--big" type="button" onClick={onGo}>
        {t.turnIntro.go}
      </button>
    </section>
  );
}
