import { useState } from 'preact/hooks';
import { LIMITS } from '../../config';
import { DIFFICULTIES, type Difficulty } from '../../content/categories';
import {
  checkCoopPool,
  COOP_BALANCE,
  DEFAULT_CONFIG,
  questionsNeededPerCategory,
  trackLengthFor,
  type CoopLevel,
  type GameConfig,
  type GameModeId,
  type PlayerSetup,
  type QuestionBank,
} from '../../engine';
import { t } from '../../i18n/fr';
import { CategoryLegend } from '../components/CategoryLegend';
import { ThemeBar } from '../components/ThemeBar';
import { useAutoFocus } from '../hooks';
import type { Skin } from '../skin';
import { Pawn } from '../components/Pawn';

export const PLAYER_COLORS = Object.keys(t.playerColors);

export function defaultPlayers(count = 2): PlayerSetup[] {
  const players: PlayerSetup[] = [];
  for (let i = 0; i < count; i++) players.push(newPlayer(i, players));
  return players;
}

/** Nouveau joueur avec une couleur et un pion pas encore utilisés. */
function newPlayer(index: number, existing: PlayerSetup[]): PlayerSetup {
  const color =
    PLAYER_COLORS.find((c) => !existing.some((p) => p.color === c)) ?? PLAYER_COLORS[0]!;
  // Le pion est désormais une silhouette commune : seule la couleur se choisit.
  return { name: t.setup.defaultName(index + 1), color, pawn: 'joueur' };
}

/** Réglages de l'écran de préparation, pour les deux modes de jeu. */
export type SetupValues = Omit<GameConfig, 'themeIds'> & {
  mode: GameModeId;
  coopLevel: CoopLevel;
  /** Longueur de piste choisie en niveau « Personnalisé ». */
  coopTrack: number;
  categoryPick: 'choice' | 'random';
};

/** Longueur de piste effective pour ces réglages et cette équipe. */
export const coopTrackLength = (values: SetupValues, playerCount: number) =>
  trackLengthFor(values.coopLevel, playerCount, values.coopTrack);

interface Props {
  skin: Skin;
  /** Questions des thèmes choisis (contrôle du stock en mode coopératif). */
  bank: QuestionBank;
  initialPlayers: PlayerSetup[];
  initialConfig: SetupValues;
  error: string | null;
  /** Questions des thèmes choisis déjà vues lors des parties précédentes. */
  seenCount: number;
  totalCount: number;
  onForgetHistory: () => void;
  onStart: (players: PlayerSetup[], config: SetupValues) => void;
  onBack: () => void;
}

