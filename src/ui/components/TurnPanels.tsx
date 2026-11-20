/** Panneaux « lancer le dé » et « choisir la catégorie ». */
import type { CategoryId } from '../../content/categories';
import type { GameAction, GameState, QuestionBank } from '../../engine';
import { activePlayer, availableCategories } from '../../engine';
import { t } from '../../i18n/fr';
import { useAutoFocus } from '../hooks';
import type { Skin } from '../skin';
import { CategoryBadge } from './CategoryBadge';

interface PanelProps {
  game: GameState;
  bank: QuestionBank;
  skin: Skin;
  dispatch: (action: GameAction) => void;
}

export function RollPanel({ onRoll }: { onRoll: () => void }) {
  const titleRef = useAutoFocus<HTMLHeadingElement>();
  return (
    <section class="panel panel--center">
      <div class="die-idle" aria-hidden="true">
        🎲
      </div>
      <h2 ref={titleRef} tabIndex={-1} class="turn-title">
        {t.game.rollTitle}
      </h2>
      <p class="muted">{t.game.rollHint}</p>
      <button class="btn btn--primary btn--big" type="button" onClick={onRoll}>
        {t.game.roll}
      </button>
    </section>
  );
}

export function ChoosePanel({ game, bank, skin, dispatch }: PanelProps) {
  const player = activePlayer(game);
  const titleRef = useAutoFocus<HTMLHeadingElement>();
  const available = availableCategories(bank, game.askedIds);
  // Les catégories manquantes d'abord.
  const sorted = [...available].sort(
    (a, b) => Number(player.tokens.includes(a)) - Number(player.tokens.includes(b)),
  );
  const choose = (category: CategoryId) => dispatch({ type: 'CHOOSE_CATEGORY', category });

  return (
    <section class="panel">
      <h2 ref={titleRef} tabIndex={-1}>
        {t.game.chooseTitle}
      </h2>
      <p class="muted">{t.game.chooseHint(skin.vocabulary)}</p>
      <div class="category-grid">
        {sorted.map((c) => {
          const owned = player.tokens.includes(c);
          return (
            <button key={c} type="button" class="btn category-choice" onClick={() => choose(c)}>
              <CategoryBadge skin={skin.categories[c]} token={skin.images.tokens[c]} />
              <span class={`tag${owned ? '' : ' tag--accent'}`}>
                {owned ? t.game.owned : t.game.toWin}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
