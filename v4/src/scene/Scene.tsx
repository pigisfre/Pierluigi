// Una TV a tubo anni '80, sospesa nel buio: plastica scura, schermo a sinistra, pannello a
// destra con le griglie dell'altoparlante e le manopole. Modello generico, nessun marchio.
// Girando la manopola (o scorrendo) la TV si accende; scorrendo, la camera entra dritta nello
// schermo finché lo copre tutto: lì il sito prende il posto del 3D.
import * as THREE from 'three';
import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import { G } from '../state';
import { enter } from '../nav';
import { onPower, powerOn } from '../tv';
import { ASPECT, drawIntro, introLayout } from '../intro';
import { useAsciiFrames } from '../useAscii';
import type { AsciiFrame } from '../ascii';

const FOV = 30;
const BG = '#151412';

// misure in metri: un 20 pollici da salotto
const W = 0.64; // cassa: larghezza
const H = 0.42; // altezza
const DF = 0.22; // profondità della parte frontale
const SW = 0.4; // schermo 4:3
const SH = SW / ASPECT.tv;
const SX = -0.088; // centro dello schermo, spostato a sinistra
const SY = 0.006;
const FRONT = DF / 2; // la faccia anteriore
const PANEL_X = 0.215; // centro del pannello di destra
const SZ = FRONT + 0.0062; // lo schermo, un filo dentro la cornice
const CENTER = new THREE.Vector3(SX, SY, SZ);
const NORMAL = new THREE.Vector3(0, 0, 1);
const MID = new THREE.Vector3(0, -0.01, 0);
const KNOB = new THREE.Vector3(PANEL_X - 0.012, 0.062, FRONT + 0.02);

/** rettangolo con angoli arrotondati */
function rrect(w: number, h: number, r: number, ox = 0, oy = 0) {
  const s = new THREE.Shape();
  const x = -w / 2 + ox;
  const y = -h / 2 + oy;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

/** lastra arrotondata estrusa con un filo di smusso, eventualmente con un foro al centro */
function slab(w: number, h: number, d: number, r: number, bevel: number, hole?: { w: number; h: number; r: number }) {
  const s = rrect(w - bevel * 2, h - bevel * 2, Math.max(0.001, r - bevel));
  if (hole) {
    const pts = rrect(hole.w + bevel * 2, hole.h + bevel * 2, hole.r + bevel).getPoints(16).reverse();
    s.holes.push(new THREE.Path(pts));
  }
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.0001, d - bevel * 2), bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 4, curveSegments: 16 });
  g.translate(0, 0, -(d - bevel * 2) / 2);
  g.computeVertexNormals();
  return g;
}

