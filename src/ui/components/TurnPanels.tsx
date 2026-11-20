/** Panneaux « lancer le dé » et « choisir la catégorie ». */
import type { CategoryId } from '../../content/categories';
import type { GameAction, GameState, QuestionBank } from '../../engine';
import { activePlayer, availableCategories } from '../../engine';
import { t } from '../../i18n/fr';
import { useAutoFocus } from '../hooks';
import type { Skin } from '../skin';
import { CategoryBadge } from './CategoryBadge';
import { Shape } from './Shape';

interface PanelProps {
  game: GameState;
  bank: QuestionBank;
  skin: Skin;
  dispatch: (action: GameAction) => void;
}

export function RollPanel({ game, dispatch }: PanelProps) {
  const player = activePlayer(game);
  const titleRef = useAutoFocus<HTMLHeadingElement>();
  return (
    <section class="panel panel--center">
      <h2 ref={titleRef} tabIndex={-1} class="turn-title">
        <Shape shape={player.pawn} color={player.color} size={28} />
        {t.game.turnOf(player.name)}
      </h2>
      <p class="muted">{t.game.rollHint}</p>
      <button
        class="btn btn--primary btn--big"
        type="button"
        onClick={() => dispatch({ type: 'ROLL' })}
      >
        <span aria-hidden="true">🎲 </span>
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
      <p class="muted">{t.game.chooseHint(skin.vocabulary.token)}</p>
      <div class="category-grid">
        {sorted.map((c) => {
          const owned = player.tokens.includes(c);
          return (
            <button key={c} type="button" class="btn category-choice" onClick={() => choose(c)}>
              <CategoryBadge skin={skin.categories[c]} />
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
