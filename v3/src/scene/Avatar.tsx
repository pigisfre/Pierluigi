import { useMemo, useRef } from 'react';
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { goTo } from '../scroll';
import { Character } from './Character';
import { applyPose, CAR, carTo, isMobile, newPose, objectPose, type ObjCfg } from './poses';

// "La persona": personaggio 3D costruito in codice (Character.tsx).
// Essendo un vero 3D può girare sulla giostra come gli altri oggetti.

const SLOT = 0;
// la scala è l'altezza: il personaggio è alto 1 con l'origine al centro
const CFG: ObjCfg = {
  car: 2.0,
  hero: 4.6,
  heroM: 3.3,
  mani: 3.1,
  fin: 1.5,
  yaw: [0.35, -0.3, 0.15],
  pitch: 0.04,
  roll: -0.06,
  base: 0.5,
  heroOff: [0.25, -0.35, 0],
};

export function Avatar() {
  const group = useRef<THREE.Group>(null!);
  const size = useThree((s) => s.size);
  const st = useRef({ hover: false });
  const pose = useMemo(() => newPose(), []);

  useFrame((state, dt) => {
    const mobile = isMobile(size.width, size.height);
    objectPose(SLOT, 'persona', mobile, state.clock.elapsedTime, state.pointer, CFG, pose);
    if (st.current.hover && pose.mode !== 'hero') pose.scale *= 1.06;
    applyPose(group.current, pose, dt);
  });

  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (!group.current.visible || pose.mode === 'hero') return;
    if (pose.mode === 'car' && pose.front < 0.9) carTo(SLOT);
    else goTo('persona');
  };

  return (
    <group
      ref={group}
      onClick={onClick}
      onPointerOver={(e) => {
        e.stopPropagation();
        st.current.hover = true;
        CAR.hover = true;
        if (pose.mode !== 'hero') document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        st.current.hover = false;
        CAR.hover = false;
        document.body.style.cursor = '';
      }}
    >
      <Character />
    </group>
  );
}
