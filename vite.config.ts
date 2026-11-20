import { defineConfig } from 'vitest/config';
import preact from '@preact/preset-vite';
import { GAME } from './src/config.ts';

export default defineConfig({
  // Chemins relatifs : le build fonctionne sur GitHub Pages ou tout hébergeur statique.
  base: './',
  plugins: [
    preact(),
    {
      // Injecte le nom du jeu (source unique : src/config.ts) dans index.html.
      name: 'inject-game-name',
      transformIndexHtml: (html) => html.replaceAll('%GAME_NAME%', GAME.name),
    },
  ],
  test: {
    include: ['src/**/*.test.{ts,tsx}', 'tests/**/*.test.{ts,tsx}'],
  },
});
