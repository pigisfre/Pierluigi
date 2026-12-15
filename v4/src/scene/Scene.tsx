// Un portatile sottile in alluminio, sospeso nel buio: niente scrivania, niente oggetti,
// solo luce da studio e un'ombra morbida sotto. Modello generico, nessun marchio.
// Scorrendo, la camera gira attorno al portatile e arriva dritta sullo schermo finché lo
// copre tutto: lì il sito prende il posto del 3D.
import * as THREE from 'three';
import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { G } from '../state';
import { enter } from '../nav';
import { ASPECT, drawIntro, introLayout } from '../intro';
import { useAsciiFrames } from '../useAscii';
import type { AsciiFrame } from '../ascii';

const FOV = 30;
const BG = '#151412';

// misure in metri, proporzioni di un 13 pollici sottile
const W = 0.304;
const D = 0.215;
const T = 0.0105; // spessore della base
const LT = 0.0042; // spessore del coperchio
const LH = 0.206; // altezza del coperchio
const SW = 0.284; // schermo 16:10
const SH = SW / ASPECT.laptop;
const LIFT = LH - 0.0075 - SH / 2; // centro dello schermo, misurato dalla cerniera lungo il coperchio
const TILT = -0.24; // coperchio aperto di poco più di 100°
const PIVOT = new THREE.Vector3(0, T, -D / 2 + 0.006);
const UP = new THREE.Vector3(0, Math.cos(TILT), Math.sin(TILT));
const NORMAL = new THREE.Vector3(0, -Math.sin(TILT), Math.cos(TILT));
const CENTER = PIVOT.clone().addScaledVector(UP, LIFT).addScaledVector(NORMAL, LT / 2 + 0.0011);
const MID = new THREE.Vector3(0, 0.07, -0.01);

/** rettangolo con angoli arrotondati, estruso con un filo di smusso */
function slab(w: number, d: number, h: number, r: number, bevel: number) {
  const s = new THREE.Shape();
  const x = -w / 2 + bevel;
  const y = -d / 2 + bevel;
  const ww = w - bevel * 2;
  const dd = d - bevel * 2;
  const rr = r - bevel;
  s.moveTo(x + rr, y);
  s.lineTo(x + ww - rr, y);
  s.quadraticCurveTo(x + ww, y, x + ww, y + rr);
  s.lineTo(x + ww, y + dd - rr);
  s.quadraticCurveTo(x + ww, y + dd, x + ww - rr, y + dd);
  s.lineTo(x + rr, y + dd);
  s.quadraticCurveTo(x, y + dd, x, y + dd - rr);
  s.lineTo(x, y + rr);
  s.quadraticCurveTo(x, y, x + rr, y);
  const g = new THREE.ExtrudeGeometry(s, { depth: h - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 4, curveSegments: 14 });
  g.translate(0, 0, -(h - bevel * 2) / 2);
  g.computeVertexNormals();
  return g;
}

/** disposizione dei tasti: larghezze in unità, file dall'alto (fila funzioni) in basso */
const ROWS: { h: number; keys: number[] }[] = [
  { h: 0.55, keys: Array(14).fill(1) },
  { h: 1, keys: [...Array(13).fill(1), 1.45] },
  { h: 1, keys: [1.45, ...Array(13).fill(1)] },
  { h: 1, keys: [1.75, ...Array(11).fill(1), 1.75] },
  { h: 1, keys: [2.3, ...Array(10).fill(1), 2.3] },
  { h: 1, keys: [1, 1, 1, 1.25, 5.1, 1.25, 1, 3] },
];

function Keyboard({ mat }: { mat: THREE.Material }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const geo = useMemo(() => new RoundedBoxGeometry(1, 1, 1, 2, 0.18), []);
  const list = useMemo(() => {
    const kbW = 0.268;
    const gap = 0.0026;
    const unitH = 0.0158;
    const out: { x: number; z: number; w: number; d: number }[] = [];
    let z = -D / 2 + 0.019;
    for (const row of ROWS) {
      const units = row.keys.reduce((a, b) => a + b, 0);
      const u = (kbW - gap * (row.keys.length - 1)) / units;
      const d = unitH * row.h;
      let x = -kbW / 2;
      row.keys.forEach((k, i) => {
        const w = u * k + gap * (k - 1) * 0;
        const last = i === row.keys.length - 1 && k === 3 && row === ROWS[5];
        if (last) {
          // frecce: tre in basso a mezza altezza, una sopra
          const aw = (w - gap * 2) / 3;
          for (let a = 0; a < 3; a++) out.push({ x: x + aw / 2 + a * (aw + gap), z: z + d * 0.75, w: aw, d: d / 2 - gap / 2 });
          out.push({ x: x + aw * 1.5 + gap, z: z + d * 0.25 - gap / 4, w: aw, d: d / 2 - gap / 2 });
        } else out.push({ x: x + w / 2, z: z + d / 2, w, d });
        x += w + gap;
      });
      z += d + gap;
    }
    return out;
  }, []);
  useEffect(() => {
    const m = new THREE.Matrix4();
    list.forEach((k, i) => {
      m.compose(new THREE.Vector3(k.x, T + 0.0003, k.z), new THREE.Quaternion(), new THREE.Vector3(k.w, 0.0009, k.d));
      ref.current!.setMatrixAt(i, m);
    });
    ref.current!.instanceMatrix.needsUpdate = true;
  }, [list]);
  return <instancedMesh ref={ref} args={[geo, mat, list.length]} />;
}

