import { render } from 'preact';
import { App } from './ui/App';
import './ui/styles/tokens.css';
import './ui/styles/base.css';
import './ui/styles/game.css';
import './ui/styles/effects.css';

render(<App />, document.getElementById('app')!);
