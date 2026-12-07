import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { reducedMotion } from './poses';

// Personaggio 3D originale, modellato in Blender da tools/character.py
// (ricci, barba corta, occhi chiari, felpa nera, cargo, sneakers e cordino arancioni).
// Qui viene normalizzato ad altezza 1 con l'origine al centro, come gli altri oggetti.

const BASE = import.meta.env.BASE_URL;
const MODEL = `${BASE}models/character.glb`;
const DRACO = `${BASE}draco/`; // decoder servito dal sito, nessun CDN

export function Character() {
  const { scene } = useGLTF(MODEL, DRACO);
  const { model, fit, head, torso } = useMemo(() => {
    const model = scene.clone(true);
    model.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) {
        const mat = m.material as THREE.MeshStandardMaterial;
        mat.envMapIntensity = 0.9;
      }
    });
    const box = new THREE.Box3().setFromObject(model);
    const h = box.max.y - box.min.y;
    const fit = { scale: 1 / h, y: -(box.min.y + h / 2) / h };
    return { model, fit, head: model.getObjectByName('Head'), torso: model.getObjectByName('Torso') };
  }, [scene]);

  const rest = useRef<{ torso: THREE.Vector3 } | null>(null);
  useFrame((state, dt) => {
    if (reducedMotion()) return;
    const t = state.clock.elapsedTime;
    if (torso) {
      rest.current ??= { torso: torso.scale.clone() };
      const br = Math.sin(t * 1.8) * 0.01; // respiro
      torso.scale.set(rest.current.torso.x * (1 + br * 0.5), rest.current.torso.y * (1 + br), rest.current.torso.z * (1 + br));
    }
    if (head) {
      // la testa segue un po' il mouse
      const k = 1 - Math.exp(-dt * 5);
      head.rotation.y += (state.pointer.x * 0.35 - head.rotation.y) * k;
      head.rotation.x += (-state.pointer.y * 0.12 + Math.sin(t * 0.7) * 0.02 - head.rotation.x) * k;
      head.rotation.z = Math.sin(t * 0.5) * 0.02;
    }
  });

  return (
    <group scale={fit.scale} position={[0, fit.y, 0]}>
      <primitive object={model} />
    </group>
  );
}

useGLTF.preload(MODEL, DRACO);
