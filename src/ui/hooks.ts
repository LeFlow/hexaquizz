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
