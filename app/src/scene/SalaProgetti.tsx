import { useGLTF, useTexture } from '@react-three/drei';
import { useMemo } from 'react';
import * as THREE from 'three';

// Sala 02 · Progetti — modello costruito e illuminato in Blender (blender/build_sala_progetti.py).
// La luce è "cotta" in una lightmap (UV1): nel browser ogni superficie mostra il suo
// colore/texture (UV0) moltiplicato per la luce calcolata, senza luci in tempo reale.
const BASE = import.meta.env.BASE_URL;
const MODEL = `${BASE}models/sala-progetti.glb`;
const LIGHTMAP = `${BASE}models/sala-progetti-light.webp`;
const WALL_TEXT = `${BASE}textures/wall-progetti.png`;
const CONCRETE = `${BASE}textures/concrete.jpg`;
const LM_SCALE = 4; // deve coincidere con LM_SCALE nello script Blender

export function SalaProgetti() {
  const gltf = useGLTF(MODEL);
  const [lightMap, concrete, wallText] = useTexture([LIGHTMAP, CONCRETE, WALL_TEXT]);

  const scene = useMemo(() => {
    lightMap.channel = 1;
    lightMap.flipY = false;
    lightMap.colorSpace = THREE.SRGBColorSpace;
    lightMap.needsUpdate = true;

    concrete.wrapS = concrete.wrapT = THREE.RepeatWrapping;
    concrete.repeat.set(0.25, 0.25); // UV in metri: una ripetizione ogni 4 m
    concrete.colorSpace = THREE.SRGBColorSpace;
    concrete.anisotropy = 8;

    // testo di sala: versione opaca, stampata sul colore del muro
    wallText.flipY = false;
    wallText.colorSpace = THREE.SRGBColorSpace;
    wallText.anisotropy = 8;

    const root = gltf.scene.clone(true);
    root.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      const src = mesh.material as THREE.MeshStandardMaterial;
      const isFloor = src.name === 'floor';
      const isWallText = src.name === 'wall-progetti';
      mesh.material = new THREE.MeshBasicMaterial({
        name: src.name,
        color: isFloor || isWallText ? new THREE.Color('#ffffff') : src.color,
        map: isFloor ? concrete : isWallText ? wallText : src.map,
        lightMap,
        lightMapIntensity: LM_SCALE,
        side: THREE.DoubleSide,
      });
    });
    return root;
  }, [gltf, lightMap, concrete, wallText]);

  return <primitive object={scene} />;
}

useGLTF.preload(MODEL);
