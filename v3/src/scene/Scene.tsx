import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, MeshReflectorMaterial, useTexture } from '@react-three/drei';
import { Bloom, EffectComposer, Noise, ToneMapping, Vignette } from '@react-three/postprocessing';
import { BlendFunction, ToneMappingMode } from 'postprocessing';
import { Backdrop, Manifesto } from './Backdrop';
import * as THREE from 'three';
import { Laptop } from './Laptop';
import { Avatar } from './Avatar';
import { Ghost, type GhostKind } from './Ghost';
import { CHAPTERS, type ChapterId } from '../content';
import { chapter, introOut, S } from '../scroll';
import { CAR, carSel, floorY, isMobile, N, pedH, reducedMotion } from './poses';

const GHOSTS: { id: ChapterId; slot: number; kind: GhostKind }[] = [
  { id: 'contatti', slot: 2, kind: 'card' },
  { id: 'fuori-schermo', slot: 3, kind: 'vinyl' },
  { id: 'curriculum', slot: 4, kind: 'sheet' },
  { id: 'memory', slot: 5, kind: 'cards' },
];

const ACCENT: Record<string, string> = Object.fromEntries(CHAPTERS.map((c) => [c.id, c.accent]));

/** camera: distanza in base al formato + leggera parallasse col mouse */
function CameraRig() {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);
  const base = useRef(new THREE.Vector3(0, 0.35, 8));
  useEffect(() => {
    const aspect = size.width / size.height;
    const minWidth = aspect < 0.8 ? 3.9 : 8.6;
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const dist = Math.max(7, minWidth / 2 / (tan * aspect));
    base.current.set(0, 0.35, dist);
    camera.position.copy(base.current);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
  }, [camera, size]);
  useFrame((state, dt) => {
    if (reducedMotion()) return;
    const k = 1 - Math.exp(-dt * 3);
    const b = base.current;
    camera.position.x += (b.x + state.pointer.x * 0.35 - camera.position.x) * k;
    camera.position.y += (b.y + state.pointer.y * 0.2 - camera.position.y) * k;
    camera.lookAt(0, 0, 0);
  });
  return null;
}

/** fa girare la giostra da sola finché si è in cima; scorrendo riporta "La persona" davanti */
function CarouselDirector() {
  const nameEl = useRef<HTMLElement | null>(null);
  const shown = useRef(-1);
  useEffect(() => {
    CAR.idle = performance.now();
  }, []);
  useFrame((_, dt) => {
    const io = introOut();
    const now = performance.now();
    if (io > 0.02) {
      CAR.target = Math.round(CAR.target / N) * N;
      CAR.idle = now;
    } else if (CAR.hover || document.hidden || reducedMotion()) {
      CAR.idle = now;
    } else if (now - CAR.idle > 3200) {
      CAR.target = Math.round(CAR.target) + 1;
      CAR.idle = now;
    }
    const k = reducedMotion() ? 1 : 1 - Math.exp(-dt * 3.2);
    CAR.pos += (CAR.target - CAR.pos) * k;

    const sel = carSel();
    if (sel !== shown.current) {
      shown.current = sel;
      nameEl.current ??= document.querySelector('[data-car-name]');
      const c = CHAPTERS[sel];
      if (nameEl.current && c) {
        nameEl.current.textContent = `${c.n} ${c.label}`;
        nameEl.current.setAttribute('aria-label', `Vai a ${c.label}`);
        nameEl.current.dataset.id = c.id;
      }
    }
  });
  return null;
}

function radialTexture(inner: string, outer: string) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!;
  const grd = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  grd.addColorStop(0, inner);
  grd.addColorStop(1, outer);
  g.fillStyle = grd;
  g.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}