function Screen() {
  const { size, gl } = useThree();
  const cv = useMemo(() => document.createElement('canvas'), []);
  const tex = useMemo(() => {
    const x = new THREE.CanvasTexture(cv);
    x.colorSpace = THREE.SRGBColorSpace;
    x.anisotropy = 8;
    return x;
  }, [cv]);
  // il nome in ASCII si muove: lo schermo si ridipinge a ogni fotogramma
  const last = useRef<AsciiFrame | null>(null);
  const draw = () => {
    drawIntro(cv, size.width, size.height, 'laptop', Math.min(1.5, gl.getPixelRatio()), last.current);
    tex.needsUpdate = true;
  };
  useEffect(() => {
    let live = true;
    draw();
    Promise.all([document.fonts.load('600 32px Archivo'), document.fonts.load('500 16px Archivo')]).then(() => live && draw());
    return () => {
      live = false;
    };
  }, [cv, tex, size.width, size.height, gl]);
  useAsciiFrames(introLayout(size.width, size.height).ascii, (f) => {
    last.current = f;
    draw();
  });
  useEffect(() => () => tex.dispose(), [tex]);
  return (
    <mesh
      position={[0, LIFT, LT / 2 + 0.0011]}
      onClick={(e) => {
        e.stopPropagation();
        enter();
      }}
      onPointerOver={() => (document.body.style.cursor = 'pointer')}
      onPointerOut={() => (document.body.style.cursor = '')}
    >
      <planeGeometry args={[SW, SH]} />
      <meshBasicMaterial map={tex} toneMapped={false} />
    </mesh>
  );
}

function Laptop() {
  const m = useMemo(() => {
    const alu = new THREE.MeshPhysicalMaterial({ color: '#e4e5e7', metalness: 1, roughness: 0.3, clearcoat: 0.2, clearcoatRoughness: 0.35 });
    const deck = new THREE.MeshPhysicalMaterial({ color: '#d9dadc', metalness: 1, roughness: 0.4 });
    const key = new THREE.MeshStandardMaterial({ color: '#f7f7f6', roughness: 0.6, metalness: 0 });
    const pad = new THREE.MeshPhysicalMaterial({ color: '#e0e1e3', metalness: 0.9, roughness: 0.2, clearcoat: 0.6, clearcoatRoughness: 0.15 });
    const glass = new THREE.MeshPhysicalMaterial({ color: '#050505', metalness: 0, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 0.3 });
    const dark = new THREE.MeshStandardMaterial({ color: '#2a2b2e', metalness: 0.6, roughness: 0.5 });
    const shade = new THREE.MeshBasicMaterial({ color: '#9fa0a4', transparent: true, opacity: 0.35 });
    return { alu, deck, key, pad, glass, dark, shade };
  }, []);
  const g = useMemo(
    () => ({
      base: slab(W, D, T, 0.016, 0.0028),
      lid: slab(W, LH, LT, 0.014, 0.0016),
      glass: slab(W - 0.003, LH - 0.003, 0.0006, 0.0125, 0.0002),
      pad: slab(0.118, 0.074, 0.0006, 0.006, 0.0002),
      lip: slab(0.06, 0.012, 0.004, 0.004, 0.001),
    }),
    [],
  );
  return (
    <group>
      {/* base: lastra piatta, angoli tondi; il piano dei tasti è lo stesso alluminio */}
      <mesh geometry={g.base} material={m.alu} rotation={[-Math.PI / 2, 0, 0]} position={[0, T / 2, 0]} />
      {/* ombra leggera tra i tasti */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, T + 0.00005, -D / 2 + 0.019 + 0.052]} material={m.shade}>
        <planeGeometry args={[0.272, 0.108]} />
      </mesh>
      <Keyboard mat={m.key} />
      <mesh geometry={g.pad} material={m.pad} rotation={[-Math.PI / 2, 0, 0]} position={[0, T + 0.0001, D / 2 - 0.012 - 0.037]} />
      {/* incavo per aprire il coperchio, sul bordo anteriore */}
      <mesh geometry={g.lip} material={m.deck} rotation={[-Math.PI / 2, 0, 0]} position={[0, T - 0.0012, D / 2 - 0.0035]} />
      {/* piedini */}
      {[
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ].map(([sx, sz], i) => (
        <mesh key={i} material={m.dark} position={[sx * (W / 2 - 0.022), -0.0008, sz * (D / 2 - 0.022)]}>
          <cylinderGeometry args={[0.0055, 0.0055, 0.0016, 24]} />
        </mesh>
      ))}
      {/* cerniera */}
      <mesh material={m.dark} position={[0, T - 0.0008, -D / 2 + 0.006]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.0034, 0.0034, W - 0.07, 24]} />
      </mesh>
      {/* coperchio: guscio, vetro nero a filo, schermo */}
      <group position={PIVOT} rotation={[TILT, 0, 0]}>
        <mesh geometry={g.lid} material={m.alu} position={[0, LH / 2, 0]} />
        <mesh geometry={g.glass} material={m.glass} position={[0, LH / 2 + 0.0002, LT / 2 + 0.0001]} />
        <Screen />
      </group>
    </group>
  );
}

