import { Canvas, useThree } from '@react-three/fiber';
import { ContactShadows, OrbitControls } from '@react-three/drei';
import { Suspense, useEffect } from 'react';
import type { PerspectiveCamera } from 'three';
import type { Lang } from '../content/i18n';
import { ui } from '../content/i18n';
import { CanvasLoader } from './CanvasLoader';
import { Lobby } from './Lobby';

// Inquadratura più ampia su schermi verticali (telefono).
function ResponsiveCamera() {
  const { camera, size } = useThree();
  useEffect(() => {
    const cam = camera as PerspectiveCamera;
    const portrait = size.width < size.height;
    cam.fov = portrait ? 72 : 50;
    cam.position.z = portrait ? 7.2 : 6.2;
    cam.updateProjectionMatrix();
  }, [camera, size.width, size.height]);
  return null;
}

// Fase 1: scena grezza dell'Atrio. La resa realistica (luce cotta in Blender) arriva nella fase 2.
export default function Museum({ lang }: { lang: Lang }) {
  return (
    <>
      <Canvas
        className="stage"
        shadows
        dpr={[1, 2]}
        camera={{ position: [0, 1.65, 6.2], fov: 50, near: 0.1, far: 80 }}
        gl={{ antialias: true }}
        aria-label={ui[lang].drag}
      >
        <color attach="background" args={['#e9e8e3']} />
        <ResponsiveCamera />
        <Suspense fallback={null}>
          <Lobby lang={lang} />
          <ContactShadows position={[0, 0.005, 0]} opacity={0.35} scale={18} blur={2.4} far={4} />
        </Suspense>
        <OrbitControls
          target={[0, 1.5, 0]}
          enablePan={false}
          minDistance={2.5}
          maxDistance={7.5}
          minPolarAngle={Math.PI * 0.32}
          maxPolarAngle={Math.PI * 0.52}
          minAzimuthAngle={-0.9}
          maxAzimuthAngle={0.9}
          enableDamping
        />
      </Canvas>
      <CanvasLoader label={ui[lang].loading} />
      <p className="drag-hint label" aria-hidden="true">{ui[lang].drag}</p>
    </>
  );
}
