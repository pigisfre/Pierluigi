import { useMemo, useRef } from 'react';
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { chapter, goTo, introOut } from '../scroll';
import type { ChapterId } from '../content';
import { heroPos, isMobile, lerp, lineupSlot, reducedMotion, smooth } from './poses';

// Segnaposto traslucidi per gli oggetti non ancora realizzati.
// Hanno già la forma dell'oggetto finale e lo stesso comportamento del laptop.

export type GhostKind = 'figure' | 'card' | 'vinyl' | 'sheet' | 'cards';

function Shape({ kind, mat }: { kind: GhostKind; mat: THREE.Material }) {
  const geo = useMemo(() => {
    switch (kind) {
      case 'card':
        return [new RoundedBoxGeometry(1.7, 1.05, 0.05, 3, 0.04)];
      case 'sheet':
        return [new RoundedBoxGeometry(1.25, 1.7, 0.03, 3, 0.012)];
      case 'cards':
        return [new RoundedBoxGeometry(0.85, 1.2, 0.04, 3, 0.05), new RoundedBoxGeometry(0.85, 1.2, 0.04, 3, 0.05)];
      case 'vinyl':
        return [new THREE.CylinderGeometry(0.85, 0.85, 0.04, 64), new THREE.CylinderGeometry(0.3, 0.3, 0.05, 48)];
      default:
        return [new THREE.CapsuleGeometry(0.42, 0.75, 8, 24), new THREE.SphereGeometry(0.3, 32, 16)];
    }
  }, [kind]);

  if (kind === 'figure')
    return (
      <group position={[0, -0.25, 0]}>
        <mesh geometry={geo[0]} material={mat} />
        <mesh geometry={geo[1]} material={mat} position={[0, 0.98, 0]} />
      </group>
    );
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

export function Ghost({ id, slot, kind }: { id: ChapterId; slot: number; kind: GhostKind }) {
  const group = useRef<THREE.Group>(null!);
  const size = useThree((s) => s.size);
  const st = useRef({ hover: false });
  const v = useMemo(() => ({ pos: new THREE.Vector3(), hero: new THREE.Vector3(), start: new THREE.Vector3() }), []);
  const mat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: '#cfd6e6',
        roughness: 0.15,
        metalness: 0,
        transmission: 0,
        transparent: true,
        opacity: 0.34,
        emissive: '#ff8a4c',
        emissiveIntensity: 0.06,
        depthWrite: false,
      }),
    [],
  );

  useFrame((state, dt) => {
    const g = group.current;
    const mobile = isMobile(size.width, size.height);
    const t = state.clock.elapsedTime;
    const c = chapter(id);
    const io = introOut();
    let scale: number;
    let yaw: number;
    let visible: boolean;
    if (c.enter > 0) {
      const e = smooth(c.enter);
      heroPos(mobile, v.hero);
      v.start.set(mobile ? 0 : 3.6, -4.2, 0);
      v.pos.lerpVectors(v.start, v.hero, e);
      const l = smooth(c.leave);
      v.pos.y += l * 4.8;
      scale = (mobile ? 0.95 : 1.35) * (1 - 0.25 * l);
      yaw = t * 0.45 + (1 - e) * 2.4;
      visible = c.leave < 1;
    } else {
      lineupSlot(slot, mobile, v.pos);
      v.pos.y -= smooth(io) * 3.6;
      scale = 0.52 * (st.current.hover ? 1.12 : 1);
      yaw = Math.sin(t * 0.6 + slot) * 0.35;
      visible = io < 1;
    }
    v.pos.y += Math.sin(t * 1.3 + slot * 0.7) * 0.05;
    const k = reducedMotion() ? 1 : 1 - Math.exp(-dt * 7);
    g.visible = visible;
    g.position.lerp(v.pos, k);
    g.rotation.y = lerp(g.rotation.y, yaw, k);
    g.scale.setScalar(lerp(g.scale.x, scale, k));
    mat.opacity = st.current.hover ? 0.5 : 0.34;
  });

  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (group.current.visible) goTo(id);
  };

  return (
    <group
      ref={group}
      onClick={onClick}
      onPointerOver={(e) => {
        e.stopPropagation();
        st.current.hover = true;
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        st.current.hover = false;
        document.body.style.cursor = '';
      }}
    >
      <Shape kind={kind} mat={mat} />
    </group>
  );
}
