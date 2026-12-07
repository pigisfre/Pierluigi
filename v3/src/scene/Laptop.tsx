import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { goTo } from '../scroll';
import { makeEmblem, makeScreens, SCREEN_ORDER, type ScreenKind } from './screens';
import { applyPose, carTo, CAR, isMobile, lerp, newPose, objectPose, reducedMotion, smooth, type ObjCfg } from './poses';

// Laptop dei Progetti. Stile "videogioco": forme morbide e smussate, colori pieni,
// luce di contorno. Si muove con lo scroll: nella fila iniziale → protagonista → esce.

const W = 3.0; // larghezza
const D = 2.0; // profondità base
const T = 0.14; // spessore base
const LH = 1.95; // altezza coperchio
const LT = 0.07; // spessore coperchio
const HINGE_Y = T / 2 + 0.05;
const HINGE_Z = -D / 2 + 0.05;
const OPEN = -0.3;
const CLOSED = Math.PI / 2 - 0.015;

const SLOT = 1; // posizione nella giostra (dopo "La persona")

// passi: 0 chiuso (si vede il monogramma), 1 Kiosk, 2 Enterprise, 3 stack, poi manifesto
const CFG: ObjCfg = {
  car: 0.5,
  hero: 1.36,
  heroM: 0.92,
  mani: 0.95,
  fin: 0.42,
  yaw: [-0.95, -0.5, -0.22, 0.45],
  byStep: true,
  pitch: 0.28,
  roll: -0.2,
  base: T / 2,
  heroOff: [0, -0.7, 0],
};

const COLORS = {
  body: '#4b5468',
  key: '#1c1f26',
  accent: '#ff6b2c',
  pad: '#3d4556',
  bezel: '#0c0d10',
};

