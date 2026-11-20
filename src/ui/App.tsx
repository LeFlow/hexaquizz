import { useCallback, useEffect, useMemo, useState } from 'preact/hooks';
import { themePacks } from '../content/loader';
import {
  createGame,
  createQuestionBank,
  gameReducer,
  GameError,
  seedFromClock,
  type GameAction,
  type GameState,
  type PlayerSetup,
} from '../engine';
import { t } from '../i18n/fr';
import { EndScreen } from './screens/EndScreen';
import { GameScreen } from './screens/GameScreen';
import { HomeScreen } from './screens/HomeScreen';
import { RulesScreen } from './screens/RulesScreen';
import {
  DEFAULT_SETUP,
  defaultPlayers,
  SetupScreen,
  type SetupValues,
} from './screens/SetupScreen';
import { ThemeSelectScreen } from './screens/ThemeSelectScreen';
import { applyThemeStyle, getSkin } from './skin';

export type Screen = 'home' | 'rules' | 'themes' | 'setup' | 'game';

export function App() {
  const [screen, setScreen] = useState<Screen>('home');
  const [themeIds, setThemeIds] = useState<string[]>([]);
  const [players, setPlayers] = useState<PlayerSetup[]>(defaultPlayers());
  const [setup, setSetup] = useState<SetupValues>(DEFAULT_SETUP);
  const [setupError, setSetupError] = useState<string | null>(null);
  const [game, setGame] = useState<GameState | null>(null);

  const themes = useMemo(
    () => themePacks.filter((p) => themeIds.includes(p.theme.id)).map((p) => p.theme),
    [themeIds],
  );
  const skin = useMemo(() => getSkin(themes), [themes]);
  const bank = useMemo(() => createQuestionBank(themePacks, themeIds), [themeIds]);

  // Ambiance du thème : appliquée hors de l'accueil et des règles.
  useEffect(() => {
    applyThemeStyle(screen === 'home' || screen === 'rules' ? [] : themes);
  }, [screen, themes]);

  const dispatch = useCallback(
    (action: GameAction) =>
      setGame((current) => {
        if (!current) return current;
        try {
          return gameReducer(current, action, bank);
        } catch (e) {
          // Une action invalide ne doit jamais casser l'écran : on l'ignore et on la signale.
          console.error(e);
          return current;
        }
      }),
    [bank],
  );

  const startGame = (newPlayers: PlayerSetup[], values: SetupValues) => {
    setPlayers(newPlayers);
    setSetup(values);
    try {
      setGame(createGame({ ...values, themeIds }, newPlayers, bank, seedFromClock()));
      setSetupError(null);
      setScreen('game');
    } catch (e) {
      setSetupError(e instanceof GameError ? e.message : t.errors.unexpected);
    }
  };

  switch (screen) {
    case 'rules':
      return <RulesScreen onBack={() => setScreen('home')} />;

    case 'themes':
      return (
        <ThemeSelectScreen
          packs={themePacks}
          initial={themeIds[0] ?? null}
          onBack={() => setScreen('home')}
          onContinue={(id) => {
            setThemeIds([id]);
            setScreen('setup');
          }}
        />
      );

    case 'setup':
      return (
        <SetupScreen
          themes={themes}
          skin={skin}
          initialPlayers={players}
          initialConfig={setup}
          error={setupError}
          onBack={() => setScreen('themes')}
          onStart={startGame}
        />
      );

    case 'game':
      if (!game) return null;
      if (game.phase === 'finished') {
        return (
          <EndScreen
            game={game}
            skin={skin}
            onPlayAgain={() => startGame(players, setup)}
            onHome={() => {
              setGame(null);
              setScreen('home');
            }}
          />
        );
      }
      return (
        <GameScreen
          game={game}
          bank={bank}
          skin={skin}
          dispatch={dispatch}
          onQuit={() => {
            setGame(null);
            setScreen('home');
          }}
        />
      );

    case 'home':
    default:
      return (
        <HomeScreen onNewGame={() => setScreen('themes')} onRules={() => setScreen('rules')} />
      );
  }
}
