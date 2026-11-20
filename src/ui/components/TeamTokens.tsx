import { CATEGORY_IDS } from '../../content/categories';
import type { CoopState } from '../../engine';
import { t } from '../../i18n/fr';
import { categoryTooltip } from './CategoryLegend';
import type { Skin } from '../skin';
import { TokenIcon } from './TokenIcon';

/** Les 6 catégories de l'équipe : validées (lumineuses) ou encore à gagner (estompées). */
export function TeamTokens({ game, skin }: { game: CoopState; skin: Skin }) {
  const { tokens: toks, feminine = false } = skin.vocabulary;
  const lastWon =
    game.phase === 'result' && game.lastResult?.tokenWon ? game.lastResult.tokenWon : null;
  const owned = game.team.tokens.map((c) => skin.categories[c].name).join(', ');

  return (
    <section class="team-tokens" aria-label={t.coop.teamTokens(toks)}>
      <h2 class="team-tokens__title">
        {t.coop.teamTokens(toks)} <span class="muted small">({game.team.tokens.length} / 6)</span>
      </h2>
      <p class="sr-only">{t.coop.teamSummary(game.team.tokens.length, toks, owned)}</p>
      <ul class="team-tokens__list" aria-hidden="true">
        {CATEGORY_IDS.map((c) => {
          const has = game.team.tokens.includes(c);
          const cat = skin.categories[c];
          const progress = game.team.progress[c];
          return (
            <li
              key={c}
              class={`team-token${has ? ' team-token--owned' : ''}${lastWon === c ? ' token--new' : ''}`}
              style={{ '--c': cat.color }}
              title={categoryTooltip(cat.name, cat.description)}
            >
              <TokenIcon skin={skin} category={c} owned={has} size={40} />
              <span class="team-token__text">
                <span class="team-token__name">{cat.name}</span>
                <span class="team-token__status">
                  {has ? `✓ ${t.coop.tokenOwned(feminine)}` : t.coop.tokenMissing}
                  {!has && progress
                    ? ` · ${t.game.progress(progress, game.config.answersPerToken)}`
                    : ''}
                </span>
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
