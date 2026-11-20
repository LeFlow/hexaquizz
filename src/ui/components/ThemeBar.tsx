import type { ComponentChildren } from 'preact';
import { GAME } from '../../config';
import { t } from '../../i18n/fr';
import type { Skin } from '../skin';

/** Bandeau permanent : nom du jeu + thème en cours (emblème + nom). */
export function ThemeBar({ skin, children }: { skin: Skin; children?: ComponentChildren }) {
  return (
    <div class="theme-bar">
      <span class="theme-bar__game">{GAME.name}</span>
      <span class="theme-bar__theme" aria-label={`${t.themeBar.label} : ${skin.label}`}>
        <span class="theme-bar__emblem" aria-hidden="true">
          {skin.emblem}
        </span>
        <span aria-hidden="true">{skin.label}</span>
      </span>
      {children && <span class="theme-bar__actions">{children}</span>}
    </div>
  );
}
