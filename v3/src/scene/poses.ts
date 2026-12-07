import * as THREE from 'three';
import { chapter, introOut } from '../scroll';

// Regia degli oggetti, ispirata al video di riferimento:
//  1. giostra: gli oggetti girano su un anello, quello davanti sta sulla pedana;
//  2. scorrendo, l'oggetto si alza dalla pedana e diventa protagonista: enorme,
//     inclinato in diagonale, ruota a ogni passo mentre il testo cambia;
//  3. ultimo passo del capitolo: "manifesto", oggetto dritto al centro con la scritta gigante dietro;
//  4. esce di lato e arriva il prossimo dal fondo;
//  5. finale: tutti in fila diagonale sul pavimento lucido.

export const smooth = (x: number) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};
export const lerp = THREE.MathUtils.lerp;
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

export const isMobile = (w: number, h: number) => w / h < 0.8;

export const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** valore delle chiavi d'animazione per passo, interpolato tra i centri dei passi */
export function keyAt(p: number, n: number, keys: number[]) {
  const t = Math.min(n - 1, Math.max(0, p * n - 0.5));
  const i = Math.max(0, Math.min(keys.length - 2, Math.floor(t)));
  const f = smooth(t - i);
  return lerp(keys[i], keys[i + 1] ?? keys[i], f);
}

/* ---------------- giostra ---------------- */

export const N = 6;
/** stato condiviso della giostra: pos insegue target, idle = ultimo intervento dell'utente */
export const CAR = { pos: 0, target: 0, idle: 0, hover: false };
const mod = (a: number, n: number) => ((a % n) + n) % n;
export const carSel = () => mod(Math.round(CAR.pos), N);
/** porta l'oggetto i davanti, per la via più breve */
export function carTo(i: number) {
  let d = mod(i - CAR.target, N);
  if (d > N / 2) d -= N;
  CAR.target += d;
  CAR.idle = performance.now();
}
export function carStep(d: number) {
  CAR.target = Math.round(CAR.target) + d;
  CAR.idle = performance.now();
}

export const floorY = (mobile: boolean) => (mobile ? -1.75 : -0.95);
export const pedH = 0.28;

/* ---------------- pose ---------------- */

export type ObjCfg = {
  /** grandezza davanti sulla pedana */
  car: number;
  hero: number;
  heroM: number;
  mani: number;
  fin: number;
  /** chiavi di rotazione nei passi di testo */
  yaw: number[];
  /** true: una chiave per passo (es. lo schermo del laptop); false: interpolazione continua */
  byStep?: boolean;
  pitch: number;
  roll: number;
  /** sagoma piatta (avatar): non deve mai girarsi di spalle */
  flat?: boolean;
  /** quanto sta l'origine sopra la base, in unità di scala (per appoggiarlo a terra) */
  base: number;
  heroOff?: [number, number, number];
};

export type Mode = 'car' | 'hero' | 'fin' | 'off';
export type Pose = {
  pos: THREE.Vector3;
  scale: number;
  yaw: number;
  pitch: number;
  roll: number;
  visible: boolean;
  mode: Mode;
  /** 1 = davanti sulla pedana */
  front: number;
  /** 0..1 ingresso da protagonista */
  e: number;
  /** 0..1 momento manifesto */
  m: number;
  /** avanzamento in passi (p * n) */
  ps: number;
  step: number;
};

export const newPose = (): Pose => ({
  pos: new THREE.Vector3(),
  scale: 1,
  yaw: 0,
  pitch: 0,
  roll: 0,
  visible: false,
  mode: 'off',
  front: 0,
  e: 0,
  m: 0,
  ps: 0,
  step: 0,
});

function carouselPose(i: number, mobile: boolean, t: number, cfg: ObjCfg, out: Pose) {
  const R = mobile ? 1.55 : 3.1;
  const th = ((i - CAR.pos) / N) * Math.PI * 2;
  const f = Math.pow(Math.max(0, Math.cos(th)), 6);
  const s = cfg.car * (mobile ? 0.72 : 1) * lerp(0.62, 1, f);
  const fy = floorY(mobile);
  out.pos.set(Math.sin(th) * R, fy + f * pedH + cfg.base * s + 0.02, (Math.cos(th) - 1) * R);
  out.pos.y += Math.sin(t * 1.3 + i) * 0.03 * f;
  out.scale = s;
  out.yaw = cfg.flat ? Math.sin(t * 0.6 + i) * 0.18 : t * 0.35 + i * 1.3;
  out.pitch = cfg.flat ? 0 : cfg.pitch * 0.4;
  out.roll = 0;
  out.front = f;
}

const from = newPose();
const tgt = new THREE.Vector3();
const mani = new THREE.Vector3();
const EXIT = new THREE.Vector3(-7, 1.4, 3);

