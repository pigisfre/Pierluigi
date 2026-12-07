import { useMemo, useRef } from 'react';
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';
import { goTo } from '../scroll';
import { applyPose, CAR, carTo, isMobile, newPose, objectPose, type ObjCfg } from './poses';

// Avatar de "La persona": immagine stile videogioco già scontornata (tools/cutout.py).
// È una sagoma 2D: niente giri completi, solo leggere inclinazioni, fluttuazione
// e parallasse con il mouse, così resta credibile.

const SRC = `${import.meta.env.BASE_URL}img/avatar.webp`;
const ASPECT = 480 / 1400;
const SLOT = 0;
// l'altezza è la scala: il piano è alto 1
const CFG: ObjCfg = {
  car: 2.1,
  hero: 5.0,
  heroM: 3.6,
  mani: 3.4,
  fin: 1.6,
  yaw: [0.25, -0.2, 0.12],
  pitch: 0,
  roll: -0.05,
  flat: true,
  base: 0.5,
  heroOff: [0.2, -0.5, 0],
};

export function Avatar() {
  const group = useRef<THREE.Group>(null!);
  const tex = useTexture(SRC);
  const size = useThree((s) => s.size);
  const st = useRef({ hover: false });
  const pose = useMemo(() => newPose(), []);

  useMemo(() => {
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
  }, [tex]);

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
      <mesh>
        <planeGeometry args={[ASPECT, 1]} />
        <meshBasicMaterial map={tex} transparent alphaTest={0.02} toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}
