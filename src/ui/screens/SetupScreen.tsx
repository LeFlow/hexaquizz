import { useState } from 'preact/hooks';
import { LIMITS } from '../../config';
import { DIFFICULTIES, type Difficulty } from '../../content/categories';
import { DEFAULT_CONFIG, type GameConfig, type PlayerSetup } from '../../engine';
import { t } from '../../i18n/fr';
import { PAWN_SHAPES } from '../components/Shape';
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
  const pawn = PAWN_SHAPES.find((s) => !existing.some((p) => p.pawn === s)) ?? PAWN_SHAPES[0]!;
  return { name: t.setup.defaultName(index + 1), color, pawn };
}

export type SetupValues = Omit<GameConfig, 'themeIds'>;

interface Props {
  skin: Skin;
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
  const { skin, error, seenCount, totalCount, onForgetHistory, onStart, onBack } = props;
  const [players, setPlayers] = useState(props.initialPlayers);
  const [config, setConfig] = useState(props.initialConfig);
  const titleRef = useAutoFocus<HTMLHeadingElement>();
  const { token: tok, tokens: toks } = skin.vocabulary;

  const updatePlayer = (index: number, patch: Partial<PlayerSetup>) =>
    setPlayers(players.map((p, i) => (i === index ? { ...p, ...patch } : p)));
  const set = <K extends keyof SetupValues>(key: K, value: SetupValues[K]) =>
    setConfig({ ...config, [key]: value });
  const toggleDifficulty = (d: Difficulty) => {
    const next = config.difficulties.includes(d)
      ? config.difficulties.filter((x) => x !== d)
      : [...config.difficulties, d].sort();
    set('difficulties', next);
  };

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
          <legend>{t.setup.playersTitle}</legend>
          <ol class="player-setup-list">
            {players.map((p, i) => (
              <li key={i} class="player-setup">
                <Pawn pawn={p.pawn} color={p.color} size={40} />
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
                <label class="field">
                  <span class="field__label">{t.setup.pawn}</span>
                  <select
                    value={p.pawn}
                    onChange={(e) => updatePlayer(i, { pawn: e.currentTarget.value })}
                  >
                    {PAWN_SHAPES.map((s) => (
                      <option key={s} value={s}>
                        {t.pawns[s]}
                      </option>
                    ))}
                  </select>
                </label>
                {players.length > LIMITS.minPlayers && (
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
                <label key={d} class="check">
                  <input
                    type="checkbox"
                    checked={config.difficulties.includes(d)}
                    onChange={() => toggleDifficulty(d)}
                  />
                  {t.difficulty[d]}
                </label>
              ))}
            </div>
          </fieldset>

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
                {[30, 45, 60].map((n) => (
                  <option key={n} value={n}>
                    {t.setup.seconds(n)}
                  </option>
                ))}
              </select>
            </label>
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
        </fieldset>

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
          <button class="btn btn--primary" type="submit">
            {t.setup.start}
          </button>
        </div>
      </form>
    </main>
  );
}

export const DEFAULT_SETUP: SetupValues = { ...DEFAULT_CONFIG };
