// Il canvas 3D, caricato a parte: la modalità rapida non scarica three.js.
import { Suspense, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Scene } from './Scene';

/** se nei primi secondi il 3D va a scatti, avvisa: si passa alla modalità rapida */
function FpsWatch({ onSlow }: { onSlow?: () => void }) {
  const s = useRef({ t: 0, n: 0, done: false });
  useFrame((_, dt) => {
    const w = s.current;
    if (w.done || !onSlow) return;
    w.t += Math.min(dt, 0.25);
    w.n++;
    if (w.t > 3) {
      w.done = true;
      if (w.n / w.t < 22) onSlow();
    }
  });
  return null;
}

export default function Stage3D({ active = true, onSlow }: { active?: boolean; onSlow?: () => void }) {
  return (
    <Canvas
      frameloop={active ? 'always' : 'never'}
      dpr={[1, 1.75]}
      camera={{ fov: 32, position: [-2.3, 1.75, 3.4], near: 0.05, far: 40 }}
      gl={{ antialias: false, alpha: false, stencil: false, powerPreference: 'high-performance', toneMapping: THREE.NoToneMapping }}
      style={{ touchAction: 'pan-y' }}
    >
      <Suspense fallback={null}>
        <Scene />
        <FpsWatch onSlow={onSlow} />
      </Suspense>
    </Canvas>
  );
}
