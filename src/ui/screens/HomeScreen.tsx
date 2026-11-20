import { t } from '../../i18n/fr';
import { Logo } from '../components/Logo';

interface Props {
  onNewGame: () => void;
  onRules: () => void;
}

export function HomeScreen({ onNewGame, onRules }: Props) {
  return (
    <main class="screen screen--center">
      <Logo />
      <p class="tagline">{t.home.tagline}</p>
      <nav class="stack" aria-label={t.home.menu}>
        <button class="btn btn--primary" type="button" onClick={onNewGame}>
          {t.home.newGame}
        </button>
        <button class="btn" type="button" onClick={onRules}>
          {t.home.rules}
        </button>
      </nav>
      <p class="muted small">{t.home.version}</p>
    </main>
  );
}
