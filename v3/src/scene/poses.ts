import * as THREE from 'three';

export const smooth = (x: number) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};
export const lerp = THREE.MathUtils.lerp;
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

export const isMobile = (w: number, h: number) => w / h < 0.8;

/** posizione dell'oggetto nella fila iniziale (come le lattine del video) */
export function lineupSlot(i: number, mobile: boolean, out: THREE.Vector3) {
  if (mobile) return out.set(((i % 3) - 1) * 1.2, -0.45 - Math.floor(i / 3) * 1.35, 0);
  return out.set((i - 2.5) * 1.35, -1.2, 0);
}

/** posizione da protagonista: a destra del testo su desktop, in alto su mobile */
export function heroPos(mobile: boolean, out: THREE.Vector3) {
  return mobile ? out.set(0, 0.95, 0) : out.set(1.75, -0.25, 0);
}

/** valore delle chiavi d'animazione per passo, interpolato tra i centri dei passi */
export function keyAt(p: number, n: number, keys: number[]) {
  const t = Math.min(n - 1, Math.max(0, p * n - 0.5));
  const i = Math.min(keys.length - 2, Math.floor(t));
  const f = smooth(t - i);
  return lerp(keys[i], keys[i + 1] ?? keys[i], f);
}

export const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
