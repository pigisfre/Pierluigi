// Il cabinato: design originale, costruito in codice dal profilo laterale.
import * as THREE from 'three';
import { useMemo, useRef } from 'react';
import { useFrame, type ThreeEvent, type ThreeElements } from '@react-three/fiber';
import { makeCrt } from './crt';
import { sideArt, marquee, deckArt, coinDoor, bezel, attract, type Palette } from './art';

/** Profilo laterale (z avanti, y in alto), in senso antiorario. */
export const PROFILE: [number, number][] = [
  [-0.4, 0],
  [0.3, 0],
  [0.3, 0.8],
  [0.46, 0.86],
  [0.46, 0.93],
  [0.2, 1.0],
  [0.06, 1.56],
  [0.16, 1.6],
  [0.16, 1.86],
  [-0.3, 1.86],
  [-0.4, 1.6],
];
export const WIDTH = 0.7;
const SIDE = 0.035;

/** Una faccia del profilo (dal punto a al punto b): centro, normale e rotazione per un piano appoggiato. */
export function face(a: number, b: number, t = 0.5) {
  const [z0, y0] = PROFILE[a];
  const [z1, y1] = PROFILE[b];
  const dz = z1 - z0;
  const dy = y1 - y0;
  const len = Math.hypot(dz, dy);
  const ny = -dz / len;
  const nz = dy / len;
  return {
    center: new THREE.Vector3(0, y0 + dy * t, z0 + dz * t),
    normal: new THREE.Vector3(0, ny, nz),
    up: new THREE.Vector3(0, dy / len, dz / len),
    rotX: Math.atan2(-ny, nz),
    len,
  };
}

function offsetPolygon(pts: [number, number][], d: number): [number, number][] {
  const n = pts.length;
  return pts.map((p, i) => {
    const a = pts[(i - 1 + n) % n];
    const b = pts[(i + 1) % n];
    const n1 = norm([p[1] - a[1], -(p[0] - a[0])]);
    const n2 = norm([b[1] - p[1], -(b[0] - p[0])]);
    const m = norm([n1[0] + n2[0], n1[1] + n2[1]]);
    const k = d / Math.max(0.35, m[0] * n1[0] + m[1] * n1[1]);
    return [p[0] + m[0] * k, p[1] + m[1] * k];
  });
}
const norm = ([x, y]: number[]) => {
  const l = Math.hypot(x, y) || 1;
  return [x / l, y / l];
};

function extrude(pts: [number, number][], depth: number, bevel = 0) {
  const s = new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y)));
  const g = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 1,
  });
  g.rotateY(-Math.PI / 2);
  g.translate(depth / 2, 0, 0);
  g.computeVertexNormals();
  return g;
}

export const SCREEN_W = 0.52;
export const SCREEN_H = 0.39;
export const screenFace = () => face(5, 6, 0.52);

type Props = {
  palette: Palette;
  /** texture dello schermo: il canvas di gioco (cabinato principale) o una demo */
  screen?: THREE.Texture;
  demo?: string;
  main?: boolean;
  crtRef?: React.MutableRefObject<THREE.ShaderMaterial | null>;
  onScreen?: (u: number, v: number) => void;
  onStick?: (dir: number) => void;
  onA?: () => void;
  onB?: () => void;
  onStart?: () => void;
  pressRef?: React.MutableRefObject<{ stick: number; stickDir: number; a: number; b: number }>;
} & ThreeElements['group'];

const pointer = (on: boolean) => () => (document.body.style.cursor = on ? 'pointer' : '');

