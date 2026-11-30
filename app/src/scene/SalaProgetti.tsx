import { Environment, MeshReflectorMaterial, useGLTF, useTexture } from '@react-three/drei';
import { useMemo } from 'react';
import * as THREE from 'three';

/*
  Sala 02 · Progetti — costruita e illuminata in Blender (blender/build_sala_progetti.py).

  Come si combina la resa:
  - la luce diffusa (faretti, rimbalzi, ombre morbide) è "cotta" in due lightmap (UV1):
    una per la stanza, una per gli oggetti;
  - i materiali sono PBR (MeshStandard/Physical) con texture reali Poly Haven (UV0);
  - i riflessi vengono da una foto HDR a 360° della sala stessa, renderizzata in Blender;
  - il pavimento riflette davvero la scena (riflesso planare sfocato).
  La luce d'ambiente "diffusa" dell'HDR viene esclusa dallo shader, perché la luce diffusa
  è già nella lightmap: dall'ambiente prendiamo solo i riflessi.
*/
const BASE = import.meta.env.BASE_URL;
const MODEL = `${BASE}models/sala-progetti.glb`;
const ENV = `${BASE}models/sala-progetti-env.hdr`;
const TEX = {
  lightShell: `${BASE}models/sala-progetti-light-shell.webp`,
  lightProps: `${BASE}models/sala-progetti-light-props.webp`,
  wallText: `${BASE}textures/wall-progetti.png`,
  floorDiff: `${BASE}textures/floor_diff.jpg`,
  floorNor: `${BASE}textures/floor_nor.jpg`,
  floorRough: `${BASE}textures/floor_rough.jpg`,
  wallDiff: `${BASE}textures/wall_diff.jpg`,
  wallNor: `${BASE}textures/wall_nor.jpg`,
  wallRough: `${BASE}textures/wall_rough.jpg`,
  asphaltDiff: `${BASE}textures/asphalt_diff.jpg`,
  asphaltNor: `${BASE}textures/asphalt_nor.jpg`,
};

const LM_SCALE = 4;          // = LM_SCALE nello script Blender
const EXPOSURE = 1.25;       // taratura sul render di riferimento di Blender
const SHELL = ['floor', 'ceiling', 'wall_', 'corr_', 'skirt_', 'walltext', 'sign'];

type Look = {
  color?: string;
  rough?: number;
  metal?: number;
  env?: number;
  clearcoat?: number;
  emissive?: boolean;
  surface?: 'wall' | 'asphalt';
};

// Materiali per nome (i nomi vengono da Blender)
const LOOKS: Record<string, Look> = {
  wall: { surface: 'wall', rough: 0.92, env: 0.3 },
  ceiling: { surface: 'wall', rough: 0.95, env: 0.2 },
  corridor: { surface: 'wall', rough: 0.95, env: 0.2 },
  'wall-progetti': { rough: 0.92, env: 0.3 },
  black: { color: '#1b1b1a', rough: 0.42, metal: 0.35, env: 0.9 },
  white: { color: '#f7f6f1', rough: 0.75, env: 0.4 },
  plinth: { color: '#f3f2ed', rough: 0.5, env: 0.55, clearcoat: 0.25 },
  asphalt: { surface: 'asphalt', rough: 0.85, env: 0.4 },
  roadline: { color: '#eeeee8', rough: 0.6, env: 0.4 },
  totem: { color: '#d4d4ce', rough: 0.32, metal: 0.55, env: 1 },
  screen: { color: '#0e0e0e', rough: 0.06, env: 1.2 },
  'totem-ui': { rough: 0.08, env: 0.8, emissive: true },
  truck: { color: '#c9c8c1', rough: 0.3, env: 1, clearcoat: 1 },
  cab: { color: '#262625', rough: 0.3, env: 1, clearcoat: 1 },
  tyre: { color: '#121212', rough: 0.88, env: 0.3 },
  glass: { color: '#2a3134', rough: 0.04, env: 1.6 },
  barrier: { color: '#ecebe5', rough: 0.4, env: 0.8, clearcoat: 0.6 },
  scale: { color: '#8a8984', rough: 0.35, metal: 0.9, env: 1 },
};
const PAPER: Look = { rough: 0.85, env: 0.25 }; // opere, didascalie, cartelli

// Toglie la luce diffusa dell'HDR (è già nella lightmap), tiene solo i riflessi.
function onlySpecularIBL(m: THREE.Material) {
  m.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <lights_fragment_maps>',
      THREE.ShaderChunk.lights_fragment_maps.replace('iblIrradiance += getIBLIrradiance( geometryNormal );', ''),
    );
  };
  m.customProgramCacheKey = () => 'only-specular-ibl';
}

function tiled(t: THREE.Texture, srgb: boolean, repeat: number) {
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = 8;
  return t;
}