/** griglia dell'altoparlante: fessure orizzontali fitte su metallo spazzolato */
function grilleTexture(rows: number) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const x = c.getContext('2d')!;
  x.fillStyle = '#a7a39b';
  x.fillRect(0, 0, 256, 256);
  const step = 256 / rows;
  for (let i = 0; i < rows; i++) {
    const y = i * step + step * 0.35;
    x.fillStyle = '#2a2826';
    x.fillRect(0, y, 256, step * 0.42);
    x.fillStyle = 'rgba(255,255,255,0.35)';
    x.fillRect(0, y + step * 0.42, 256, 1);
  }
  for (let i = 0; i < 1400; i++) {
    x.fillStyle = `rgba(255,255,255,${Math.random() * 0.06})`;
    x.fillRect(Math.random() * 256, Math.random() * 256, 30 + Math.random() * 60, 1);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** il riflesso del vetro bombato: una macchia di luce in alto a sinistra e i bordi più scuri */
function glareTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d')!;
  const g = x.createRadialGradient(80, 60, 4, 110, 100, 200);
  g.addColorStop(0, 'rgba(255,255,255,0.3)');
  g.addColorStop(0.35, 'rgba(255,255,255,0.07)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 256, 256);
  const v = x.createRadialGradient(128, 128, 90, 128, 128, 190);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(0,0,0,0.5)');
  x.fillStyle = v;
  x.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const pointer = {
  onPointerOver: () => (document.body.style.cursor = 'pointer'),
  onPointerOut: () => (document.body.style.cursor = ''),
};

function Screen() {
  const { size, gl } = useThree();
  const cv = useMemo(() => document.createElement('canvas'), []);
  const tex = useMemo(() => {
    const x = new THREE.CanvasTexture(cv);
    x.colorSpace = THREE.SRGBColorSpace;
    x.anisotropy = 8;
    return x;
  }, [cv]);
  const last = useRef<AsciiFrame | null>(null);
  const draw = () => {
    drawIntro(cv, size.width, size.height, 'tv', Math.min(1.5, gl.getPixelRatio()), last.current, G.power);
    tex.needsUpdate = true;
  };
  useEffect(() => {
    let live = true;
    draw();
    Promise.all([document.fonts.load('600 32px Archivo'), document.fonts.load('500 16px Archivo')]).then(() => live && draw());
    const off = onPower(draw);
    return () => {
      live = false;
      off();
    };
  }, [cv, tex, size.width, size.height, gl]);
  useAsciiFrames(introLayout(size.width, size.height).ascii, (f) => {
    last.current = f;
    if (G.power > 0) draw();
  });
  useEffect(() => () => tex.dispose(), [tex]);
  return (
    <mesh
      position={[SX, SY, SZ]}
      onClick={(e) => {
        e.stopPropagation();
        if (G.power >= 1) enter();
        else powerOn(true);
      }}
      {...pointer}
    >
      <planeGeometry args={[SW, SH]} />
      <meshBasicMaterial map={tex} toneMapped={false} />
    </mesh>
  );
}

type Mats = Record<'knob' | 'cap' | 'ring' | 'mark', THREE.Material>;

/** manopola: corpo scuro, cappuccio argentato con la tacca */
function Knob({ r, at, power, mat }: { r: number; at: [number, number, number]; power?: boolean; mat: Mats }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(() => {
    // la manopola gira mentre la TV si accende
    if (power && ref.current) ref.current.rotation.z = THREE.MathUtils.lerp(0.9, -0.7, Math.min(1, G.power * 1.6));
  });
  const click = power
    ? {
        onClick: (e: { stopPropagation: () => void }) => {
          e.stopPropagation();
          powerOn(true);
        },
        ...pointer,
      }
    : {};
  return (
    <group position={at} {...click}>
      <mesh material={mat.ring} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -0.002]}>
        <cylinderGeometry args={[r * 1.18, r * 1.18, 0.004, 40]} />
      </mesh>
      <group ref={ref} rotation={[0, 0, power ? 0.9 : 0.3]}>
        <mesh material={mat.knob} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.011]}>
          <cylinderGeometry args={[r, r * 1.04, 0.022, 28]} />
        </mesh>
        <mesh material={mat.cap} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.0225]}>
          <cylinderGeometry args={[r * 0.78, r * 0.8, 0.002, 40]} />
        </mesh>
        <mesh material={mat.mark} position={[0, r * 0.4, 0.0238]}>
          <boxGeometry args={[r * 0.12, r * 0.7, 0.0008]} />
        </mesh>
      </group>
    </group>
  );
}

