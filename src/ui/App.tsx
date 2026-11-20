import { useCallback, useEffect, useMemo, useState } from 'preact/hooks';
import { GAME } from '../config';
import { themePacks } from '../content/loader';
import {
  checkCoopPool,
  createCoopGame,
  createGame,
  createQuestionBank,
  gameReducer,
  GameError,
  isCoop,
  questionsNeededPerCategory,
  seedFromClock,
  type AnyGameState,
  type GameAction,
  type PlayerSetup,
} from '../engine';
import { t } from '../i18n/fr';
import {
  clearHistory,
  clearSavedGame,
  loadGame,
  loadHistory,
  loadPreferences,
  recordHistory,
  saveGame,
  savePreferences,
} from '../storage/save';
import { Backdrop } from './components/Backdrop';
import { CoopEndScreen } from './screens/CoopEndScreen';
import { CoopGameScreen } from './screens/CoopGameScreen';
import { EndScreen } from './screens/EndScreen';
import { GameScreen } from './screens/GameScreen';
import { HomeScreen } from './screens/HomeScreen';
import { RulesScreen } from './screens/RulesScreen';
import {
  coopTrackLength,
  DEFAULT_SETUP,
  defaultPlayers,
  SetupScreen,
  type SetupValues,
} from './screens/SetupScreen';
import { ThemeSelectScreen } from './screens/ThemeSelectScreen';
import { applyThemeStyle, getSkin } from './skin';

export type Screen = 'home' | 'rules' | 'themes' | 'setup' | 'game';

const themesOf = (ids: string[]) =>
  themePacks.filter((p) => ids.includes(p.theme.id)).map((p) => p.theme);

const formatDate = (iso: string) =>
  new Date(iso).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' });

/** Résumé de la partie à reprendre (joueurs ou équipe, thème, date). */
function resumeLabel(game: AnyGameState, savedAt: string) {
  const savedSkin = getSkin(themesOf(game.config.themeIds));
  const names = game.players.map((p) => p.name).join(', ');
  return t.home.resumeInfo(
    isCoop(game) ? t.home.resumeTeam(savedSkin.coop.antagonist.name, names) : names,
    savedSkin.label,
    formatDate(savedAt),
  );
}

