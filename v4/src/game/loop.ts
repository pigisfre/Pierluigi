// Il canvas dello schermo e il suo ciclo di disegno (~30 fps), indipendente dal 3D.
import { drawScreen, W, H, SCALE } from './screens';

export const screenCanvas = document.createElement('canvas');
screenCanvas.width = W * SCALE;
screenCanvas.height = H * SCALE;
screenCanvas.className = 'screen2d';
const ctx = screenCanvas.getContext('2d')!;

/** cresce a ogni nuovo disegno: il 3D aggiorna la texture solo quando cambia */
export let screenVersion = 0;

let last = 0;
const t0 = performance.now();
function tick(now: number) {
  requestAnimationFrame(tick);
  if (now - last < 32) return;
  last = now;
  drawScreen(ctx, (now - t0) / 1000);
  screenVersion++;
}
requestAnimationFrame(tick);
