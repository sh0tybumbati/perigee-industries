import Phaser from 'phaser';
import { OpsScene } from './scenes/OpsScene.js';
import { W, H, sizeFor } from './layout.js';

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: W,
  height: H,
  backgroundColor: '#05070d',
  input: { activePointers: 3 }, // two fingers for pinch-zoom, plus one spare
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: [OpsScene],
});

if (import.meta.env.DEV) window.__perigee = game; // handy for debugging in the console

// Installable and offline-capable in the built game (not in the dev server, where it would cache stale code).
// The itch.io build (vite --mode itch) leaves it out: there the game runs in a frame and can't be installed.
if (import.meta.env.PROD && import.meta.env.MODE !== 'itch' && 'serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});

// The layout is picked from the screen's shape when the page loads, so a rotation to a different shape reloads it.
// The game saves on every action and every day, so nothing is lost. Not in fullscreen, though: a reload drops out of it,
// so on a very wide screen the Full button would bounce straight back.
let resizeTimer = 0;
addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => { if (document.fullscreenElement) return; const n = sizeFor(innerWidth, innerHeight); if (n.H !== H || Math.abs(n.W - W) > 30) location.reload(); }, 400);
});
