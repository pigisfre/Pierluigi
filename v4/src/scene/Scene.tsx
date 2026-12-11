// La sala giochi: cabinato protagonista, due cabinati in penombra, neon, pavimento lucido, regia a scroll.
import * as THREE from 'three';
import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, MeshReflectorMaterial, useTexture } from '@react-three/drei';
import { EffectComposer, Noise, ToneMapping, Vignette } from '@react-three/postprocessing';
import { BlendFunction, ToneMappingMode } from 'postprocessing';
import { Cabinet, SCREEN_H, SCREEN_W, screenFace } from './Cabinet';
import { PALETTES } from './art';
import { G } from '../game/state';
import { screenCanvas, screenVersion } from '../game/loop';
import { W, H } from '../game/screens';
import { SECTIONS } from '../content';
import { actionA, actionB, next, tapScreen } from '../game/controls';
import { sfx } from '../game/audio';

const BASE = import.meta.env.BASE_URL;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (x: number) => {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
};

const SF = screenFace();

function Rig() {
  const { camera, size, pointer } = useThree();
  const look = useRef(new THREE.Vector3(0, 1.05, 0));
  const tmp = useMemo(() => ({ pos: new THREE.Vector3(), tgt: new THREE.Vector3(), wide: new THREE.Vector3(), wideT: new THREE.Vector3(), out: new THREE.Vector3(), outT: new THREE.Vector3(), q: new THREE.Quaternion() }), []);
  const first = useRef(true);

  useFrame((_, dt) => {
    const cam = camera as THREE.PerspectiveCamera;
    const asp = size.width / size.height;
    const narrow = asp < 1.15;
    G.mobile = narrow;
    if (cam.fov !== 32) {
      cam.fov = 32;
      cam.updateProjectionMatrix();
    }
    const tanH = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    let visH: number;
    let visW: number;
    if (narrow) {
      visW = SCREEN_W / 0.94;
      visH = visW / asp;
    } else {
      visH = SCREEN_H / 0.5;
      visW = visH * asp;
    }
    const dist = visH / 2 / tanH;
    const { pos, tgt } = tmp;
    tgt.copy(SF.center);
    if (narrow) tgt.addScaledVector(SF.up, -0.2 * visH);
    else tgt.x -= 0.13 * visW;

    // piccola regia per sezione e "rinculo" al cambio canale
    const now = performance.now();
    const since = (now - G.switchAt) / 700;
    const bump = since < 1 ? Math.sin(since * Math.PI) * 0.1 : 0;
    const yaw = Math.sin(G.section * 2.1 + 0.6) * (narrow ? 0.05 : 0.11);
    pos.copy(SF.normal).multiplyScalar(dist * (1 + bump));
    tmp.q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
    pos.applyQuaternion(tmp.q).add(tgt);
    if (!narrow) {
      pos.x += pointer.x * 0.04;
      pos.y += pointer.y * 0.03;
    }

    // ingresso (sala) e uscita
    if (narrow) {
      tmp.wide.set(-1.5, 1.7, 4.6);
      tmp.wideT.set(0, 1.05, 0);
      tmp.out.set(1.6, 2.2, 4.4);
      tmp.outT.set(0, 1.1, 0);
    } else {
      tmp.wide.set(-2.3, 1.75, 3.4);
      tmp.wideT.set(-0.85, 1.15, 0);
      tmp.out.set(2.1, 2.1, 3.3);
      tmp.outT.set(-0.95, 1.1, 0);
    }
    const i = smooth(G.intro);
    const o = smooth(G.outro);
    const arc = Math.sin(i * Math.PI) * 0.35;
    pos.lerpVectors(tmp.wide, pos, i).y += arc * (1 - o);
    tgt.lerpVectors(tmp.wideT, tgt, i);
    pos.lerp(tmp.out, o);
    tgt.lerp(tmp.outT, o);

    const k = first.current ? 1 : 1 - Math.exp(-dt * 5);
    first.current = false;
    cam.position.lerp(pos, k);
    look.current.lerp(tgt, k);
    cam.lookAt(look.current);
  });
  return null;
}

function Floor({ mobile }: { mobile: boolean }) {
  const [rough, nor] = useTexture([`${BASE}tex/floor_rough.jpg`, `${BASE}tex/floor_nor.jpg`]);
  useMemo(() => {
    for (const t of [rough, nor]) {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(6, 6);
    }
  }, [rough, nor]);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[30, 30]} />
      <MeshReflectorMaterial
        blur={[300, 90]}
        resolution={mobile ? 512 : 1024}
        mixBlur={1}
        mixStrength={0.5}
        mirror={0}
        roughness={0.9}
        depthScale={1.1}
        minDepthThreshold={0.4}
        maxDepthThreshold={1.4}
        color="#d9d1c2"
        metalness={0.05}
        roughnessMap={rough}
        normalMap={nor}
        normalScale={new THREE.Vector2(0.4, 0.4)}
      />
    </mesh>
  );
}

