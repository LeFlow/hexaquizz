import { GAME } from '../../config';

/** Logo original : un hexagone et le nom du jeu (issu de la config). */
export function Logo() {
  return (
    <div class="logo">
      <svg class="logo__mark" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
        <polygon
          points="32,3 57,17.5 57,46.5 32,61 7,46.5 7,17.5"
          fill="var(--surface)"
          stroke="var(--accent)"
          stroke-width="4"
        />
        <text
          x="32"
          y="42"
          text-anchor="middle"
          font-size="28"
          font-weight="700"
          fill="var(--accent)"
        >
          ?
        </text>
      </svg>
      <h1 class="logo__name">{GAME.name}</h1>
    </div>
  );
}
