import { useId } from 'preact/hooks';

/**
 * Pion d'un joueur : silhouette « utilisateur » (tête + épaules) à sa couleur,
 * avec dégradé, bord sombre et reflets. Le nom du joueur est toujours affiché à côté :
 * on n'identifie jamais un joueur par la seule couleur. Visuel original, décoratif.
 */

/** Silhouette dans un carré 0..100 : tête ronde et épaules arrondies. */
const HEAD = { cx: 50, cy: 30, r: 19 };
const BODY = 'M14 94 C14 68 30 56 50 56 C70 56 86 68 86 94 Q86 97 83 97 H17 Q14 97 14 94 Z';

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
  color: string;
  size?: number;
  class?: string;
}

export function Pawn({ color, size = 28, class: className }: Props) {
  const id = useId();
  const fill = `pawn-fill-${id}`;
  const shine = `pawn-shine-${id}`;
  const edge = shade(color, -0.6);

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
        <radialGradient id={fill} cx="38%" cy="28%" r="80%">
          <stop offset="0" stop-color={shade(color, 0.5)} />
          <stop offset="0.5" stop-color={color} />
          <stop offset="1" stop-color={shade(color, -0.45)} />
        </radialGradient>
        <linearGradient id={shine} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#fff" stop-opacity="0.6" />
          <stop offset="1" stop-color="#fff" stop-opacity="0" />
        </linearGradient>
      </defs>
      {/* Épaules puis tête, remplies du dégradé et cernées d'un bord sombre */}
      <path
        d={BODY}
        fill={`url(#${fill})`}
        stroke={edge}
        stroke-width="4"
        stroke-linejoin="round"
      />
      <circle
        cx={HEAD.cx}
        cy={HEAD.cy}
        r={HEAD.r}
        fill={`url(#${fill})`}
        stroke={edge}
        stroke-width="4"
      />
      {/* Reflets */}
      <ellipse cx="44" cy="22" rx="10" ry="6" fill={`url(#${shine})`} />
      <path
        d="M26 74 C30 64 38 60 48 60"
        fill="none"
        stroke="#fff"
        stroke-opacity="0.35"
        stroke-width="4"
        stroke-linecap="round"
      />
    </svg>
  );
}
