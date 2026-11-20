import { useEffect, useRef, useState } from 'preact/hooks';
import { t } from '../../i18n/fr';

interface Props {
  seconds: number;
  /** Le chrono s'arrête quand running passe à false (ex. réponse révélée). */
  running: boolean;
  onExpire: () => void;
}

/** Compte à rebours. Appelle onExpire une seule fois à zéro. */
export function Timer({ seconds, running, onExpire }: Props) {
  const [remaining, setRemaining] = useState(seconds);
  const expired = useRef(false);
  const onExpireRef = useRef(onExpire);
  onExpireRef.current = onExpire;

  useEffect(() => {
    if (!running) return;
    const end = Date.now() + remaining * 1000;
    const id = setInterval(() => {
      const left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      setRemaining(left);
      if (left === 0 && !expired.current) {
        expired.current = true;
        clearInterval(id);
        onExpireRef.current();
      }
    }, 200);
    return () => clearInterval(id);
    // Volontairement : on ne relance l'intervalle que quand `running` change.
  }, [running]);

  const ratio = remaining / seconds;
  return (
    <div
      class={`timer${remaining <= 5 ? ' timer--urgent' : ''}`}
      role="timer"
      aria-label={t.question.timerLabel}
    >
      <div class="timer__bar" style={{ transform: `scaleX(${ratio})` }} aria-hidden="true" />
      <span class="timer__text">{t.question.timeLeft(remaining)}</span>
    </div>
  );
}
