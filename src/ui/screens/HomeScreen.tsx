import type { GameModeId } from '../../engine';
import { t } from '../../i18n/fr';
import { Logo } from '../components/Logo';

interface Props {
  /** Nouvelle partie dans le mode choisi (modifiable ensuite sur l'écran de réglages). */
  onNewGame: (mode: GameModeId) => void;
  onRules: () => void;
  /** Présent s'il existe une partie sauvegardée. */
  onResume?: () => void;
  resumeInfo?: string;
}

export function HomeScreen({ onNewGame, onRules, onResume, resumeInfo }: Props) {
  return (
    <main class="screen screen--center">
      <Logo />
      <p class="tagline">{t.home.tagline}</p>
      <nav class="stack" aria-label={t.home.menu}>
        {onResume && (
          <div class="resume">
            <button class="btn btn--primary" type="button" onClick={onResume}>
              {t.home.resume}
            </button>
            {resumeInfo && <p class="muted small">{resumeInfo}</p>}
          </div>
        )}
        <button
          class={`btn btn--mode${onResume ? '' : ' btn--primary'}`}
          type="button"
          onClick={() => onNewGame('competitive')}
        >
          <span>
            <span aria-hidden="true">🏆 </span>
            {t.home.newGame}
          </span>
          <span class="btn__hint">{t.home.newGameHint}</span>
        </button>
        <button class="btn btn--mode" type="button" onClick={() => onNewGame('coop')}>
          <span>
            <span aria-hidden="true">🤝 </span>
            {t.home.coopGame}
          </span>
          <span class="btn__hint">{t.home.coopGameHint}</span>
        </button>
        {onResume && <p class="muted small">{t.home.newGameWarning}</p>}
        <button class="btn" type="button" onClick={onRules}>
          {t.home.rules}
        </button>
      </nav>
      <p class="muted small">{t.home.version}</p>
    </main>
  );
}
