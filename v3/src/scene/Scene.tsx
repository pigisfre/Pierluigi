import { useEffect, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import { Laptop } from './Laptop';
import { Avatar } from './Avatar';
import { Ghost, type GhostKind } from './Ghost';
import type { ChapterId } from '../content';
import { ORDER } from '../content';
import { chapter, introOut } from '../scroll';
import { isMobile, lineupSlot, smooth } from './poses';

const GHOSTS: { id: ChapterId; slot: number; kind: GhostKind }[] = [
  { id: 'contatti', slot: 2, kind: 'card' },
  { id: 'fuori-schermo', slot: 3, kind: 'vinyl' },
  { id: 'curriculum', slot: 4, kind: 'sheet' },
  { id: 'memory', slot: 5, kind: 'cards' },
];

/** distanza della camera in base al formato: su telefono deve entrare la griglia 3×2 */
function CameraRig() {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);
  useEffect(() => {
    const aspect = size.width / size.height;
    const minWidth = aspect < 0.8 ? 3.9 : 8.6;
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const dist = Math.max(7, minWidth / 2 / (tan * aspect));
    camera.position.set(0, 0.35, dist);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
  }, [camera, size]);
  return null;
}

/** posiziona le etichette HTML della fila iniziale sotto ogni oggetto */
function LineupLabels() {
  const camera = useThree((st) => st.camera);
  const size = useThree((st) => st.size);
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    const mobile = isMobile(size.width, size.height);
    const io = introOut();
    ORDER.forEach((id, i) => {
      const el = document.querySelector<HTMLElement>(`[data-lineup="${i}"]`);
      if (!el) return;
      lineupSlot(i, mobile, v);
      v.y -= 0.78 + smooth(io) * 3.6;
      v.project(camera);
      const x = ((v.x + 1) / 2) * size.width;
      const y = ((1 - v.y) / 2) * size.height;
      const o = Math.max(0, 1 - io * 2.5) * (chapter(id).enter > 0 ? 0 : 1);
      el.style.transform = `translate(-50%, -50%) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      el.style.opacity = o.toFixed(3);
      el.style.visibility = o < 0.02 ? 'hidden' : 'visible';
    });
  });
  return null;
}

export function Scene() {
  return (
    <>
      <CameraRig />
      <LineupLabels />
      <ambientLight intensity={0.3} />
      <directionalLight position={[-4, 6, 5]} intensity={1.5} />
      <directionalLight position={[5, 1.5, -3]} intensity={2.2} color="#ffb98a" />
      {/* luci "da studio" generate in locale: nessun file esterno */}
      <Environment resolution={256} background={false}>
        <Lightformer form="rect" intensity={2.5} position={[-3, 4, 4]} scale={[6, 3, 1]} color="#ffffff" target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={5} position={[0, -3, -5]} scale={[12, 3, 1]} color="#ff7a3d" target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={3} position={[6, 1, -1]} scale={[2, 6, 1]} color="#a9c8ff" target={[0, 0, 0]} />
        <Lightformer form="ring" intensity={1.5} position={[0, 6, 0]} scale={4} color="#ffe3cf" target={[0, 0, 0]} />
      </Environment>
      <Avatar />
      <Laptop />
      {GHOSTS.map((g) => (
        <Ghost key={g.id} {...g} />
      ))}
    </>
  );
}
