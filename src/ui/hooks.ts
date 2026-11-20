import { useEffect, useRef } from 'preact/hooks';

/**
 * Accessibilité : place le focus sur l'élément (souvent un titre avec tabIndex=-1)
 * au montage, pour que lecteurs d'écran et clavier suivent le changement d'écran.
 */
export function useAutoFocus<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    ref.current?.focus();
  }, []);
  return ref;
}

/** L'utilisateur a-t-il demandé de réduire les animations ? */
export function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/** Durée d'une animation, réduite à presque rien si l'utilisateur le demande. */
export function motionMs(ms: number): number {
  return prefersReducedMotion() ? Math.min(ms, 150) : ms;
}