export function Cabinet({ palette, screen, demo, main, crtRef, onScreen, onStick, onA, onB, onStart, pressRef, ...rest }: Props) {
  const mats = useMemo(() => {
    const side = sideArt(palette);
    side.wrapS = side.wrapT = THREE.RepeatWrapping;
    side.repeat.set(1 / 0.95, 1 / 1.92);
    side.offset.set(0.45 / 0.95, 0.03 / 1.92);
    const trim = new THREE.Color(palette.trim);
    return {
      body: new THREE.MeshStandardMaterial({ color: '#0d0b14', roughness: 0.55, metalness: 0.1 }),
      side: new THREE.MeshStandardMaterial({ map: side, roughness: 0.42, metalness: 0.05 }),
      trim: new THREE.MeshStandardMaterial({ color: trim, emissive: trim, emissiveIntensity: main ? 2.2 : 1.4, roughness: 0.4, toneMapped: false }),
      marquee: new THREE.MeshBasicMaterial({ map: demo ? marquee(palette, demo, 'SALA GIOCHI') : marquee(palette), toneMapped: false, color: new THREE.Color(1.35, 1.35, 1.35) }),
      deck: new THREE.MeshStandardMaterial({ map: deckArt(palette), roughness: 0.35, metalness: 0.1 }),
      coin: new THREE.MeshStandardMaterial({ map: coinDoor(), roughness: 0.35, metalness: 0.7 }),
      slot: new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 0.6, 0.25), toneMapped: false }),
      bezel: new THREE.MeshStandardMaterial({ map: bezel(palette), roughness: 0.7, color: '#8a8798' }),
      glass: new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.06, metalness: 0, transparent: true, opacity: 0.035, envMapIntensity: 0.8, depthWrite: false, specularIntensity: 0.3 }),
      metal: new THREE.MeshStandardMaterial({ color: '#c9c9d6', roughness: 0.22, metalness: 1 }),
      dark: new THREE.MeshStandardMaterial({ color: '#141219', roughness: 0.6 }),
      ball: new THREE.MeshPhysicalMaterial({ color: '#ff2d55', roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.1 }),
      btnA: new THREE.MeshPhysicalMaterial({ color: '#2de2ff', emissive: '#2de2ff', emissiveIntensity: 0.6, roughness: 0.25, clearcoat: 1 }),
      btnB: new THREE.MeshPhysicalMaterial({ color: '#ff3fa4', emissive: '#ff3fa4', emissiveIntensity: 0.6, roughness: 0.25, clearcoat: 1 }),
      btnS: new THREE.MeshPhysicalMaterial({ color: '#f4f1ff', emissive: '#f4f1ff', emissiveIntensity: 0.4, roughness: 0.25, clearcoat: 1 }),
    };
  }, [palette, main, demo]);

  const geo = useMemo(() => {
    const body = extrude(PROFILE, WIDTH - 0.004);
    const sidePts = offsetPolygon(PROFILE, 0.018);
    const side = extrude(sidePts, SIDE, 0.004);
    return { body, side };
  }, []);

  const crt = useMemo(() => {
    const tex = screen ?? attract(palette, demo ?? 'ARCADE');
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearFilter;
    tex.generateMipmaps = false;
    const m = makeCrt(tex, main ? 1.35 : 0.8);
    m.uniforms.uPower.value = main ? 0 : 1;
    m.uniforms.uLines.value = main ? 240 : 120;
    return m;
  }, [screen, palette, demo, main]);
  if (crtRef) crtRef.current = crt;

  const f = useMemo(() => ({
    screen: screenFace(),
    bez: face(5, 6),
    deck: face(4, 5),
    lip: face(3, 4),
    kick: face(1, 2, 0.62),
    vent: face(1, 2, 0.12),
    marq: face(7, 8),
    under: face(6, 7),
  }), []);

  const stick = useRef<THREE.Group>(null);
  const a = useRef<THREE.Mesh>(null);
  const b = useRef<THREE.Mesh>(null);
  const s = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    if (!main) {
      crt.uniforms.uTime.value = clock.elapsedTime;
      return;
    }
    const now = performance.now();
    const pr = pressRef?.current;
    if (!pr) return;
    const k = Math.max(0, 1 - (now - pr.stick) / 260);
    if (stick.current) stick.current.rotation.y = 0.45 * k * pr.stickDir;
    const push = (m: THREE.Mesh | null, at: number) => m && (m.position.z = 0.012 - 0.008 * Math.max(0, 1 - (now - at) / 180));
    push(a.current, pr.a);
    push(b.current, pr.b);
  });

  const click = (fn?: () => void) => (e: ThreeEvent<MouseEvent>) => {
    if (!fn) return;
    e.stopPropagation();
    fn();
  };

  const deckLen = f.deck.len;
  const interactive = main;

  return (
    <group {...rest}>
      <mesh geometry={geo.body} material={mats.body} castShadow receiveShadow />
      {[-1, 1].map((sgn) => (
        <mesh key={sgn} geometry={geo.side} material={[mats.side, mats.trim]} position={[sgn * (WIDTH / 2 + SIDE / 2), 0, 0]} castShadow />
      ))}

      {/* insegna */}
      <mesh position={f.marq.center.clone().addScaledVector(f.marq.normal, 0.003)} rotation={[f.marq.rotX, 0, 0]} material={mats.marquee}>
        <planeGeometry args={[WIDTH - 0.02, f.marq.len - 0.02]} />
      </mesh>
      {/* cornice, schermo e vetro */}
      <mesh position={f.bez.center.clone().addScaledVector(f.bez.normal, 0.002)} rotation={[f.bez.rotX, 0, 0]} material={mats.bezel}>
        <planeGeometry args={[WIDTH - 0.01, f.bez.len - 0.01]} />
      </mesh>
      <mesh
        position={f.screen.center.clone().addScaledVector(f.screen.normal, 0.004)}
        rotation={[f.screen.rotX, 0, 0]}
        material={crt}
        onClick={interactive ? (e) => (e.stopPropagation(), e.uv && onScreen?.(e.uv.x, e.uv.y)) : undefined}
        onPointerOver={interactive ? pointer(true) : undefined}
        onPointerOut={interactive ? pointer(false) : undefined}
      >
        <planeGeometry args={[SCREEN_W, SCREEN_H]} />
      </mesh>
      <mesh position={f.screen.center.clone().addScaledVector(f.screen.normal, 0.012)} rotation={[f.screen.rotX, 0, 0]} material={mats.glass} raycast={() => null}>
        <planeGeometry args={[WIDTH - 0.04, f.bez.len - 0.04]} />
      </mesh>

      {/* piano comandi */}
      <group position={f.deck.center.clone().addScaledVector(f.deck.normal, 0.002)} rotation={[f.deck.rotX, 0, 0]}>
        <mesh material={mats.deck}>
          <planeGeometry args={[WIDTH - 0.004, deckLen]} />
        </mesh>
        {/* joystick */}
        <group position={[-0.12, 0.01, 0]}>
          <mesh material={mats.dark} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.004]}>
            <cylinderGeometry args={[0.038, 0.042, 0.008, 28]} />
          </mesh>
          <group
            ref={stick}
            onClick={click(() => onStick?.(1))}
            onPointerOver={interactive ? pointer(true) : undefined}
            onPointerOut={interactive ? pointer(false) : undefined}
          >
            <mesh material={mats.metal} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.04]}>
              <cylinderGeometry args={[0.006, 0.006, 0.07, 12]} />
            </mesh>
            <mesh material={mats.ball} position={[0, 0, 0.085]}>
              <sphereGeometry args={[0.024, 28, 20]} />
            </mesh>
          </group>
        </group>
        {/* pulsanti */}
        {([
          [a, mats.btnA, 0.06, onA],
          [b, mats.btnB, 0.135, onB],
          [s, mats.btnS, 0.235, onStart],
        ] as const).map(([ref, m, x, fn], i) => (
          <group key={i} position={[x, i === 2 ? 0.0 : 0.012, 0]}>
            <mesh material={mats.dark} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.004]}>
              <cylinderGeometry args={[i === 2 ? 0.02 : 0.03, i === 2 ? 0.02 : 0.03, 0.008, 28]} />
            </mesh>
            <mesh
              ref={ref}
              material={m}
              rotation={[Math.PI / 2, 0, 0]}
              position={[0, 0, 0.012]}
              onClick={click(fn)}
              onPointerOver={interactive ? pointer(true) : undefined}
              onPointerOut={interactive ? pointer(false) : undefined}
            >
              <cylinderGeometry args={[i === 2 ? 0.013 : 0.022, i === 2 ? 0.013 : 0.022, 0.014, 28]} />
            </mesh>
          </group>
        ))}
      </group>

      {/* sportello monete */}
      <group position={f.kick.center.clone().addScaledVector(f.kick.normal, 0.003)} rotation={[f.kick.rotX, 0, 0]}>
        <mesh material={mats.coin} onClick={click(onStart)} onPointerOver={interactive ? pointer(true) : undefined} onPointerOut={interactive ? pointer(false) : undefined}>
          <planeGeometry args={[0.3, 0.24]} />
        </mesh>
        {[-0.06, 0.06].map((x) => (
          <mesh key={x} material={mats.slot} position={[x, -0.02, 0.002]}>
            <planeGeometry args={[0.028, 0.05]} />
          </mesh>
        ))}
      </group>
      {/* griglia di ventilazione */}
      <group position={f.vent.center.clone().addScaledVector(f.vent.normal, 0.003)} rotation={[f.vent.rotX, 0, 0]}>
        {[-0.03, -0.01, 0.01, 0.03].map((y) => (
          <mesh key={y} material={mats.dark} position={[0, y, 0]}>
            <planeGeometry args={[0.34, 0.008]} />
          </mesh>
        ))}
      </group>
    </group>
  );
}