export function SalaProgetti({ reflections = true }: { reflections?: boolean }) {
  const gltf = useGLTF(MODEL);
  const tex = useTexture(TEX);

  const { scene, floor } = useMemo(() => {
    for (const lm of [tex.lightShell, tex.lightProps]) {
      lm.channel = 1;
      lm.flipY = false;
      lm.colorSpace = THREE.SRGBColorSpace;
    }
    tex.wallText.flipY = false;
    tex.wallText.colorSpace = THREE.SRGBColorSpace;
    tex.wallText.anisotropy = 8;
    // UV0 della stanza in metri: intonaco ogni 2 m, cemento ogni 3 m
    tiled(tex.wallDiff, true, 0.5); tiled(tex.wallNor, false, 0.5); tiled(tex.wallRough, false, 0.5);
    tiled(tex.floorDiff, true, 1 / 3); tiled(tex.floorNor, false, 1 / 3); tiled(tex.floorRough, false, 1 / 3);
    tiled(tex.asphaltDiff, true, 1); tiled(tex.asphaltNor, false, 1);

    const root = gltf.scene.clone(true);
    let floorMesh: THREE.Mesh | null = null;

    root.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      const src = mesh.material as THREE.MeshStandardMaterial;
      const shell = SHELL.some((p) => mesh.name.startsWith(p));
      const lightMap = shell ? tex.lightShell : tex.lightProps;
      if (src.name === 'floor') { floorMesh = mesh; return; }

      const look = LOOKS[src.name] ?? PAPER;
      const params: THREE.MeshPhysicalMaterialParameters = {
        name: src.name,
        color: look.color ? new THREE.Color(look.color) : src.color,
        map: src.map,
        roughness: look.rough ?? 0.8,
        metalness: look.metal ?? 0,
        lightMap,
        lightMapIntensity: LM_SCALE * Math.PI * EXPOSURE,
        envMapIntensity: (look.env ?? 0.4) * EXPOSURE,
        side: THREE.DoubleSide,
      };
      if (look.surface === 'wall') {
        Object.assign(params, { color: new THREE.Color('#ffffff'), map: tex.wallDiff, normalMap: tex.wallNor,
          normalScale: new THREE.Vector2(0.35, 0.35), roughnessMap: tex.wallRough });
      }
      if (src.name === 'wall-progetti') Object.assign(params, { color: new THREE.Color('#ffffff'), map: tex.wallText });
      if (look.surface === 'asphalt') {
        Object.assign(params, { color: new THREE.Color('#ffffff'), map: tex.asphaltDiff, normalMap: tex.asphaltNor,
          normalScale: new THREE.Vector2(0.6, 0.6) });
      }
      if (look.emissive) {
        Object.assign(params, { emissive: new THREE.Color('#ffffff'), emissiveMap: src.map, emissiveIntensity: 1.6 });
      }
      const mat = look.clearcoat
        ? new THREE.MeshPhysicalMaterial({ ...params, clearcoat: look.clearcoat, clearcoatRoughness: 0.08 })
        : new THREE.MeshStandardMaterial(params);
      onlySpecularIBL(mat);
      mesh.material = mat;
    });

    if (floorMesh) (floorMesh as THREE.Mesh).visible = false;
    return { scene: root, floor: floorMesh as THREE.Mesh | null };
  }, [gltf, tex]);

  return (
    <>
      <Environment files={ENV} environmentIntensity={1} />
      <primitive object={scene} />
      {floor && (
        <mesh geometry={floor.geometry} position={floor.position} quaternion={floor.quaternion} scale={floor.scale}>
          {reflections ? (
            <MeshReflectorMaterial
              map={tex.floorDiff}
              normalMap={tex.floorNor}
              normalScale={new THREE.Vector2(0.25, 0.25)}
              roughnessMap={tex.floorRough}
              roughness={0.55}
              metalness={0}
              lightMap={tex.lightShell}
              lightMapIntensity={LM_SCALE * Math.PI * EXPOSURE}
              envMapIntensity={0.05}
              mirror={0}
              mixStrength={0.55}
              mixBlur={1}
              mixContrast={1}
              blur={[600, 200]}
              resolution={1024}
              depthScale={0}
            />
          ) : (
            <meshStandardMaterial
              map={tex.floorDiff}
              normalMap={tex.floorNor}
              roughnessMap={tex.floorRough}
              roughness={0.5}
              lightMap={tex.lightShell}
              lightMapIntensity={LM_SCALE * Math.PI * EXPOSURE}
              envMapIntensity={0.5}
              onUpdate={(m) => onlySpecularIBL(m)}
            />
          )}
        </mesh>
      )}
    </>
  );
}

useGLTF.preload(MODEL);