/** profilo della pedana: base larga con smusso, gradino, piano superiore */
function pedestalProfile() {
  const p: [number, number][] = [
    [0, 0],
    [1.3, 0],
    [1.32, 0.015],
    [1.32, 0.07],
    [1.29, 0.095],
    [1.17, 0.1],
    [1.16, 0.11],
    [1.13, 0.115],
    [1.13, pedH - 0.02],
    [1.11, pedH],
    [0, pedH],
  ];
  return new THREE.LatheGeometry(
    p.map(([x, y]) => new THREE.Vector2(x, y)),
    128,
  );
}

/** cono di luce "volumetrico": più chiaro vicino alla lampada e al centro del fascio */
const beamVert = /* glsl */ `
varying vec3 vN; varying vec3 vV; varying float vY;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vN = normalize(normalMatrix * normal);
  vV = normalize(-mv.xyz);
  vY = uv.y;
  gl_Position = projectionMatrix * mv;
}`;
const beamFrag = /* glsl */ `
varying vec3 vN; varying vec3 vV; varying float vY;
uniform vec3 uColor; uniform float uOpacity;
void main() {
  float rim = pow(abs(dot(vN, vV)), 2.5);
  float fall = pow(vY, 1.6);
  gl_FragColor = vec4(uColor, rim * fall * uOpacity);
}`;

