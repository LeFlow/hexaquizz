import { useEffect, useRef } from 'preact/hooks';
import { t } from '../../i18n/fr';

interface Props {
  onBack: () => void;
}

export function RulesScreen({ onBack }: Props) {
  const titleRef = useRef<HTMLHeadingElement>(null);
  // Accessibilité : on place le focus sur le titre à l'ouverture de l'écran.
  useEffect(() => titleRef.current?.focus(), []);

  return (
    <main class="screen screen--narrow">
      <h1 ref={titleRef} tabIndex={-1}>
        {t.rules.title}
      </h1>
      <h2>{t.rules.competitiveTitle}</h2>
      <p>{t.rules.intro}</p>
      <ol class="rules-list">
        {t.rules.steps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
      <h2>{t.rules.coopTitle}</h2>
      <p>{t.rules.coopIntro}</p>
      <ol class="rules-list">
        {t.rules.coopSteps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
      <p>{t.rules.openQuestions}</p>
      <button class="btn" type="button" onClick={onBack}>
        {t.common.back}
      </button>
    </main>
  );
}