export function Laptop() {
  const group = useRef<THREE.Group>(null!);
  const lid = useRef<THREE.Group>(null!);
  const screenMat = useRef<THREE.MeshBasicMaterial>(null!);
  const size = useThree((s) => s.size);
  const screens = useMemo(() => makeScreens(), []);
  const emblem = useMemo(() => makeEmblem(), []);
  const st = useRef({ kind: 'boot' as ScreenKind, flash: 0, hover: false });
  const pose = useMemo(() => newPose(), []);

  const geo = useMemo(() => {
    const base = new RoundedBoxGeometry(W, T, D, 4, 0.065);
    const lidG = new RoundedBoxGeometry(W, LH, LT, 4, 0.03);
    const key = new RoundedBoxGeometry(0.17, 0.05, 0.165, 2, 0.02);
    const space = new RoundedBoxGeometry(0.97, 0.05, 0.165, 2, 0.02);
    const pad = new RoundedBoxGeometry(1.05, 0.01, 0.6, 2, 0.004);
    return { base, lid: lidG, key, space, pad };
  }, []);

  const mats = useMemo(
    () => ({
      body: new THREE.MeshPhysicalMaterial({
        color: COLORS.body,
        metalness: 0.55,
        roughness: 0.3,
        clearcoat: 0.6,
        clearcoatRoughness: 0.25,
      }),
      key: new THREE.MeshStandardMaterial({ color: COLORS.key, roughness: 0.55, metalness: 0.1 }),
      accent: new THREE.MeshStandardMaterial({
        color: COLORS.accent,
        roughness: 0.4,
        emissive: COLORS.accent,
        emissiveIntensity: 0.35,
      }),
      pad: new THREE.MeshStandardMaterial({ color: COLORS.pad, roughness: 0.25, metalness: 0.3 }),
      bezel: new THREE.MeshStandardMaterial({ color: COLORS.bezel, roughness: 0.35, metalness: 0.2 }),
      emblem: new THREE.MeshStandardMaterial({
        map: emblem,
        transparent: true,
        emissive: COLORS.accent,
        emissiveMap: emblem,
        emissiveIntensity: 0.8,
        roughness: 0.3,
      }),
    }),
    [emblem],
  );

  // tastiera: 5 file × 13 tasti, con barra spaziatrice e due tasti accento
  const keys = useMemo(() => {
    const rows = 5;
    const cols = 13;
    const pitch = 0.205;
    const z0 = -0.8;
    const list: { x: number; z: number; accent: boolean }[] = [];
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) {
        if (r === rows - 1 && c >= 4 && c <= 8) continue; // spazio
        list.push({
          x: (c - (cols - 1) / 2) * pitch,
          z: z0 + r * pitch,
          accent: (r === 0 && c === 0) || (r === 2 && c === cols - 1),
        });
      }
    return { list, pitch, z0, rows };
  }, []);

  const keyMesh = useRef<THREE.InstancedMesh>(null!);
  useEffect(() => {
    const m = new THREE.Matrix4();
    let i = 0;
    for (const k of keys.list) {
      if (k.accent) continue;
      m.setPosition(k.x, T / 2 + 0.012, k.z);
      keyMesh.current.setMatrixAt(i++, m);
    }
    keyMesh.current.count = i;
    keyMesh.current.instanceMatrix.needsUpdate = true;
  }, [keys]);

  useFrame((state, dt) => {
    const mobile = isMobile(size.width, size.height);
    const t = state.clock.elapsedTime;
    objectPose(SLOT, 'progetti', mobile, t, state.pointer, CFG, pose);

    // coperchio: chiuso mentre arriva e al passo 0, si apre al passo "Kiosk"
    let closed = 0;
    if (pose.mode === 'hero') {
      closed = pose.ps < 0.8 ? pose.e : 1 - smooth((pose.ps - 0.8) / 0.5);
    }
    if (pose.mode === 'hero' || pose.mode === 'car') {
      // da chiuso si inclina verso di noi per mostrare il monogramma
      pose.pitch += closed * 0.7;
    }
    if (st.current.hover && pose.mode !== 'hero') pose.scale *= 1.08;
    applyPose(group.current, pose, dt);
    const k = reducedMotion() ? 1 : 1 - Math.exp(-dt * 7);
    lid.current.rotation.x = lerp(lid.current.rotation.x, lerp(OPEN, CLOSED, closed), k);

    // schermo: cambia schermata a ogni passo, con un breve lampo
    const kind = pose.mode === 'hero' ? SCREEN_ORDER[Math.min(SCREEN_ORDER.length - 1, pose.step)] : 'boot';
    if (kind !== st.current.kind) {
      st.current.kind = kind;
      st.current.flash = 1;
      screenMat.current.map = screens[kind];
      screenMat.current.needsUpdate = true;
    }
    st.current.flash = Math.max(0, st.current.flash - dt * 3.5);
    screenMat.current.color.setScalar(1 - 0.75 * st.current.flash);
  });

  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (!group.current.visible) return;
    if (pose.mode === 'hero' && pose.e > 0.6) window.dispatchEvent(new Event('open-projects'));
    else if (pose.mode === 'car' && pose.front < 0.9) carTo(SLOT);
    else goTo('progetti');
  };
  const onOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    st.current.hover = true;
    CAR.hover = true;
    document.body.style.cursor = 'pointer';
  };
  const onOut = () => {
    st.current.hover = false;
    CAR.hover = false;
    document.body.style.cursor = '';
  };

  const accentKeys = keys.list.filter((k) => k.accent);
  const spaceZ = keys.z0 + (keys.rows - 1) * keys.pitch;

  return (
    <group ref={group} onClick={onClick} onPointerOver={onOver} onPointerOut={onOut}>
      {/* base */}
      <mesh geometry={geo.base} material={mats.body} />
      <instancedMesh ref={keyMesh} args={[geo.key, mats.key, keys.list.length]} />
      {accentKeys.map((k, i) => (
        <mesh key={i} geometry={geo.key} material={mats.accent} position={[k.x, T / 2 + 0.012, k.z]} />
      ))}
      <mesh geometry={geo.space} material={mats.key} position={[0, T / 2 + 0.012, spaceZ]} />
      <mesh geometry={geo.pad} material={mats.pad} position={[0, T / 2 + 0.003, 0.58]} />
      {/* led frontale */}
      <mesh position={[0, 0, D / 2 + 0.002]} material={mats.accent}>
        <boxGeometry args={[0.5, 0.025, 0.01]} />
      </mesh>
      {/* cerniera */}
      <mesh position={[0, HINGE_Y - 0.02, HINGE_Z]} rotation={[0, 0, Math.PI / 2]} material={mats.body}>
        <cylinderGeometry args={[0.055, 0.055, W * 0.82, 20]} />
      </mesh>
      {/* coperchio: ruota attorno alla cerniera */}
      <group ref={lid} position={[0, HINGE_Y, HINGE_Z]} rotation={[OPEN, 0, 0]}>
        <mesh geometry={geo.lid} material={mats.body} position={[0, LH / 2, -LT / 2]} />
        <mesh position={[0, LH / 2, 0.001]} material={mats.bezel}>
          <planeGeometry args={[W - 0.07, LH - 0.07]} />
        </mesh>
        <mesh position={[0, LH / 2 + 0.035, 0.003]}>
          <planeGeometry args={[W - 0.26, (W - 0.26) * (640 / 1024)]} />
          <meshBasicMaterial ref={screenMat} map={screens.boot} toneMapped={false} />
        </mesh>
        <mesh position={[0, LH / 2, -LT - 0.002]} rotation={[0, Math.PI, 0]} material={mats.emblem}>
          <planeGeometry args={[0.8, 0.8]} />
        </mesh>
      </group>
    </group>
  );
}
