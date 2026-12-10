// Il canvas 3D, caricato a parte: la modalità rapida non scarica three.js.
import { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { Scene } from './Scene';

export default function Stage3D() {
  return (
    <Canvas
      dpr={[1, 1.75]}
      camera={{ fov: 32, position: [-2.3, 1.75, 3.4], near: 0.05, far: 40 }}
      gl={{ antialias: false, alpha: false, stencil: false, powerPreference: 'high-performance', toneMapping: THREE.NoToneMapping }}
      style={{ touchAction: 'pan-y' }}
    >
      <Suspense fallback={null}>
        <Scene />
      </Suspense>
    </Canvas>
  );
}
