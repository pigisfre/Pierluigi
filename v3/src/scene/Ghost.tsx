import { useMemo, useRef } from 'react';
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { goTo } from '../scroll';
import type { ChapterId } from '../content';
import { applyPose, CAR, carTo, isMobile, newPose, objectPose, type ObjCfg } from './poses';

const BASE: Record<GhostKind, number> = { card: 0.53, vinyl: 0.86, sheet: 0.86, cards: 0.62 };

// Segnaposto traslucidi per gli oggetti non ancora realizzati.
// Hanno già la forma dell'oggetto finale e lo stesso comportamento del laptop.

export type GhostKind = 'card' | 'vinyl' | 'sheet' | 'cards';

function Shape({ kind, mat }: { kind: GhostKind; mat: THREE.Material }) {
  const geo = useMemo(() => {
    switch (kind) {
      case 'sheet':
        return [new RoundedBoxGeometry(1.25, 1.7, 0.03, 3, 0.012)];
      case 'cards':
        return [new RoundedBoxGeometry(0.85, 1.2, 0.04, 3, 0.05), new RoundedBoxGeometry(0.85, 1.2, 0.04, 3, 0.05)];
      case 'vinyl':
        return [new THREE.CylinderGeometry(0.85, 0.85, 0.04, 64), new THREE.CylinderGeometry(0.3, 0.3, 0.05, 48)];
      default:
        return [new RoundedBoxGeometry(1.7, 1.05, 0.05, 3, 0.04)];
    }
  }, [kind]);

  if (kind === 'vinyl')
    return (
      <group rotation={[Math.PI / 2, 0, 0]}>
        <mesh geometry={geo[0]} material={mat} />
        <mesh geometry={geo[1]} material={mat} />
      </group>
    );
  if (kind === 'cards')
    return (
      <group>
        <mesh geometry={geo[0]} material={mat} position={[-0.3, 0, 0]} rotation={[0, 0, 0.18]} />
        <mesh geometry={geo[1]} material={mat} position={[0.3, 0.05, 0.06]} rotation={[0, 0, -0.14]} />
      </group>
    );
  return <mesh geometry={geo[0]} material={mat} />;
}

export function Ghost({ id, slot, kind, accent }: { id: ChapterId; slot: number; kind: GhostKind; accent: string }) {
  const group = useRef<THREE.Group>(null!);
  const size = useThree((s) => s.size);
  const st = useRef({ hover: false });
  const pose = useMemo(() => newPose(), []);
  const cfg = useMemo<ObjCfg>(
    () => ({
      car: 0.85,
      hero: 1.6,
      heroM: 1.0,
      mani: 1.1,
      fin: 0.55,
      yaw: [-0.7, 0.7],
      pitch: 0.15,
      roll: -0.15,
      base: BASE[kind],
    }),
    [kind],
  );
  const mat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: '#cfd6e6',
        roughness: 0.15,
        metalness: 0,
        transmission: 0,
        transparent: true,
        opacity: 0.34,
        emissive: accent,
        emissiveIntensity: 0.18,
        depthWrite: false,
      }),
    [accent],
  );

  useFrame((state, dt) => {
    const mobile = isMobile(size.width, size.height);
    objectPose(slot, id, mobile, state.clock.elapsedTime, state.pointer, cfg, pose);
    if (st.current.hover && pose.mode !== 'hero') pose.scale *= 1.08;
    applyPose(group.current, pose, dt);
    mat.opacity = st.current.hover ? 0.55 : 0.4;
  });

  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (!group.current.visible || pose.mode === 'hero') return;
    if (pose.mode === 'car' && pose.front < 0.9) carTo(slot);
    else goTo(id);
  };

  return (
    <group
      ref={group}
      onClick={onClick}
      onPointerOver={(e) => {
        e.stopPropagation();
        st.current.hover = true;
        CAR.hover = true;
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        st.current.hover = false;
        CAR.hover = false;
        document.body.style.cursor = '';
      }}
    >
      <Shape kind={kind} mat={mat} />
    </group>
  );
}