function Rig() {
  const { camera, size, pointer } = useThree();
  const t = useMemo(() => ({ far: new THREE.Vector3(), near: new THREE.Vector3(), pos: new THREE.Vector3(), tgt: new THREE.Vector3(), sway: new THREE.Vector2(), farT: new THREE.Vector3() }), []);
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
    const visH = asp < ASPECT.laptop ? SH : SW / asp;
    t.near.copy(CENTER).addScaledVector(NORMAL, visH / 2 / tanV);
    // lontano: tre quarti dall'alto a sinistra, il portatile occupa metà finestra (di più sui telefoni)
    const fill = asp < 1 ? 0.66 : 0.44;
    const span = 0.36 / fill;
    const dFar = span / 2 / (tanV * Math.min(asp, 1.9));
    const yaw = THREE.MathUtils.degToRad(asp < 1 ? -22 : -30);
    const el = THREE.MathUtils.degToRad(24);
    t.farT.copy(MID).add(new THREE.Vector3(0, asp < 1 ? 0.0 : 0.012, 0));
    t.far.set(Math.sin(yaw) * Math.cos(el), Math.sin(el), Math.cos(yaw) * Math.cos(el)).multiplyScalar(dFar).add(t.farT);

    const e = G.intro;
    const away = Math.pow(1 - e, 2);
    t.sway.lerp(pointer, 1 - Math.exp(-dt * 3));
    t.pos.lerpVectors(t.far, t.near, e);
    // a metà strada un arco largo, non una linea retta
    t.pos.x += Math.sin(e * Math.PI) * -0.06;
    t.pos.y += Math.sin(e * Math.PI) * 0.03;
    // sospeso: oscilla appena e segue il mouse, solo da lontano
    const time = st.clock.elapsedTime;
    t.pos.x += (t.sway.x * 0.06 + Math.sin(time * 0.5) * 0.008) * away;
    t.pos.y += (t.sway.y * 0.035 + Math.sin(time * 0.7) * 0.006) * away;
    t.tgt.lerpVectors(t.farT, CENTER, e);
    cam.position.copy(t.pos);
    cam.lookAt(t.tgt);
  });
  return null;
}

/** ombra morbida dipinta: un alone ovale sotto il portatile */
function Shadow() {
  const tex = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const x = c.getContext('2d')!;
    const g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, 'rgba(0, 0, 0, 0.7)');
    g.addColorStop(0.45, 'rgba(0, 0, 0, 0.35)');
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 256, 256);
    return new THREE.CanvasTexture(c);
  }, []);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.035, 0.01]}>
      <planeGeometry args={[0.46, 0.34]} />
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
      <hemisphereLight args={['#ffffff', '#3a3631', 0.7]} />
      <directionalLight position={[-1, 2.5, 1.6]} intensity={1.1} />
      <Environment resolution={256} frames={1}>
        <color attach="background" args={['#dcdcde']} />
        <Lightformer form="rect" intensity={3} color="#ffffff" position={[0, 3, 0]} rotation-x={Math.PI / 2} scale={[4, 4, 1]} />
        <Lightformer form="rect" intensity={1.6} color="#ffffff" position={[-3, 1, 1.5]} rotation-y={Math.PI / 2.5} scale={[3, 1.2, 1]} />
        <Lightformer form="rect" intensity={1.2} color="#fff6ea" position={[3, 1.2, 1]} rotation-y={-Math.PI / 2.5} scale={[3, 1, 1]} />
        <Lightformer form="rect" intensity={0.6} color="#ffffff" position={[0, 0.6, 3]} scale={[4, 0.6, 1]} />
      </Environment>
      <Laptop />
      {/* il portatile non poggia su nulla: l'ombra sta qualche centimetro più in basso */}
      <Shadow />
    </>
  );
}