function TV() {
  const m = useMemo(() => {
    const body = new THREE.MeshPhysicalMaterial({ color: '#1d1b19', roughness: 0.55, metalness: 0.05, clearcoat: 0.35, clearcoatRoughness: 0.4 });
    const bezel = new THREE.MeshPhysicalMaterial({ color: '#121110', roughness: 0.45, metalness: 0.1, clearcoat: 0.5, clearcoatRoughness: 0.3 });
    const trim = new THREE.MeshPhysicalMaterial({ color: '#c9c3b8', roughness: 0.35, metalness: 0.85 });
    const panel = new THREE.MeshStandardMaterial({ color: '#232120', roughness: 0.7, metalness: 0.1 });
    const back = new THREE.MeshStandardMaterial({ color: '#171615', roughness: 0.85, metalness: 0 });
    const grilleS = new THREE.MeshStandardMaterial({ map: grilleTexture(12), roughness: 0.55, metalness: 0.25 });
    const grilleL = new THREE.MeshStandardMaterial({ map: grilleTexture(30), roughness: 0.55, metalness: 0.25 });
    const knob = new THREE.MeshStandardMaterial({ color: '#141312', roughness: 0.5, metalness: 0.2 });
    const cap = new THREE.MeshPhysicalMaterial({ color: '#d7d2c8', roughness: 0.25, metalness: 0.95 });
    const ring = new THREE.MeshStandardMaterial({ color: '#2c2a28', roughness: 0.6, metalness: 0.3 });
    const mark = new THREE.MeshBasicMaterial({ color: '#ff7a5c' });
    const led = new THREE.MeshBasicMaterial({ color: '#5a2a20', toneMapped: false });
    const glare = new THREE.MeshBasicMaterial({ map: glareTexture(), transparent: true, depthWrite: false, toneMapped: false });
    return { body, bezel, trim, panel, back, grilleS, grilleL, knob, cap, ring, mark, led, glare };
  }, []);
  const g = useMemo(
    () => ({
      cab: slab(W, H, DF, 0.03, 0.012),
      // cornice dello schermo: un foro con angoli molto tondi, come i tubi dell'epoca
      frame: slab(SW + 0.05, SH + 0.05, 0.012, 0.03, 0.004, { w: SW, h: SH, r: 0.03 }),
      trim: slab(SW + 0.066, SH + 0.066, 0.004, 0.036, 0.0015, { w: SW + 0.046, h: SH + 0.046, r: 0.032 }),
      panel: slab(0.15, H - 0.05, 0.006, 0.012, 0.002),
      grilleS: slab(0.13, 0.055, 0.003, 0.006, 0.001),
      grilleL: slab(0.13, 0.13, 0.003, 0.006, 0.001),
    }),
    [],
  );
  const glow = useRef<THREE.PointLight>(null);
  useFrame(() => {
    const p = G.power;
    m.led.color.set(p > 0 ? '#ff7a5c' : '#5a2a20');
    if (glow.current) glow.current.intensity = p * 0.9 * (1 - G.intro);
    m.glare.opacity = 1 - Math.min(1, G.intro * 1.4);
  });
  const PX = PANEL_X;
  return (
    <group>
      {/* cassa */}
      <mesh geometry={g.cab} material={m.body} />
      {/* il retro si stringe come il tubo */}
      <group position={[0, 0.005, -DF / 2 - 0.1]} scale={[1.3, 1, 1]}>
        <mesh material={m.back} rotation={[Math.PI / 2, Math.PI / 4, 0]}>
          <cylinderGeometry args={[0.25, 0.15, 0.2, 4, 1]} />
        </mesh>
      </group>
      {/* cornice e schermo */}
      <mesh geometry={g.trim} material={m.trim} position={[SX, SY, FRONT + 0.0008]} />
      <mesh geometry={g.frame} material={m.bezel} position={[SX, SY, FRONT + 0.0025]} />
      <Screen />
      <mesh material={m.glare} position={[SX, SY, SZ + 0.0008]}>
        <planeGeometry args={[SW, SH]} />
      </mesh>
      {/* pannello di destra: griglia piccola, manopole, griglia grande */}
      <mesh geometry={g.panel} material={m.panel} position={[PX, 0, FRONT + 0.001]} />
      <mesh geometry={g.grilleS} material={m.trim} position={[PX, 0.15, FRONT + 0.0045]} />
      <mesh material={m.grilleS} position={[PX, 0.15, FRONT + 0.0062]}>
        <planeGeometry args={[0.122, 0.047]} />
      </mesh>
      <mesh geometry={g.grilleL} material={m.trim} position={[PX, -0.105, FRONT + 0.0045]} />
      <mesh material={m.grilleL} position={[PX, -0.105, FRONT + 0.0062]}>
        <planeGeometry args={[0.122, 0.122]} />
      </mesh>
      <Knob r={0.026} at={[KNOB.x, KNOB.y, FRONT + 0.004]} power mat={m} />
      <Knob r={0.021} at={[PX - 0.012, -0.012, FRONT + 0.004]} mat={m} />
      {[0.085, 0.04, -0.005].map((y) => (
        <mesh key={y} material={m.knob} position={[PX + 0.052, y, FRONT + 0.008]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.0065, 0.0065, 0.012, 20]} />
        </mesh>
      ))}
      {/* spia dell'accensione */}
      <mesh material={m.led} position={[PX + 0.052, 0.122, FRONT + 0.0045]}>
        <circleGeometry args={[0.0035, 20]} />
      </mesh>
      {/* piedini */}
      {[-1, 1].map((sx) => (
        <mesh key={sx} material={m.knob} position={[sx * (W / 2 - 0.07), -H / 2 - 0.008, 0]}>
          <boxGeometry args={[0.07, 0.016, DF * 0.8]} />
        </mesh>
      ))}
      {/* la luce dello schermo acceso sul davanti */}
      <pointLight ref={glow} position={[SX, SY, FRONT + 0.25]} intensity={0} distance={1.4} color="#ffd9c8" />
    </group>
  );
}

