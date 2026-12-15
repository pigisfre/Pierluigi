// Il nome e il ruolo in ASCII: testo 3D (three.js) che ruota appena sotto una luce che si
// muove, convertito in caratteri da AsciiEffect (dagli esempi di three.js). Lo stesso testo
// finisce sullo schermo del portatile (canvas) e nel primo blocco della pagina (HTML):
// a schermo intero coincidono carattere per carattere.
import * as THREE from 'three';
import { AsciiEffect } from 'three/examples/jsm/effects/AsciiEffect.js';
import { FontLoader } from 'three/examples/jsm/loaders/FontLoader.js';
import { TextGeometry } from 'three/examples/jsm/geometries/TextGeometry.js';
import fontData from 'three/examples/fonts/helvetiker_bold.typeface.json';
import { PROFILE } from './content';

export type AsciiFrame = {
  lines: string[];
  /** righe (dall'alto) che appartengono al nome; le altre sono il ruolo */
  split: number;
  /** misure di una cella in px CSS */
  cw: number;
  rh: number;
};

export type AsciiBox = { w: number; h: number; res: number; narrow: boolean };

type Sub = (f: AsciiFrame) => void;

let engine: Engine | null = null;

class Engine {
  subs = new Set<Sub>();
  renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false, powerPreference: 'low-power' });
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(30, 1, 1, 10000);
  group = new THREE.Group();
  key = new THREE.PointLight(0xffffff, 3, 0, 0);
  effect: AsciiEffect;
  cell: HTMLElement | null = null;
  box: AsciiBox | null = null;
  split = 0;
  raf = 0;
  last = 0;
  frame: AsciiFrame | null = null;

  constructor(box: AsciiBox) {
    this.renderer.setPixelRatio(1);
    this.renderer.setClearColor(0x000000);
    this.scene.add(this.group);
    this.scene.add(new THREE.AmbientLight(0xffffff, 0.25));
    this.key.position.set(400, 300, 600);
    this.scene.add(this.key);
    const fill = new THREE.PointLight(0xffffff, 1.2, 0, 0);
    fill.position.set(-500, -200, 300);
    this.scene.add(fill);
    this.effect = new AsciiEffect(this.renderer, ' .:-+*=%@#', { invert: true, resolution: box.res });
    this.build(box);
  }

  build(box: AsciiBox) {
    this.box = box;
    this.group.clear();
    const font = new FontLoader().parse(fontData as unknown as Parameters<FontLoader['parse']>[0]);
    const mat = new THREE.MeshPhongMaterial({ color: 0xffffff, flatShading: true, shininess: 40 });
    const make = (text: string, size: number) => {
      const g = new TextGeometry(text, { font, size, depth: size * 0.22, curveSegments: 6, bevelEnabled: true, bevelThickness: size * 0.05, bevelSize: size * 0.03, bevelSegments: 2 });
      g.computeBoundingBox();
      const b = g.boundingBox!;
      g.translate(-(b.max.x + b.min.x) / 2, -(b.max.y + b.min.y) / 2, -(b.max.z + b.min.z) / 2);
      g.computeBoundingBox();
      return new THREE.Mesh(g, mat);
    };
    const names = box.narrow ? PROFILE.name.split(' ') : [PROFILE.name];
    const N = 100;
    let y = 0;
    const meshes: THREE.Mesh[] = [];
    for (const n of names) {
      const m = make(n, N);
      m.position.y = y;
      y -= N * 1.3;
      meshes.push(m);
    }
    const nameBottom = y + N * 1.3 - N * 0.62;
    const role = make(PROFILE.role, N * (box.narrow ? 0.4 : 0.46));
    role.position.y = y + N * 1.3 - N * (box.narrow ? 1.05 : 1.05);
    const roleTop = role.position.y + role.geometry.boundingBox!.max.y;
    const cut = (nameBottom + roleTop) / 2;
    for (const m of [...meshes, role]) this.group.add(m);
    // centra il gruppo
    const bb = new THREE.Box3().setFromObject(this.group);
    const cy = (bb.max.y + bb.min.y) / 2;
    this.group.children.forEach((c) => (c.position.y -= cy));
    const gw = bb.max.x - bb.min.x;
    const gh = bb.max.y - bb.min.y;
    // camera: il gruppo occupa quasi tutto il riquadro
    this.camera.aspect = box.w / box.h;
    const fov = THREE.MathUtils.degToRad(this.camera.fov);
    const dH = (gh / 0.86) / 2 / Math.tan(fov / 2);
    const dW = (gw / 0.9) / 2 / (Math.tan(fov / 2) * this.camera.aspect);
    this.camera.position.set(0, 0, Math.max(dH, dW) + N);
    this.camera.updateProjectionMatrix();
    this.camera.lookAt(0, 0, 0);
    this.effect.setSize(box.w, box.h);
    this.cell = null;
    // riga di confine tra nome e ruolo
    const v = new THREE.Vector3(0, cut - cy, 0).project(this.camera);
    const py = ((1 - v.y) / 2) * box.h;
    this.split = Math.floor((py * box.res) / 2);
  }

  read(): AsciiFrame | null {
    const box = this.box!;
    if (!this.cell) this.cell = this.effect.domElement.querySelector('td');
    if (!this.cell) return null;
    const lines = this.cell.innerHTML
      .split('<br>')
      .filter((l, i, a) => i < a.length - 1 || l)
      .map((l) => l.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&'));
    return { lines, split: this.split, cw: 1 / box.res, rh: 2 / box.res };
  }

  tick = (now: number) => {
    this.raf = requestAnimationFrame(this.tick);
    if (now - this.last < 1000 / 24) return;
    this.last = now;
    const t = now / 1000;
    this.group.rotation.y = Math.sin(t * 0.45) * 0.2;
    this.group.rotation.x = Math.sin(t * 0.31) * 0.08;
    this.key.position.set(Math.sin(t * 0.6) * 600, 150 + Math.cos(t * 0.4) * 200, 900);
    this.effect.render(this.scene, this.camera);
    this.cell = null;
    const f = this.read();
    if (!f) return;
    this.frame = f;
    for (const s of this.subs) s(f);
    // con "riduci movimento" resta un solo fotogramma, fermo
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) this.run(false);
  };

  run(on: boolean) {
    if (on && !this.raf) this.raf = requestAnimationFrame(this.tick);
    if (!on && this.raf) (cancelAnimationFrame(this.raf), (this.raf = 0));
  }
}

const same = (a: AsciiBox, b: AsciiBox) => a.w === b.w && a.h === b.h && a.res === b.res && a.narrow === b.narrow;

/** si iscrive ai fotogrammi ASCII per il riquadro dato; restituisce la funzione per smettere */
export function subscribeAscii(box: AsciiBox, cb: Sub) {
  if (!engine) (engine = new Engine(box));
  else if (!same(engine.box!, box)) engine.build(box);
  engine.subs.add(cb);
  if (engine.frame) cb(engine.frame);
  engine.run(!document.hidden);
  return () => {
    engine?.subs.delete(cb);
    if (engine && !engine.subs.size) engine.run(false);
  };
}

/** ferma o riprende l'animazione (fuori dall'apertura non serve) */
export function pauseAscii(paused: boolean) {
  if (!engine) return;
  if (paused) engine.run(false);
  else if (engine.subs.size && !matchMedia('(prefers-reduced-motion: reduce)').matches) engine.run(true);
}