export function objectPose(
  i: number,
  id: string,
  mobile: boolean,
  t: number,
  pointer: { x: number; y: number },
  cfg: ObjCfg,
  out: Pose,
) {
  const io = introOut();
  const c = chapter(id);
  const fin = chapter('finale');
  out.visible = false;
  out.mode = 'off';
  out.front = 0;
  out.e = 0;
  out.m = 0;
  out.ps = 0;
  out.step = c.step;

  if (c.enter > 0 && c.leave < 1) {
    // ---- protagonista ----
    const e = smooth(c.enter);
    if (i === 0) carouselPose(i, mobile, t, cfg, from);
    else {
      from.pos.set(0, 0.4, -16);
      from.scale = cfg.hero * 0.5;
      from.yaw = (cfg.yaw[0] ?? 0) - (cfg.flat ? 0.3 : 2.6);
      from.pitch = cfg.pitch;
      from.roll = cfg.roll * 2;
    }
    const n = c.n;
    const ps = c.p * n;
    const m = smooth((ps - (n - 1)) / 0.6);
    const textSteps = Math.max(1, n - 1);
    const q = clamp01(c.p * (n / textSteps));

    if (mobile) tgt.set(0, 1.45, 0.3);
    else tgt.set(1.45, -0.15, 0.8);
    if (cfg.heroOff && !mobile) tgt.add(mani.set(...cfg.heroOff));
    mani.set(0, mobile ? -0.5 : -0.1, 0);
    tgt.lerp(mani, m);

    let yaw = cfg.byStep ? keyAt(q, textSteps, cfg.yaw) : piecewise(cfg.yaw, q);
    const maniYaw = cfg.flat ? Math.sin(t * 0.5) * 0.12 : -0.35 + Math.sin(t * 0.4) * 0.35;
    yaw = lerp(yaw, maniYaw, m) + pointer.x * 0.12;
    const heroS = mobile ? cfg.heroM : cfg.hero;
    const scale = lerp(heroS, cfg.mani * (mobile ? 0.72 : 1), m);
    const pitch = cfg.pitch - pointer.y * 0.06;
    const roll = cfg.roll * (1 - m);

    out.pos.lerpVectors(from.pos, tgt, e);
    out.pos.y += Math.sin(e * Math.PI) * 0.8; // si solleva dalla pedana
    out.scale = lerp(from.scale, scale, e);
    out.yaw = lerp(from.yaw, yaw, e);
    out.pitch = lerp(from.pitch, pitch, e);
    out.roll = lerp(from.roll, roll, e);

    const l = smooth(c.leave);
    if (l > 0) {
      out.pos.addScaledVector(EXIT, l);
      out.scale *= 1 + 0.5 * l;
      out.yaw += l * (cfg.flat ? 0.4 : 1.6);
      out.roll += l * 0.4;
    }
    out.pos.y += Math.sin(t * 1.2 + i) * 0.035;
    out.visible = true;
    out.mode = 'hero';
    out.e = e;
    out.m = m;
    out.ps = ps;
    return out;
  }

  if (fin.enter > 0) {
    // ---- finale: fila diagonale ----
    const fe = smooth(clamp01(fin.enter * 1.6 - i * 0.1));
    const s = cfg.fin * (mobile ? 0.85 : 1);
    if (mobile) tgt.set(-1.05 + i * 0.44, 0, 1.2 - i * 1.0);
    else tgt.set(-3.3 + i * 1.32, 0, 0.4 - i * 0.95);
    tgt.y = floorY(mobile) + cfg.base * s + 0.02;
    out.pos.copy(tgt);
    out.pos.x += (1 - fe) * (i % 2 ? 7 : -7);
    out.pos.y += (1 - fe) * 2;
    out.scale = s;
    out.yaw = cfg.flat ? 0.12 : -0.55 + Math.sin(t * 0.4 + i) * 0.12 + (1 - fe) * 2;
    out.pitch = cfg.flat ? 0 : cfg.pitch * 0.4;
    out.roll = 0;
    out.visible = fe > 0.001;
    out.mode = 'fin';
    return out;
  }

  if (io < 1 && c.enter === 0) {
    // ---- giostra iniziale ----
    carouselPose(i, mobile, t, cfg, out);
    const a = smooth(io * 1.4);
    if (a > 0) {
      // gli altri volano via quando parte lo scroll
      out.pos.x *= 1 + a * 2.2;
      out.pos.z -= a * 4;
      out.pos.y += a * 0.6;
    }
    out.visible = io < 0.8;
    out.mode = 'car';
  }
  return out;
}

function piecewise(keys: number[], q: number) {
  if (keys.length < 2) return keys[0] ?? 0;
  const t = q * (keys.length - 1);
  const k = Math.min(keys.length - 2, Math.floor(t));
  return lerp(keys[k], keys[k + 1], smooth(t - k));
}

/** applica la posa al gruppo con uno smorzamento morbido */
export function applyPose(g: THREE.Object3D, p: Pose, dt: number) {
  const k = reducedMotion() ? 1 : 1 - Math.exp(-dt * 7);
  g.rotation.order = 'ZXY'; // la diagonale (roll) si vede in schermo, dopo la rotazione
  if (!g.visible && p.visible) {
    g.position.copy(p.pos);
    g.scale.setScalar(p.scale);
    g.rotation.set(p.pitch, p.yaw, p.roll);
  } else {
    g.position.lerp(p.pos, k);
    g.scale.setScalar(lerp(g.scale.x, p.scale, k));
    g.rotation.x = lerp(g.rotation.x, p.pitch, k);
    // via più breve: la giostra fa girare l'angolo all'infinito
    const d = THREE.MathUtils.euclideanModulo(p.yaw - g.rotation.y + Math.PI, Math.PI * 2) - Math.PI;
    g.rotation.y += d * k;
    g.rotation.z = lerp(g.rotation.z, p.roll, k);
  }
  g.visible = p.visible;
}
