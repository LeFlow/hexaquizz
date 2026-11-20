import { useState } from 'preact/hooks';
import { HomeScreen } from './screens/HomeScreen';
import { RulesScreen } from './screens/RulesScreen';

/** Écrans disponibles. Les autres (thèmes, réglages, partie…) arrivent aux jalons suivants. */
export type Screen = 'home' | 'rules';

export function App() {
  const [screen, setScreen] = useState<Screen>('home');

  switch (screen) {
    case 'rules':
      return <RulesScreen onBack={() => setScreen('home')} />;
    case 'home':
    default:
      return <HomeScreen onRules={() => setScreen('rules')} />;
  }
}
