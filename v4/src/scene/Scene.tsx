// La sala giochi: cabinato protagonista, due cabinati in penombra, neon, pavimento lucido, regia a scroll.
import * as THREE from 'three';
import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, MeshReflectorMaterial, useTexture } from '@react-three/drei';
import { Bloom, EffectComposer, Noise, ToneMapping, Vignette } from '@react-three/postprocessing';
import { BlendFunction, ToneMappingMode } from 'postprocessing';
import { Cabinet, SCREEN_H, SCREEN_W, screenFace } from './Cabinet';
import { PALETTES, neonSign } from './art';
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
        mixStrength={3}
        mirror={0}
        roughness={0.9}
        depthScale={1.1}
        minDepthThreshold={0.4}
        maxDepthThreshold={1.4}
        color="#0c0a14"
        metalness={0.4}
        roughnessMap={rough}
        normalMap={nor}
        normalScale={new THREE.Vector2(0.4, 0.4)}
      />
    </mesh>
  );
}

function Neon() {
  const sign = useMemo(() => neonSign(), []);
  const tube = (c: string, k = 3) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), toneMapped: false });
  const cyan = useMemo(() => tube('#2de2ff'), []);
  const pink = useMemo(() => tube('#ff3fa4'), []);
  return (
    <group>
      <mesh position={[0, 1.6, -1.6]} receiveShadow>
        <planeGeometry args={[16, 6]} />
        <meshStandardMaterial color="#0d0a18" roughness={0.92} />
      </mesh>
      <mesh position={[0.55, 2.38, -1.58]}>
        <planeGeometry args={[2.1, 1.05]} />
        <meshBasicMaterial map={sign} transparent toneMapped={false} color={new THREE.Color(1.6, 1.6, 1.6)} depthWrite={false} />
      </mesh>
      <mesh position={[0, 0.03, -1.56]} material={cyan}>
        <boxGeometry args={[16, 0.025, 0.025]} />
      </mesh>
      {[-2.4, 2.4].map((x) => (
        <mesh key={x} position={[x, 1.6, -1.56]} material={pink}>
          <boxGeometry args={[0.025, 3.2, 0.025]} />
        </mesh>
      ))}
    </group>
  );
}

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
    m.uniforms.uStatic.value = Math.max(sw, pg);
    if (light.current) {
      color.set(SECTIONS[G.section].accent).lerp(new THREE.Color('#ffffff'), 0.35);
      light.current.color.copy(color);
      light.current.intensity = 0.9 * power;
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
      <Bloom mipmapBlur luminanceThreshold={0.95} luminanceSmoothing={0.2} intensity={0.85} radius={0.7} />
      <ToneMapping mode={ToneMappingMode.NEUTRAL} />
      <Vignette offset={0.25} darkness={0.75} />
      <Noise premultiply blendFunction={BlendFunction.SOFT_LIGHT} opacity={0.3} />
    </EffectComposer>
  );
}

export function Scene() {
  const mobile = useThree((s) => s.size.width / s.size.height < 1.15);
  return (
    <>
      <color attach="background" args={['#07060d']} />
      <fog attach="fog" args={['#07060d', 5, 13]} />
      <Rig />
      <ambientLight intensity={0.25} color="#6b5bd6" />
      <spotLight position={[0.8, 3.6, 2.4]} angle={0.5} penumbra={0.85} intensity={38} color="#ffd9f0" decay={2} distance={9} />
      <pointLight position={[-1.8, 2.3, -1.0]} intensity={7} color="#2de2ff" decay={2} distance={6} />
      <pointLight position={[1.8, 2.1, -1.0]} intensity={7} color="#ff3fa4" decay={2} distance={6} />
      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={2} color="#ff3fa4" position={[-3, 2, 2]} scale={[2, 4, 1]} />
        <Lightformer form="rect" intensity={2} color="#2de2ff" position={[3, 2, 2]} scale={[2, 4, 1]} />
        <Lightformer form="rect" intensity={1.2} color="#ffffff" position={[0, 4, 3]} scale={[4, 1, 1]} />
      </Environment>

      <MainCabinet />
      <Cabinet palette={PALETTES[1]} demo="STACK RUN" position={[-1.3, 0, -0.6]} rotation={[0, 0.38, 0]} />
      <Cabinet palette={PALETTES[2]} demo="BUG HUNT" position={[1.3, 0, -0.6]} rotation={[0, -0.38, 0]} />

      <Neon />
      <Floor mobile={mobile} />
      <ContactShadows position={[0, 0.002, 0]} scale={7} opacity={0.7} blur={2.2} far={2.2} resolution={512} frames={1} color="#000000" />
      <Post mobile={mobile} />
    </>
  );
}
