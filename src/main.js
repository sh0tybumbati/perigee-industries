import Phaser from 'phaser';
import './ui/hud.css';
import { OpsScene } from './scenes/OpsScene.js';

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: window.innerWidth,
  height: window.innerHeight,
  transparent: true,
  input: { activePointers: 3 }, // two fingers for pinch-zoom, plus one spare
  scale: { mode: Phaser.Scale.RESIZE, autoCenter: Phaser.Scale.NO_CENTER },
  scene: [OpsScene],
});

if (import.meta.env.DEV) window.__perigee = game; // handy for debugging in the console

// Installable and offline-capable in the built game (not in the dev server, where it would cache stale code).
// The itch.io build (vite --mode itch) leaves it out: there the game runs in a frame and can't be installed.
if (import.meta.env.PROD && import.meta.env.MODE !== 'itch' && 'serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
