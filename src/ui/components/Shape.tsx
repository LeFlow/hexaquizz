/** Formes géométriques originales (pions et jetons), dessinées en SVG. */

const PATHS: Record<string, string> = {
  cercle: 'M50 6a44 44 0 1 0 0.01 0Z',
  carre: 'M10 10h80v80H10Z',
  triangle: 'M50 6L94 90H6Z',
  losange: 'M50 4L94 50L50 96L6 50Z',
  etoile: 'M50 4l13 29 32 3-24 21 7 31-28-16-28 16 7-31-24-21 32-3Z',
  hexagone: 'M50 4l40 23v46L50 96 10 73V27Z',
  gemme: 'M28 8h44l22 26-44 58L6 34Z',
};

/** Facettes décoratives de la gemme. */
const GEM_FACETS = 'M6 34h88M28 8l-6 26 28 58 28-58-6-26M22 34L50 8l28 26';

interface Props {
  shape: string;
  color: string;
  /** Plein (possédé) ou contour (manquant). */
  filled?: boolean;
  size?: number;
  class?: string;
}

export function Shape({ shape, color, filled = true, size = 24, class: className }: Props) {
  const d = PATHS[shape] ?? PATHS.cercle!;
  return (
    <svg
      class={className}
      width={size}
      height={size}
      viewBox="0 0 100 100"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d={d}
        fill={filled ? color : 'transparent'}
        stroke={color}
        stroke-width={filled ? 4 : 6}
        stroke-dasharray={filled ? undefined : '10 8'}
        stroke-linejoin="round"
      />
      {shape === 'gemme' && filled && (
        <path d={GEM_FACETS} fill="none" stroke="rgba(255,255,255,0.45)" stroke-width="3" />
      )}
    </svg>
  );
}

export const PAWN_SHAPES = ['cercle', 'carre', 'triangle', 'losange', 'etoile', 'hexagone'];