export function SetupScreen(props: Props) {
  const { skin, bank, error, seenCount, totalCount, onForgetHistory, onStart, onBack } = props;
  const [players, setPlayers] = useState(props.initialPlayers);
  const [config, setConfig] = useState(props.initialConfig);
  const titleRef = useAutoFocus<HTMLHeadingElement>();
  const { token: tok, tokens: toks } = skin.vocabulary;

  const updatePlayer = (index: number, patch: Partial<PlayerSetup>) =>
    setPlayers(players.map((p, i) => (i === index ? { ...p, ...patch } : p)));
  const set = <K extends keyof SetupValues>(key: K, value: SetupValues[K]) =>
    setConfig({ ...config, [key]: value });
  const coop = config.mode === 'coop';
  const minPlayers = coop ? COOP_BALANCE.players.min : LIMITS.minPlayers;
  const trackLength = coopTrackLength(config, players.length);
  const shortages = coop
    ? checkCoopPool(bank, { answersPerToken: config.answersPerToken, trackLength })
    : [];
  const enemy = skin.coop.antagonist.name;

  const toggleDifficulty = (d: Difficulty) => {
    const next = config.difficulties.includes(d)
      ? config.difficulties.filter((x) => x !== d)
      : [...config.difficulties, d].sort();
    set('difficulties', next);
  };

  const timerField = (
    <label class="field">
      <span class="field__label">{t.setup.timer}</span>
      <select
        value={config.timerSeconds ?? 0}
        onChange={(e) => {
          const v = Number(e.currentTarget.value);
          set('timerSeconds', v > 0 ? v : null);
        }}
      >
        <option value={0}>{t.setup.timerOff}</option>
        {COOP_BALANCE.timerChoices.map((n) => (
          <option key={n} value={n}>
            {t.setup.seconds(n)}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <main class="screen">
      <ThemeBar skin={skin} />
      <h1 ref={titleRef} tabIndex={-1}>
        {t.setup.title}
      </h1>

      <CategoryLegend skin={skin} />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          onStart(players, config);
        }}
      >
        <fieldset class="card">
          <legend>{t.mode.title}</legend>
          <div class="mode-list">
            {(['competitive', 'coop'] as const).map((m) => (
              <label
                key={m}
                class={`theme-card mode-card${config.mode === m ? ' theme-card--selected' : ''}`}
              >
                <input
                  class="sr-only"
                  type="radio"
                  name="mode"
                  value={m}
                  checked={config.mode === m}
                  onChange={() => set('mode', m)}
                />
                <span class="theme-card__check" aria-hidden="true">
                  {config.mode === m ? '✓' : ''}
                </span>
                <span class="theme-card__body">
                  <span class="theme-card__name">
                    <span aria-hidden="true">
                      {m === 'coop' ? skin.coop.antagonist.icon : '🏆'}{' '}
                    </span>
                    {m === 'coop' ? t.mode.coop : t.mode.competitive}
                  </span>
                  <span class="muted small">
                    {m === 'coop' ? t.mode.coopDesc(enemy) : t.mode.competitiveDesc}
                  </span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset class="card">
          <legend>{coop ? t.coop.teamTitle : t.setup.playersTitle}</legend>
          {coop && <p class="muted small">{t.coop.teamHint}</p>}
          <ol class="player-setup-list">
            {players.map((p, i) => (
              <li key={i} class="player-setup">
                <Pawn color={p.color} size={44} />
                <label class="field field--grow">
                  <span class="sr-only">{t.setup.playerName(i + 1)}</span>
                  <input
                    type="text"
                    value={p.name}
                    maxLength={20}
                    required
                    aria-label={t.setup.playerName(i + 1)}
                    onInput={(e) => updatePlayer(i, { name: e.currentTarget.value })}
                  />
                </label>
                <label class="field">
                  <span class="field__label">{t.setup.color}</span>
                  <select
                    value={p.color}
                    onChange={(e) => updatePlayer(i, { color: e.currentTarget.value })}
                  >
                    {PLAYER_COLORS.map((c) => (
                      <option key={c} value={c}>
                        {t.playerColors[c]}
                      </option>
                    ))}
                  </select>
                </label>
                {players.length > minPlayers && (
                  <button
                    type="button"
                    class="btn btn--small btn--icon"
                    aria-label={t.setup.removePlayer(p.name || t.setup.defaultName(i + 1))}
                    onClick={() => setPlayers(players.filter((_, j) => j !== i))}
                  >
                    ✕
                  </button>
                )}
              </li>
            ))}
          </ol>
          {players.length < LIMITS.maxPlayers && (
            <button
              type="button"
              class="btn btn--small"
              onClick={() => setPlayers([...players, newPlayer(players.length, players)])}
            >
              + {t.setup.addPlayer}
            </button>
          )}
        </fieldset>

        <fieldset class="card">
          <legend>{t.setup.optionsTitle}</legend>

          <fieldset class="field-group">
            <legend class="field__label">{t.setup.difficulty}</legend>
            <div class="checks">
              {DIFFICULTIES.map((d) => (
                <label key={d} class={`chip${config.difficulties.includes(d) ? ' chip--on' : ''}`}>
                  <input
                    class="sr-only"
                    type="checkbox"
                    checked={config.difficulties.includes(d)}
                    onChange={() => toggleDifficulty(d)}
                  />
                  <span class="chip__mark" aria-hidden="true">
                    {config.difficulties.includes(d) ? '✓' : ''}
                  </span>
                  {t.difficulty[d]}
                </label>
              ))}
            </div>
          </fieldset>

          {coop ? (
            <div class="options-grid">
              <label class="field">
                <span class="field__label">{t.coop.level}</span>
                <select
                  value={config.coopLevel}
                  onChange={(e) => set('coopLevel', e.currentTarget.value as CoopLevel)}
                >
                  {(['facile', 'normal', 'difficile', 'perso'] as const).map((l) => (
                    <option key={l} value={l}>
                      {t.coop.levels[l]}
                    </option>
                  ))}
                </select>
                <span class="muted small">{t.coop.levelHint(trackLength)}</span>
              </label>
              {config.coopLevel === 'perso' && (
                <label class="field">
                  <span class="field__label">{t.coop.trackLength}</span>
                  <select
                    value={config.coopTrack}
                    onChange={(e) => set('coopTrack', Number(e.currentTarget.value))}
                  >
                    {Array.from(
                      { length: COOP_BALANCE.customTrack.max - COOP_BALANCE.customTrack.min + 1 },
                      (_, i) => COOP_BALANCE.customTrack.min + i,
                    ).map((n) => (
                      <option key={n} value={n}>
                        {t.coop.steps(n)}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <label class="field">
                <span class="field__label">{t.coop.pick}</span>
                <select
                  value={config.categoryPick}
                  onChange={(e) =>
                    set('categoryPick', e.currentTarget.value as SetupValues['categoryPick'])
                  }
                >
                  <option value="choice">{t.coop.pickChoice}</option>
                  <option value="random">{t.coop.pickRandom}</option>
                </select>
              </label>
              <label class="field">
                <span class="field__label">{t.coop.answersPerToken(tok)}</span>
                <select
                  value={config.answersPerToken}
                  onChange={(e) => set('answersPerToken', Number(e.currentTarget.value))}
                >
                  {[1, 2].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </label>
              {timerField}
            </div>
          ) : (
            <div class="options-grid">
              <label class="field">
                <span class="field__label">{t.setup.tokensToWin(toks)}</span>
                <select
                  value={config.tokensToWin}
                  onChange={(e) => set('tokensToWin', Number(e.currentTarget.value))}
                >
                  {[3, 4, 5, 6].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </label>
              <label class="field">
                <span class="field__label">{t.setup.answersPerToken(tok)}</span>
                <select
                  value={config.answersPerToken}
                  onChange={(e) => set('answersPerToken', Number(e.currentTarget.value))}
                >
                  {[1, 2].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </label>
              {timerField}
              <label class="field">
                <span class="field__label">{t.setup.maxPerTurn}</span>
                <select
                  value={config.maxQuestionsPerTurn}
                  onChange={(e) => set('maxQuestionsPerTurn', Number(e.currentTarget.value))}
                >
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          )}
        </fieldset>

        {shortages.length > 0 && (
          <p class="error" role="status">
            {t.coop.poolShort(
              shortages.map((x) => skin.categories[x.category].name).join(', '),
              questionsNeededPerCategory({ answersPerToken: config.answersPerToken, trackLength }),
            )}
          </p>
        )}

        <div class="history">
          <p class="muted small">{t.setup.history(seenCount, totalCount)}</p>
          {seenCount > 0 && (
            <button class="btn btn--small" type="button" onClick={onForgetHistory}>
              {t.setup.forgetHistory}
            </button>
          )}
        </div>

        {error && (
          <p class="error" role="alert">
            {error}
          </p>
        )}

        <div class="actions">
          <button class="btn" type="button" onClick={onBack}>
            {t.common.back}
          </button>
          <button class="btn btn--primary" type="submit" disabled={shortages.length > 0}>
            {t.setup.start}
          </button>
        </div>
      </form>
    </main>
  );
}

export const DEFAULT_SETUP: SetupValues = {
  ...DEFAULT_CONFIG,
  mode: 'competitive',
  coopLevel: COOP_BALANCE.defaultLevel,
  coopTrack: COOP_BALANCE.trackLength.normal,
  categoryPick: 'choice',
};
