import { t } from '../../i18n/fr';
import { Logo } from '../components/Logo';

interface Props {
  onRules: () => void;
}

export function HomeScreen({ onRules }: Props) {
  return (
    <main class="screen screen--center">
      <Logo />
      <p class="tagline">{t.home.tagline}</p>
      <nav class="stack" aria-label="Menu principal">
        <button class="btn btn--primary" type="button" disabled title={t.common.comingSoon}>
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
