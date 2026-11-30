import { Canvas, useThree } from '@react-three/fiber';
import { ContactShadows, OrbitControls } from '@react-three/drei';
import { Bloom, EffectComposer, ToneMapping } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import { Suspense, useEffect } from 'react';
import * as THREE from 'three';
import type { PerspectiveCamera } from 'three';
import type { Lang } from '../content/i18n';
import { ui } from '../content/i18n';
import { CanvasLoader } from './CanvasLoader';
import { Lobby } from './Lobby';
import { SalaProgetti } from './SalaProgetti';
import type { RoomId } from '../content/rooms';

const VIEWS: Record<'atrio' | 'progetti', { cam: [number, number, number]; target: [number, number, number] }> = {
  atrio: { cam: [0, 1.65, 6.2], target: [0, 1.5, 0] },
  progetti: { cam: [-2.6, 1.7, 6.0], target: [-0.2, 1.3, -1.8] },
};

function CameraRig({ room }: { room: 'atrio' | 'progetti' }) {
  const { camera, size } = useThree();
  useEffect(() => {
    const cam = camera as PerspectiveCamera;
    const v = VIEWS[room];
    const portrait = size.width < size.height;
    cam.position.set(v.cam[0], v.cam[1], v.cam[2] + (portrait ? 1 : 0));
    cam.fov = portrait ? 72 : 55;
    cam.updateProjectionMatrix();
  }, [camera, room, size.width, size.height]);
  return null;
}

export default function Museum({ lang, room }: { lang: Lang; room: RoomId }) {
  const shown = room === 'progetti' ? 'progetti' : 'atrio';
  // riflessi planari e post-processing solo dove c'è potenza (non sui dispositivi touch)
  const highQuality = typeof matchMedia !== 'undefined' && matchMedia('(pointer: fine)').matches;
  return (
    <>
      <Canvas
        className="stage"
        shadows
        dpr={[1, 2]}
        camera={{ position: VIEWS[shown].cam, fov: 55, near: 0.1, far: 80 }}
        gl={{ antialias: true, toneMapping: THREE.NeutralToneMapping, toneMappingExposure: shown === 'progetti' ? 1 : 1.85 }}
        aria-label={ui[lang].drag}
      >
        <color attach="background" args={['#e9e8e3']} />
        <CameraRig room={shown} />
        <Suspense fallback={null}>
          {shown === 'progetti' ? (
            <>
              <SalaProgetti reflections={highQuality} />
              {highQuality && (
                <EffectComposer multisampling={4}>
                  <Bloom mipmapBlur luminanceThreshold={0.98} intensity={0.35} />
                  <ToneMapping mode={ToneMappingMode.NEUTRAL} />
                </EffectComposer>
              )}
            </>
          ) : (
            <>
              <Lobby lang={lang} />
              <ContactShadows position={[0, 0.005, 0]} opacity={0.35} scale={18} blur={2.4} far={4} />
            </>
          )}
        </Suspense>
        <OrbitControls
          key={shown}
          target={VIEWS[shown].target}
          enablePan={false}
          minDistance={2.5}
          maxDistance={8.5}
          minPolarAngle={Math.PI * 0.32}
          maxPolarAngle={Math.PI * 0.52}
          minAzimuthAngle={shown === 'progetti' ? -1.2 : -0.9}
          maxAzimuthAngle={shown === 'progetti' ? 0.9 : 0.9}
          enableDamping
        />
      </Canvas>
      <CanvasLoader label={ui[lang].loading} />
      <p className="drag-hint label" aria-hidden="true">{ui[lang].drag}</p>
    </>
  );
}
