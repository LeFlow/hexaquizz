import { t } from '../../i18n/fr';
import { Logo } from '../components/Logo';

interface Props {
  onNewGame: () => void;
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
        <button class={onResume ? 'btn' : 'btn btn--primary'} type="button" onClick={onNewGame}>
          {t.home.newGame}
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