/** pedana luminosa sotto l'oggetto davanti, con lampada ad anello e fascio di luce */
function Pedestal() {
  const group = useRef<THREE.Group>(null!);
  const lamp = useRef<THREE.Group>(null!);
  const size = useThree((s) => s.size);
  const color = useMemo(() => new THREE.Color(CHAPTERS[0].accent), []);
  const target = useMemo(() => new THREE.Color(), []);
  const geo = useMemo(() => pedestalProfile(), []);
  const glowTex = useMemo(() => radialTexture('rgba(255,255,255,1)', 'rgba(255,255,255,0)'), []);
  const shadowTex = useMemo(() => radialTexture('rgba(0,0,0,0.75)', 'rgba(0,0,0,0)'), []);
  const m = useMemo(
    () => ({
      body: new THREE.MeshPhysicalMaterial({
        color: '#14171d',
        roughness: 0.3,
        metalness: 0.85,
        clearcoat: 1,
        clearcoatRoughness: 0.08,
        transparent: true,
      }),
      strip: new THREE.MeshBasicMaterial({ color: new THREE.Color(), toneMapped: false, transparent: true }),
      edge: new THREE.MeshBasicMaterial({ color: new THREE.Color(), toneMapped: false, transparent: true }),
      glow: new THREE.MeshBasicMaterial({
        map: glowTex,
        color: new THREE.Color(),
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
      shadow: new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }),
      housing: new THREE.MeshStandardMaterial({ color: '#1b1e24', metalness: 0.9, roughness: 0.35, transparent: true }),
      tube: new THREE.MeshBasicMaterial({ color: new THREE.Color('#f4f8ff').multiplyScalar(6), toneMapped: false, transparent: true }),
      beam: new THREE.ShaderMaterial({
        vertexShader: beamVert,
        fragmentShader: beamFrag,
        uniforms: { uColor: { value: new THREE.Color('#dfe9ff') }, uOpacity: { value: 0.22 } },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
    }),
    [glowTex, shadowTex],
  );

  useFrame((state, dt) => {
    const mobile = isMobile(size.width, size.height);
    const io = introOut();
    const a = Math.max(0, 1 - io * 1.8);
    const g = group.current;
    g.visible = a > 0.01;
    if (!g.visible) return;
    const s = mobile ? 0.72 : 1;
    g.position.set(0, floorY(mobile) - io * 0.6, 0);
    g.scale.setScalar(s);
    lamp.current.position.y = (mobile ? 2.5 : 2.9) / s;
    target.set(ACCENT[CHAPTERS[carSel()].id]);
    color.lerp(target, 1 - Math.exp(-dt * 4));
    // valori oltre 1: il bloom li fa "brillare" come veri LED
    const pulse = 1 + Math.sin(state.clock.elapsedTime * 2) * 0.06;
    m.strip.color.copy(color).multiplyScalar(5 * pulse);
    m.edge.color.copy(color).multiplyScalar(2.2);
    m.glow.color.copy(color).multiplyScalar(0.22);
    for (const k of ['body', 'strip', 'edge', 'housing', 'tube'] as const) m[k].opacity = a;
    m.glow.opacity = a;
    m.shadow.opacity = a;
    m.beam.uniforms.uOpacity.value = 0.22 * a;
  });

  return (
    <group ref={group}>
      <mesh geometry={geo} material={m.body} />
      {/* striscia LED nel gradino e filo luminoso sul bordo superiore */}
      <mesh position={[0, 0.105, 0]} rotation={[Math.PI / 2, 0, 0]} material={m.strip}>
        <torusGeometry args={[1.165, 0.012, 10, 128]} />
      </mesh>
      <mesh position={[0, pedH - 0.004, 0]} rotation={[Math.PI / 2, 0, 0]} material={m.edge}>
        <torusGeometry args={[1.105, 0.006, 8, 128]} />
      </mesh>
      {/* ombra morbida dell'oggetto sul piano */}
      <mesh position={[0, pedH + 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]} material={m.shadow}>
        <circleGeometry args={[0.85, 48]} />
      </mesh>
      {/* luce colorata che si spande sul pavimento */}
      <mesh position={[0, 0.006, 0]} rotation={[-Math.PI / 2, 0, 0]} material={m.glow}>
        <planeGeometry args={[6.5, 6.5]} />
      </mesh>
      <group ref={lamp}>
        <mesh rotation={[Math.PI / 2, 0, 0]} material={m.housing}>
          <torusGeometry args={[0.78, 0.07, 16, 96]} />
        </mesh>
        <mesh position={[0, -0.05, 0]} rotation={[Math.PI / 2, 0, 0]} material={m.tube}>
          <torusGeometry args={[0.78, 0.022, 10, 96]} />
        </mesh>
        <mesh position={[0, -1.45, 0]} material={m.beam}>
          <cylinderGeometry args={[0.74, 1.2, 2.8, 64, 1, true]} />
        </mesh>
      </group>
    </group>
  );
}

/** pavimento lucido (cemento levigato, texture CC0 di Poly Haven) sfumato ai bordi */
function Floor() {
  const mesh = useRef<THREE.Mesh>(null!);
  const size = useThree((s) => s.size);
  const mobile = isMobile(size.width, size.height);
  const alpha = useMemo(() => radialTexture('#fff', '#000'), []);
  const [rough, nor] = useTexture([
    `${import.meta.env.BASE_URL}tex/floor_rough.jpg`,
    `${import.meta.env.BASE_URL}tex/floor_nor.jpg`,
  ]);
  useMemo(() => {
    for (const t of [rough, nor]) {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(5, 5);
      t.anisotropy = 8;
    }
  }, [rough, nor]);
  const [shadows, setShadows] = useState(true);
  useFrame(() => {
    const a = Math.max(1 - introOut() * 1.6, chapter('finale').enter);
    const vis = a > 0.01;
    mesh.current.visible = vis;
    mesh.current.position.y = floorY(mobile);
    (mesh.current.material as THREE.Material).opacity = a;
    if (vis !== shadows) setShadows(vis);
  });
  return (
    <>
      <mesh ref={mesh} rotation={[-Math.PI / 2, 0, 0]} position={[0, -1, -2]}>
        <planeGeometry args={[24, 24]} />
        <MeshReflectorMaterial
          blur={[300, 80]}
          resolution={mobile ? 512 : 1024}
          mixBlur={0.9}
          mixStrength={4}
          mixContrast={1.1}
          roughness={1}
          roughnessMap={rough}
          normalMap={nor}
          normalScale={new THREE.Vector2(0.35, 0.35)}
          depthScale={1.1}
          minDepthThreshold={0.35}
          maxDepthThreshold={1.3}
          mirror={0.75}
          color="#2a2f38"
          metalness={0.6}
          alphaMap={alpha}
          transparent
        />
      </mesh>
      {/* ombre di contatto: solo quando il pavimento si vede */}
      {shadows && (
        <ContactShadows
          position={[0, floorY(mobile) + 0.004, -1.5]}
          scale={14}
          resolution={512}
          far={3}
          blur={2.4}
          opacity={0.7}
          color="#000000"
        />
      )}
    </>
  );
}

/** luce che passa da fredda (studio) a calda (tramonto) con lo scroll */
function Lights() {
  const warm = useRef<THREE.DirectionalLight>(null!);
  const cool = useRef<THREE.DirectionalLight>(null!);
  const cool2 = useRef<THREE.DirectionalLight>(null!);
  const spot = useRef<THREE.SpotLight>(null!);
  const size = useThree((s) => s.size);
  useFrame(() => {
    const h = S.heat;
    warm.current.intensity = 2.4 * h;
    cool.current.intensity = 2.6 * (1 - h);
    cool2.current.intensity = 1.6 * (1 - h);
    const mobile = isMobile(size.width, size.height);
    spot.current.intensity = 40 * Math.max(0, 1 - introOut() * 1.8);
    spot.current.position.set(0, floorY(mobile) + 4, 0.6);
    spot.current.target.position.set(0, floorY(mobile), 0);
    spot.current.target.updateMatrixWorld();
  });
  return (
    <>
      <ambientLight intensity={0.3} />
      <directionalLight position={[-4, 6, 5]} intensity={1.4} />
      <directionalLight ref={warm} position={[5, 1.5, -3]} intensity={0} color="#ffb98a" />
      <directionalLight ref={cool} position={[-5, 3, -4]} intensity={2.6} color="#9fc3ff" />
      <directionalLight ref={cool2} position={[5, 4, -3]} intensity={1.6} color="#cfe0ff" />
      <spotLight ref={spot} angle={0.42} penumbra={0.8} decay={1.5} distance={12} color="#eef4ff" />
    </>
  );
}

export function Scene() {
  return (
    <>
      <Backdrop />
      <Manifesto />
      <CameraRig />
      <CarouselDirector />
      <Lights />
      {/* luci "da studio" generate in locale: nessun file esterno */}
      <Environment resolution={256} background={false}>
        <Lightformer form="rect" intensity={2.5} position={[-3, 4, 4]} scale={[6, 3, 1]} color="#ffffff" target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={4} position={[0, -3, -5]} scale={[12, 3, 1]} color="#ff7a3d" target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={3} position={[6, 1, -1]} scale={[2, 6, 1]} color="#a9c8ff" target={[0, 0, 0]} />
        <Lightformer form="ring" intensity={1.5} position={[0, 6, 0]} scale={4} color="#ffe3cf" target={[0, 0, 0]} />
      </Environment>
      <Floor />
      <Pedestal />
      <Avatar />
      <Laptop />
      {GHOSTS.map((g) => (
        <Ghost key={g.id} {...g} accent={ACCENT[g.id]} />
      ))}
      <Post />
    </>
  );
}

/** "pellicola": bagliore sulle luci forti, vignettatura, grana, tone mapping che non altera i colori */
function Post() {
  const size = useThree((s) => s.size);
  const mobile = isMobile(size.width, size.height);
  return (
    <EffectComposer multisampling={mobile ? 0 : 4}>
      <Bloom mipmapBlur luminanceThreshold={1} luminanceSmoothing={0.2} intensity={0.9} radius={0.75} />
      <ToneMapping mode={ToneMappingMode.NEUTRAL} />
      <Vignette offset={0.28} darkness={0.62} />
      <Noise premultiply blendFunction={BlendFunction.SOFT_LIGHT} opacity={0.35} />
    </EffectComposer>
  );
}
