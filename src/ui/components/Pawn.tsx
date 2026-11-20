import { useId } from 'preact/hooks';

/**
 * Pion d'un joueur : médaillon bombé (dégradé, liseré, reflet) à sa couleur,
 * avec son symbole gravé en blanc au centre. Le symbole distingue les joueurs
 * sans dépendre de la seule couleur. Visuel original, purement décoratif.
 */

/** Symboles (dessinés dans un carré 0..100, centrés). */
const EMBLEMS: Record<string, string> = {
  cercle: 'M50 22a28 28 0 1 0 0.01 0Zm0 12a16 16 0 1 1-0.01 0Z',
  carre: 'M26 26h48v48H26Z',
  triangle: 'M50 20L80 74H20Z',
  losange: 'M50 16L80 50L50 84L20 50Z',
  etoile: 'M50 14l9 21 22 2-17 15 5 22-19-12-19 12 5-22-17-15 22-2Z',
  hexagone: 'M50 18l28 16v32L50 82 22 66V34Z',
};

/** Mélange une couleur #RRGGBB avec du blanc (amount > 0) ou du noir (amount < 0). */
export function shade(hex: string, amount: number): string {
  const n = parseInt(hex.slice(1), 16);
  const target = amount > 0 ? 255 : 0;
  const k = Math.abs(amount);
  const channel = (c: number) => Math.round(c + (target - c) * k);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(channel);
  return `#${((1 << 24) | (r! << 16) | (g! << 8) | b!).toString(16).slice(1)}`;
}

interface Props {
  pawn: string;
  color: string;
  size?: number;
  class?: string;
}

export function Pawn({ pawn, color, size = 28, class: className }: Props) {
  const id = useId();
  const body = `pawn-body-${id}`;
  const shine = `pawn-shine-${id}`;
  const emblem = EMBLEMS[pawn] ?? EMBLEMS.cercle!;

  return (
    <svg
      class={`pawn${className ? ` ${className}` : ''}`}
      width={size}
      height={size}
      viewBox="0 0 100 100"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <radialGradient id={body} cx="35%" cy="30%" r="75%">
          <stop offset="0" stop-color={shade(color, 0.45)} />
          <stop offset="0.55" stop-color={color} />
          <stop offset="1" stop-color={shade(color, -0.45)} />
        </radialGradient>
        <linearGradient id={shine} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#fff" stop-opacity="0.55" />
          <stop offset="1" stop-color="#fff" stop-opacity="0" />
        </linearGradient>
      </defs>
      {/* Bord extérieur sombre, puis corps bombé */}
      <circle cx="50" cy="50" r="48" fill={shade(color, -0.6)} />
      <circle cx="50" cy="50" r="44" fill={`url(#${body})`} />
      {/* Liseré intérieur */}
      <circle
        cx="50"
        cy="50"
        r="36"
        fill="none"
        stroke="#fff"
        stroke-opacity="0.35"
        stroke-width="2"
      />
      {/* Symbole gravé : ombre portée puis symbole blanc */}
      <g transform="translate(50 50) scale(0.74) translate(-50 -50)">
        <path
          d={emblem}
          fill={shade(color, -0.55)}
          fill-rule="evenodd"
          transform="translate(0 4)"
        />
        <path d={emblem} fill="#fff" fill-rule="evenodd" />
      </g>
      {/* Reflet en haut */}
      <ellipse cx="42" cy="26" rx="26" ry="13" fill={`url(#${shine})`} />
    </svg>
  );
}