function Rig() {
  const { camera, size, pointer: ptr } = useThree();
  const t = useMemo(() => ({ far: new THREE.Vector3(), near: new THREE.Vector3(), pos: new THREE.Vector3(), tgt: new THREE.Vector3(), sway: new THREE.Vector2(), farT: new THREE.Vector3(), k: new THREE.Vector3() }), []);
  const root = document.documentElement;
  useFrame((st, dt) => {
    const cam = camera as THREE.PerspectiveCamera;
    if (cam.fov !== FOV || cam.near !== 0.01) {
      cam.fov = FOV;
      cam.near = 0.01;
      cam.updateProjectionMatrix();
    }
    const asp = size.width / size.height;
    const tanV = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    // vicino: lo schermo copre la finestra, combacia sul lato "stretto"
    const visH = asp < ASPECT.tv ? SH : SW / asp;
    t.near.copy(CENTER).addScaledVector(NORMAL, visH / 2 / tanV);
    // lontano: quasi di fronte, un filo da destra e dall'alto; sui telefoni la TV riempie la larghezza
    const fill = asp < 1 ? 0.86 : 0.5;
    const span = (W * 1.08) / fill;
    const dFar = span / 2 / (tanV * Math.min(asp, 1.9));
    const yaw = THREE.MathUtils.degToRad(asp < 1 ? 10 : 16);
    const el = THREE.MathUtils.degToRad(7);
    t.farT.copy(MID);
    t.far.set(Math.sin(yaw) * Math.cos(el), Math.sin(el), Math.cos(yaw) * Math.cos(el)).multiplyScalar(dFar).add(t.farT);

    const e = G.intro;
    const away = Math.pow(1 - e, 2);
    t.sway.lerp(ptr, 1 - Math.exp(-dt * 3));
    t.pos.lerpVectors(t.far, t.near, e);
    t.pos.x += Math.sin(e * Math.PI) * 0.05;
    t.pos.y += Math.sin(e * Math.PI) * 0.02;
    const time = st.clock.elapsedTime;
    t.pos.x += (t.sway.x * 0.08 + Math.sin(time * 0.5) * 0.01) * away;
    t.pos.y += (t.sway.y * 0.045 + Math.sin(time * 0.7) * 0.008) * away;
    t.tgt.lerpVectors(t.farT, CENTER, e);
    cam.position.copy(t.pos);
    cam.lookAt(t.tgt);
    cam.updateMatrixWorld();
    // dove sta la manopola sullo schermo: lì si appoggia l'etichetta "accendi"
    t.k.copy(KNOB).project(cam);
    root.style.setProperty('--knob-x', `${(((t.k.x + 1) / 2) * size.width).toFixed(1)}px`);
    root.style.setProperty('--knob-y', `${(((1 - t.k.y) / 2) * size.height).toFixed(1)}px`);
  });
  return null;
}

/** ombra morbida dipinta: un alone ovale sotto la TV */
function Shadow() {
  const tex = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const x = c.getContext('2d')!;
    const g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, 'rgba(0, 0, 0, 0.75)');
    g.addColorStop(0.5, 'rgba(0, 0, 0, 0.35)');
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 256, 256);
    return new THREE.CanvasTexture(c);
  }, []);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -H / 2 - 0.06, 0]}>
      <planeGeometry args={[1.0, 0.6]} />
      <meshBasicMaterial map={tex} transparent depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

export function Scene() {
  G.mobile = false;
  return (
    <>
      <color attach="background" args={[BG]} />
      <Rig />
      <hemisphereLight args={['#ffffff', '#3a3631', 0.55]} />
      <directionalLight position={[-1.2, 2.2, 2]} intensity={1.0} />
      <directionalLight position={[2, 0.6, -1]} intensity={0.6} color="#ffd8c8" />
      <Environment resolution={256} frames={1}>
        <color attach="background" args={['#1c1b1a']} />
        <Lightformer form="rect" intensity={2.4} color="#ffffff" position={[0, 3, 0]} rotation-x={Math.PI / 2} scale={[4, 4, 1]} />
        <Lightformer form="rect" intensity={1.4} color="#ffffff" position={[-3, 1, 1.5]} rotation-y={Math.PI / 2.5} scale={[3, 1.2, 1]} />
        <Lightformer form="rect" intensity={1.1} color="#fff1e4" position={[3, 1.2, 1]} rotation-y={-Math.PI / 2.5} scale={[3, 1, 1]} />
        <Lightformer form="rect" intensity={0.7} color="#ffffff" position={[0, 0.6, 3]} scale={[4, 0.6, 1]} />
      </Environment>
      <TV />
      <Shadow />
    </>
  );
}
