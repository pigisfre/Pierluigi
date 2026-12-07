import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, MeshReflectorMaterial } from '@react-three/drei';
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

/** pedana luminosa sotto l'oggetto davanti, con anello-lampada sopra */
function Pedestal() {
  const group = useRef<THREE.Group>(null!);
  const lamp = useRef<THREE.Group>(null!);
  const size = useThree((s) => s.size);
  const color = useMemo(() => new THREE.Color(CHAPTERS[0].accent), []);
  const target = useMemo(() => new THREE.Color(), []);
  const glowTex = useMemo(() => radialTexture('rgba(255,255,255,1)', 'rgba(255,255,255,0)'), []);
  const m = useMemo(
    () => ({
      body: new THREE.MeshPhysicalMaterial({
        color: '#20242c',
        roughness: 0.25,
        metalness: 0.6,
        clearcoat: 1,
        clearcoatRoughness: 0.15,
        transparent: true,
      }),
      ring: new THREE.MeshBasicMaterial({ color, toneMapped: false, transparent: true }),
      glow: new THREE.MeshBasicMaterial({
        map: glowTex,
        color,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
      lamp: new THREE.MeshBasicMaterial({ color: '#eaf2ff', toneMapped: false, transparent: true }),
      beam: new THREE.MeshBasicMaterial({
        color: '#cfe0ff',
        transparent: true,
        opacity: 0.05,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    }),
    [color, glowTex],
  );

  useFrame((_, dt) => {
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
    m.body.opacity = a;
    m.ring.opacity = a;
    m.glow.opacity = a * 0.9;
    m.lamp.opacity = a;
    m.beam.opacity = a * 0.05;
  });

  return (
    <group ref={group}>
      <mesh position={[0, pedH / 2, 0]} material={m.body}>
        <cylinderGeometry args={[1.05, 1.12, pedH, 64]} />
      </mesh>
      <mesh position={[0, pedH, 0]} rotation={[Math.PI / 2, 0, 0]} material={m.ring}>
        <torusGeometry args={[1.05, 0.028, 12, 96]} />
      </mesh>
      <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]} material={m.glow}>
        <planeGeometry args={[5, 5]} />
      </mesh>
      <group ref={lamp}>
        <mesh rotation={[Math.PI / 2 - 0.3, 0, 0]} material={m.lamp}>
          <torusGeometry args={[0.75, 0.025, 12, 96]} />
        </mesh>
        <mesh position={[0, -1.4, 0]} material={m.beam}>
          <cylinderGeometry args={[0.75, 1.15, 2.8, 48, 1, true]} />
        </mesh>
      </group>
    </group>
  );
}

/** pavimento lucido che riflette gli oggetti, sfumato ai bordi: giostra e finale */
function Floor() {
  const mesh = useRef<THREE.Mesh>(null!);
  const size = useThree((s) => s.size);
  const alpha = useMemo(() => radialTexture('#fff', '#000'), []);
  useFrame(() => {
    const mobile = isMobile(size.width, size.height);
    const a = Math.max(1 - introOut() * 1.6, chapter('finale').enter);
    mesh.current.visible = a > 0.01;
    mesh.current.position.y = floorY(mobile);
    (mesh.current.material as THREE.Material).opacity = a;
  });
  return (
    <mesh ref={mesh} rotation={[-Math.PI / 2, 0, 0]} position={[0, -1, -2]}>
      <planeGeometry args={[22, 22]} />
      <MeshReflectorMaterial
        blur={[400, 120]}
        resolution={512}
        mixBlur={1}
        mixStrength={2.2}
        mixContrast={1}
        roughness={0.85}
        depthScale={1}
        minDepthThreshold={0.4}
        maxDepthThreshold={1.4}
        mirror={0.6}
        color="#1a1e26"
        metalness={0.5}
        alphaMap={alpha}
        transparent
      />
    </mesh>
  );
}

/** luce che passa da fredda (studio) a calda (tramonto) con lo scroll */
function Lights() {
  const warm = useRef<THREE.DirectionalLight>(null!);
  const cool = useRef<THREE.DirectionalLight>(null!);
  const spot = useRef<THREE.SpotLight>(null!);
  const size = useThree((s) => s.size);
  useFrame(() => {
    const h = S.heat;
    warm.current.intensity = 2.4 * h;
    cool.current.intensity = 2.6 * (1 - h);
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
      <spotLight ref={spot} angle={0.42} penumbra={0.8} decay={1.5} distance={12} color="#eef4ff" />
    </>
  );
}

export function Scene() {
  return (
    <>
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
    </>
  );
}