export function App() {
  // Préférences mémorisées (derniers thèmes, joueurs, réglages), lues une seule fois.
  const [prefs] = useState(() => loadPreferences(themePacks));
  const [screen, setScreen] = useState<Screen>('home');
  const [themeIds, setThemeIds] = useState<string[]>(prefs?.themeIds ?? []);
  const [players, setPlayers] = useState<PlayerSetup[]>(prefs?.players ?? defaultPlayers());
  const [setup, setSetup] = useState<SetupValues>({ ...DEFAULT_SETUP, ...prefs?.config });
  const [setupError, setSetupError] = useState<string | null>(null);
  const [game, setGame] = useState<AnyGameState | null>(null);
  /** Sélection en cours sur l'écran des thèmes : son ambiance s'affiche en aperçu. */
  const [previewIds, setPreviewIds] = useState<string[]>([]);

  const themes = useMemo(() => themesOf(themeIds), [themeIds]);
  const skin = useMemo(() => getSkin(themes), [themes]);
  const bank = useMemo(() => createQuestionBank(themePacks, themeIds), [themeIds]);

  // Sauvegarde automatique à chaque coup ; effacée quand la partie est terminée.
  // L'historique (questions vues, toutes parties confondues) est mis à jour en même temps.
  useEffect(() => {
    if (!game) return;
    recordHistory(game.askedIds);
    if (game.phase === 'finished') clearSavedGame();
    else saveGame(game);
  }, [game]);

  /** Nombre de questions des thèmes choisis déjà vues lors de parties précédentes. */
  const [historyVersion, setHistoryVersion] = useState(0);
  const seenCount = useMemo(
    () => loadHistory().filter((id) => bank.byId.has(id)).length,
    // historyVersion force le recalcul après un effacement ; screen, au retour sur les réglages.
    [bank, historyVersion, screen],
  );

  // Partie à reprendre, proposée sur l'accueil.
  const saved = useMemo(() => (screen === 'home' ? loadGame(themePacks) : null), [screen]);

  // Ambiance (palette, fond, titre d'onglet) : neutre sur l'accueil et les règles.
  const ambientThemes = useMemo(() => {
    if (screen === 'home' || screen === 'rules') return [];
    if (screen === 'themes') return themesOf(previewIds);
    return themes;
  }, [screen, previewIds, themes]);
  const ambientSkin = useMemo(
    () => (ambientThemes.length > 0 ? getSkin(ambientThemes) : null),
    [ambientThemes],
  );

  useEffect(() => {
    applyThemeStyle(ambientThemes);
    document.title = ambientSkin ? `${GAME.name} · ${ambientSkin.label}` : GAME.name;
  }, [ambientThemes, ambientSkin]);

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
      if (values.mode === 'coop') {
        const config = {
          themeIds,
          difficulties: values.difficulties,
          answersPerToken: values.answersPerToken,
          timerSeconds: values.timerSeconds,
          level: values.coopLevel,
          trackLength: coopTrackLength(values, newPlayers.length),
          categoryPick: values.categoryPick,
        };
        const shortages = checkCoopPool(bank, config);
        if (shortages.length > 0) {
          setSetupError(
            t.coop.poolShort(
              shortages.map((s) => skin.categories[s.category].name).join(', '),
              questionsNeededPerCategory(config),
            ),
          );
          return;
        }
        setGame(createCoopGame(config, newPlayers, bank, seedFromClock(), loadHistory()));
      } else {
        setGame(
          createGame({ ...values, themeIds }, newPlayers, bank, seedFromClock(), loadHistory()),
        );
      }
      savePreferences({ themeIds, players: newPlayers, config: values });
      setSetupError(null);
      setScreen('game');
    } catch (e) {
      setSetupError(e instanceof GameError ? e.message : t.errors.unexpected);
    }
  };

  const resume = () => {
    if (!saved) return;
    setThemeIds(saved.game.config.themeIds);
    setGame(saved.game);
    setScreen('game');
  };

  const goHome = () => {
    setGame(null);
    setScreen('home');
  };

  const renderScreen = () => {
    switch (screen) {
      case 'rules':
        return <RulesScreen onBack={() => setScreen('home')} />;

      case 'themes':
        return (
          <ThemeSelectScreen
            packs={themePacks}
            initial={themeIds}
            onPreview={setPreviewIds}
            onBack={() => setScreen('home')}
            onContinue={(ids) => {
              setThemeIds(ids);
              setScreen('setup');
            }}
          />
        );

      case 'setup':
        return (
          <SetupScreen
            skin={skin}
            bank={bank}
            initialPlayers={players}
            initialConfig={setup}
            error={setupError}
            seenCount={seenCount}
            totalCount={bank.questions.length}
            onForgetHistory={() => {
              clearHistory();
              setHistoryVersion((v) => v + 1);
            }}
            onBack={() => setScreen('themes')}
            onStart={startGame}
          />
        );

      case 'game':
        if (!game) return null;
        if (isCoop(game)) {
          return game.phase === 'finished' ? (
            <CoopEndScreen
              game={game}
              skin={skin}
              onPlayAgain={() => startGame(players, setup)}
              onHome={goHome}
            />
          ) : (
            <CoopGameScreen
              game={game}
              bank={bank}
              skin={skin}
              dispatch={dispatch}
              onQuit={goHome}
            />
          );
        }
        if (game.phase === 'finished') {
          return (
            <EndScreen
              game={game}
              skin={skin}
              onPlayAgain={() => startGame(players, setup)}
              onHome={goHome}
            />
          );
        }
        return (
          <GameScreen game={game} bank={bank} skin={skin} dispatch={dispatch} onQuit={goHome} />
        );

      case 'home':
      default:
        return (
          <HomeScreen
            onNewGame={(mode) => {
              setSetup((current) => ({ ...current, mode }));
              setScreen('themes');
            }}
            onRules={() => setScreen('rules')}
            onResume={saved ? resume : undefined}
            resumeInfo={saved ? resumeLabel(saved.game, saved.savedAt) : undefined}
          />
        );
    }
  };

  return (
    <>
      <Backdrop skin={ambientSkin} />
      {renderScreen()}
    </>
  );
}
