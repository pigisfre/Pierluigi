// Il canvas 3D, caricato a parte: senza WebGL (o se va a scatti) resta il portatile in CSS.
import { Suspense, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Scene } from './Scene';

/** se nei primi secondi il 3D va a scatti, lo dice: si passa al portatile in CSS */
function FpsWatch({ onSlow }: { onSlow?: () => void }) {
  const s = useRef({ t: 0, n: 0, done: false });
  useFrame((_, dt) => {
    const w = s.current;
    if (w.done || !onSlow) return;
    w.t += Math.min(dt, 0.25);
    w.n++;
    if (w.t > 3) {
      w.done = true;
      if (w.n / w.t < 20) onSlow();
    }
  });
  return null;
}

export default function Stage3D({ active = true, onSlow }: { active?: boolean; onSlow?: () => void }) {
  return (
    <Canvas
      frameloop={active ? 'always' : 'never'}
      dpr={[1, 2]}
      camera={{ fov: 30, position: [-0.4, 0.4, 0.8], near: 0.01, far: 20 }}
      gl={{ antialias: true, alpha: false, stencil: false, powerPreference: 'high-performance', toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1 }}
      style={{ touchAction: 'pan-y' }}
    >
      <Suspense fallback={null}>
        <Scene />
        <FpsWatch onSlow={onSlow} />
      </Suspense>
    </Canvas>
  );
}