/** parete chiara con zoccolo: niente insegne, la sala resta pulita */
function Wall() {
  return (
    <group>
      <mesh position={[0, 3, -1.6]} receiveShadow>
        <planeGeometry args={[20, 6]} />
        <meshStandardMaterial color="#ebe5d8" roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.06, -1.58]}>
        <boxGeometry args={[20, 0.12, 0.03]} />
        <meshStandardMaterial color="#d3c9b6" roughness={0.8} />
      </mesh>
    </group>
  );
}

const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;

function MainCabinet() {
  const crtRef = useRef<THREE.ShaderMaterial | null>(null);
  const light = useRef<THREE.PointLight>(null);
  const tex = useMemo(() => new THREE.CanvasTexture(screenCanvas), []);
  const press = useRef(G.press);
  const seen = useRef(-1);
  const born = useRef(performance.now());
  const color = useMemo(() => new THREE.Color(), []);
  const wasOff = useRef(false);

  useEffect(() => () => tex.dispose(), [tex]);

  useFrame(({ clock }) => {
    const m = crtRef.current;
    if (!m) return;
    if (seen.current !== screenVersion) {
      seen.current = screenVersion;
      tex.needsUpdate = true;
    }
    const now = performance.now();
    const boot = clamp01((now - born.current - 500) / 1100);
    const off = smooth((G.outro - 0.3) / 0.4);
    if (off > 0.5 !== wasOff.current) {
      wasOff.current = off > 0.5;
      if (wasOff.current) sfx.off();
    }
    const power = Math.min(boot, 1 - off);
    m.uniforms.uPower.value = power;
    m.uniforms.uTime.value = clock.elapsedTime;
    const sw = clamp01(1 - (now - G.switchAt) / 420);
    const pg = 0.4 * clamp01(1 - (now - G.pageAt) / 200);
    m.uniforms.uStatic.value = REDUCED ? 0 : Math.max(sw, pg);
    if (light.current) {
      color.set(SECTIONS[G.section].accent).lerp(new THREE.Color('#ffffff'), 0.85);
      light.current.color.copy(color);
      light.current.intensity = 0.4 * power;
    }
  });

  const lp = SF.center.clone().addScaledVector(SF.normal, 0.3).add(new THREE.Vector3(0, -0.3, 0));

  return (
    <>
      <Cabinet
        palette={PALETTES[0]}
        main
        screen={tex}
        crtRef={crtRef}
        pressRef={press}
        onScreen={(u, v) => tapScreen(u * W, (1 - v) * H)}
        onStick={() => next()}
        onA={() => actionA()}
        onB={() => actionB()}
        onStart={() => actionA()}
      />
      <pointLight ref={light} position={lp} distance={3} decay={2} intensity={0} />
    </>
  );
}

function Post({ mobile }: { mobile: boolean }) {
  return (
    <EffectComposer multisampling={mobile ? 0 : 4}>
      <ToneMapping mode={ToneMappingMode.NEUTRAL} />
      <Vignette offset={0.35} darkness={0.35} />
      <Noise premultiply blendFunction={BlendFunction.SOFT_LIGHT} opacity={0.08} />
    </EffectComposer>
  );
}

export function Scene() {
  const mobile = useThree((s) => s.size.width / s.size.height < 1.15);
  return (
    <>
      <color attach="background" args={['#f3efe6']} />
      <fog attach="fog" args={['#f3efe6', 6, 16]} />
      <Rig />
      <ambientLight intensity={0.9} color="#fff8ee" />
      <directionalLight position={[-3, 5, 4]} intensity={1.2} color="#ffffff" />
      <spotLight position={[0.8, 3.6, 2.4]} angle={0.5} penumbra={0.85} intensity={30} color="#fff4e4" decay={2} distance={9} />
      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={1.5} color="#ffffff" position={[-3, 2, 2]} scale={[2, 4, 1]} />
        <Lightformer form="rect" intensity={1.5} color="#fff4e4" position={[3, 2, 2]} scale={[2, 4, 1]} />
        <Lightformer form="rect" intensity={1.2} color="#ffffff" position={[0, 4, 3]} scale={[4, 1, 1]} />
      </Environment>

      <MainCabinet />
      <Cabinet palette={PALETTES[1]} demo="REFACTOR" position={[-1.3, 0, -0.6]} rotation={[0, 0.38, 0]} />
      <Cabinet palette={PALETTES[2]} demo="DEPLOY" position={[1.3, 0, -0.6]} rotation={[0, -0.38, 0]} />

      <Wall />
      <Floor mobile={mobile} />
      <ContactShadows position={[0, 0.002, 0]} scale={7} opacity={0.45} blur={2.4} far={2.2} resolution={512} frames={1} color="#3a3127" />
      <Post mobile={mobile} />
    </>
  );
}
