import { useMemo } from 'preact/hooks';
import { prefersReducedMotion } from '../hooks';

/** Pluie de confettis en CSS (désactivée si l'utilisateur réduit les animations). */
export function Confetti({ colors, count = 60 }: { colors: string[]; count?: number }) {
  const pieces = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        left: Math.random() * 100,
        delay: Math.random() * 1.5,
        duration: 2.5 + Math.random() * 2,
        rotate: Math.random() * 360,
        color: colors[i % colors.length],
        round: i % 3 === 0,
      })),
    [colors, count],
  );
  if (prefersReducedMotion()) return null;
  return (
    <div class="confetti" aria-hidden="true">
      {pieces.map((p, i) => (
        <span
          key={i}
          class={`confetti__piece${p.round ? ' confetti__piece--round' : ''}`}
          style={{
            left: `${p.left}%`,
            background: p.color,
            animationDelay: `${p.delay}s`,
            animationDuration: `${p.duration}s`,
            transform: `rotate(${p.rotate}deg)`,
          }}
        />
      ))}
    </div>
  );
}
