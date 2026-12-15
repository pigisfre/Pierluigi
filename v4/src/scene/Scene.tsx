// La scrivania: un portatile (o un tablet, su schermi stretti), pochi oggetti, luce morbida.
// Scorrendo, la camera parte da lontano e arriva dritta sullo schermo finché lo copre tutto:
// lì il sito prende il posto del 3D.
import * as THREE from 'three';
import { useEffect, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, RoundedBox } from '@react-three/drei';
import { G } from '../game/state';
import { enter } from '../game/nav';
import { ASPECT, deviceFor, drawIntro, type Device } from '../intro';

const DESK = 0.75;
const FOV = 32;

type Frame = {
  /** cerniera (portatile) o bordo d'appoggio (tablet) */
  pivot: THREE.Vector3;
  tilt: number;
  sw: number;
  sh: number;
  /** distanza del centro dello schermo dal pivot, lungo il coperchio */
  lift: number;
  center: THREE.Vector3;
  normal: THREE.Vector3;
};

function frameOf(d: Device): Frame {
  const laptop = d === 'laptop';
  const sw = laptop ? 0.31 : 0.172;
  const sh = sw / ASPECT[d];
  const tilt = laptop ? -0.2 : -0.27;
  const pivot = laptop ? new THREE.Vector3(0, DESK + 0.014, -0.112) : new THREE.Vector3(0, DESK + 0.03, -0.02);
  const lift = laptop ? 0.118 : 0.128;
  const up = new THREE.Vector3(0, Math.cos(tilt), Math.sin(tilt));
  const normal = new THREE.Vector3(0, -Math.sin(tilt), Math.cos(tilt));
  const center = pivot.clone().addScaledVector(up, lift).addScaledVector(normal, 0.0046);
  return { pivot, tilt, sw, sh, lift, center, normal };
}

function Rig({ f, device }: { f: Frame; device: Device }) {
  const { camera, size, pointer } = useThree();
  const t = useMemo(() => ({ far: new THREE.Vector3(), farT: new THREE.Vector3(), near: new THREE.Vector3(), pos: new THREE.Vector3(), tgt: new THREE.Vector3(), sway: new THREE.Vector2() }), []);

  useFrame((_, dt) => {
    const cam = camera as THREE.PerspectiveCamera;
    if (cam.fov !== FOV || cam.near !== 0.02) {
      cam.fov = FOV;
      cam.near = 0.02;
      cam.updateProjectionMatrix();
    }
    const asp = size.width / size.height;
    const s = ASPECT[device];
    // schermo che copre la finestra: combacia sul lato "stretto"
    const visH = asp < s ? f.sh : f.sw / asp;
    const dist = visH / 2 / Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    t.near.copy(f.center).addScaledVector(f.normal, dist);

    // da lontano: il dispositivo a destra su desktop (a sinistra c'è il nome), in alto su telefono
    if (device === 'laptop') {
      t.far.set(-0.5, 0.36, 0.95).add(f.center);
      t.farT.set(-0.16, -0.07, 0).add(f.center);
    } else {
      t.far.set(-0.3, 0.34, 1.3).add(f.center);
      t.farT.set(0.02, -0.2, 0).add(f.center);
    }
    const e = G.intro;
    const away = 1 - e;
    // niente ritardo: a fine corsa la camera deve essere esattamente sullo schermo
    t.sway.lerp(pointer, 1 - Math.exp(-dt * 3));
    t.pos.lerpVectors(t.far, t.near, e);
    t.pos.y += Math.sin(e * Math.PI) * 0.05;
    t.pos.x += t.sway.x * 0.05 * away;
    t.pos.y += t.sway.y * 0.03 * away;
    t.tgt.lerpVectors(t.farT, f.center, e);
    cam.position.copy(t.pos);
    cam.lookAt(t.tgt);
  });
  return null;
}

function Screen({ f, device }: { f: Frame; device: Device }) {
  const { size, gl } = useThree();
  const cv = useMemo(() => document.createElement('canvas'), []);
  const tex = useMemo(() => {
    const x = new THREE.CanvasTexture(cv);
    x.colorSpace = THREE.SRGBColorSpace;
    x.anisotropy = 8;
    return x;
  }, [cv]);
  useEffect(() => {
    drawIntro(cv, size.width, size.height, device, gl.getPixelRatio());
    tex.needsUpdate = true;
  }, [cv, tex, size.width, size.height, device, gl]);
  useEffect(() => () => tex.dispose(), [tex]);
  return (
    <mesh
      position={[0, f.lift, 0.0046]}
      onClick={(e) => {
        e.stopPropagation();
        enter();
      }}
      onPointerOver={() => (document.body.style.cursor = 'pointer')}
      onPointerOut={() => (document.body.style.cursor = '')}
    >
      <planeGeometry args={[f.sw, f.sh]} />
      <meshBasicMaterial map={tex} toneMapped={false} fog={false} />
    </mesh>
  );
}

/** tasti disegnati: una griglia di tasti chiari su fondo scuro, nessun marchio */
function useKeys() {
  return useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 420;
    const x = c.getContext('2d')!;
    x.fillStyle = '#26231f';
    x.fillRect(0, 0, c.width, c.height);
    x.fillStyle = '#3a3631';
    const rows = [14, 14, 13, 12, 11];
    const g = 8;
    const kw = (c.width - g * 15) / 14;
    const kh = (c.height - g * 7) / 6;
    rows.forEach((n, r) => {
      const w = (c.width - g * (n + 1)) / n;
      for (let i = 0; i < n; i++) x.fillRect(g + i * (w + g), g + r * (kh + g), w, kh);
    });
    // fila in basso con la barra spaziatrice
    const y = g + 5 * (kh + g);
    x.fillRect(g, y, kw * 1.4, kh);
    x.fillRect(g * 2 + kw * 1.4, y, kw, kh);
    x.fillRect(g * 3 + kw * 2.4, y, kw * 7, kh);
    x.fillRect(g * 4 + kw * 9.4, y, kw, kh);
    x.fillRect(g * 5 + kw * 10.4, y, kw * 2.4, kh);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }, []);
}

const SHELL = '#d6d0c6';
const BEZEL = '#121110';

function Laptop({ f }: { f: Frame }) {
  const keys = useKeys();
  return (
    <group>
      {/* base */}
      <RoundedBox args={[0.34, 0.014, 0.236]} radius={0.006} smoothness={3} position={[0, DESK + 0.007, 0.006]}>
        <meshStandardMaterial color={SHELL} roughness={0.42} metalness={0.35} />
      </RoundedBox>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, DESK + 0.0142, -0.045]}>
        <planeGeometry args={[0.3, 0.12]} />
        <meshStandardMaterial map={keys} roughness={0.7} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, DESK + 0.0142, 0.07]}>
        <planeGeometry args={[0.11, 0.068]} />
        <meshStandardMaterial color="#cbc4b9" roughness={0.35} metalness={0.3} />
      </mesh>
      {/* coperchio */}
      <group position={f.pivot} rotation={[f.tilt, 0, 0]}>
        <RoundedBox args={[0.34, 0.224, 0.007]} radius={0.005} smoothness={3} position={[0, 0.112, 0.0005]}>
          <meshStandardMaterial color={SHELL} roughness={0.42} metalness={0.35} />
        </RoundedBox>
        <mesh position={[0, 0.112, 0.0041]}>
          <planeGeometry args={[0.332, 0.216]} />
          <meshStandardMaterial color={BEZEL} roughness={0.25} />
        </mesh>
        <Screen f={f} device="laptop" />
      </group>
    </group>
  );
}

function Tablet({ f }: { f: Frame }) {
  return (
    <group>
      {/* supporto: piede e schienale */}
      <RoundedBox args={[0.12, 0.012, 0.12]} radius={0.004} smoothness={3} position={[0, DESK + 0.006, -0.04]}>
        <meshStandardMaterial color={SHELL} roughness={0.42} metalness={0.35} />
      </RoundedBox>
      <RoundedBox args={[0.1, 0.012, 0.012]} radius={0.004} smoothness={3} position={[0, DESK + 0.018, 0.004]}>
        <meshStandardMaterial color={SHELL} roughness={0.42} metalness={0.35} />
      </RoundedBox>
      <group position={f.pivot} rotation={[f.tilt, 0, 0]}>
        <mesh position={[0, 0.07, -0.012]} rotation={[0.1, 0, 0]}>
          <boxGeometry args={[0.05, 0.14, 0.008]} />
          <meshStandardMaterial color={SHELL} roughness={0.42} metalness={0.35} />
        </mesh>
        <RoundedBox args={[0.19, 0.254, 0.007]} radius={0.012} smoothness={4} position={[0, f.lift, 0.0006]}>
          <meshStandardMaterial color={BEZEL} roughness={0.3} />
        </RoundedBox>
        <Screen f={f} device="tablet" />
      </group>
    </group>
  );
}

/** pochi oggetti, solo per dare scala: tazza, quaderno, pianta */
function Props({ device }: { device: Device }) {
  const wide = device === 'laptop';
  return (
    <group>
      <group position={[wide ? 0.28 : 0.17, DESK, wide ? -0.02 : 0.05]}>
        <mesh position={[0, 0.047, 0]} castShadow>
          <cylinderGeometry args={[0.038, 0.034, 0.094, 40]} />
          <meshStandardMaterial color="#d23c22" roughness={0.45} />
        </mesh>
        <mesh position={[0.045, 0.05, 0]} rotation={[0, 0, Math.PI / 2]}>
          <torusGeometry args={[0.022, 0.006, 12, 24, Math.PI]} />
          <meshStandardMaterial color="#d23c22" roughness={0.45} />
        </mesh>
      </group>
      <group position={[wide ? -0.36 : -0.2, DESK, wide ? 0.04 : 0.08]} rotation={[0, 0.22, 0]}>
        <RoundedBox args={[0.15, 0.012, 0.21]} radius={0.003} smoothness={2} position={[0, 0.006, 0]}>
          <meshStandardMaterial color="#2a2622" roughness={0.8} />
        </RoundedBox>
        <mesh position={[0.03, 0.016, 0]} rotation={[Math.PI / 2, 0, 0.15]}>
          <cylinderGeometry args={[0.004, 0.004, 0.17, 10]} />
          <meshStandardMaterial color="#e9b04a" roughness={0.5} />
        </mesh>
      </group>
      <group position={[wide ? -0.42 : -0.24, DESK, -0.38]} scale={0.8}>
        <mesh position={[0, 0.045, 0]}>
          <cylinderGeometry args={[0.05, 0.04, 0.09, 32]} />
          <meshStandardMaterial color="#ebe5d8" roughness={0.9} />
        </mesh>
        {[
          [0, 0.13, 0, 0.055],
          [0.035, 0.11, 0.02, 0.04],
          [-0.03, 0.115, -0.01, 0.042],
        ].map(([x, y, z, r], i) => (
          <mesh key={i} position={[x, y, z]}>
            <icosahedronGeometry args={[r, 1]} />
            <meshStandardMaterial color="#55663f" roughness={0.9} flatShading envMapIntensity={0.3} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function Room() {
  return (
    <group>
      {/* piano della scrivania */}
      <mesh position={[0, DESK - 0.02, -0.1]}>
        <boxGeometry args={[2.6, 0.04, 1.1]} />
        <meshStandardMaterial color="#e6d3b3" roughness={0.85} envMapIntensity={0.35} />
      </mesh>
      {/* parete */}
      <mesh position={[0, 1.5, -0.65]}>
        <planeGeometry args={[8, 4]} />
        <meshStandardMaterial color="#ebe5d8" roughness={0.95} />
      </mesh>
    </group>
  );
}

export function Scene() {
  const size = useThree((s) => s.size);
  const device = deviceFor(size.width, size.height);
  const f = useMemo(() => frameOf(device), [device]);
  G.mobile = device === 'tablet';
  return (
    <>
      <color attach="background" args={['#f3efe6']} />
      <fog attach="fog" args={['#f3efe6', 2.5, 6]} />
      <Rig f={f} device={device} />
      <hemisphereLight args={["#fffaf0", "#d8ccb8", 1.1]} />
      <ambientLight intensity={0.35} color="#fff8ee" />
      <directionalLight position={[-1.5, 3, 2]} intensity={1.3} color="#ffffff" />
      <spotLight position={[0.6, 2.2, 1.2]} angle={0.55} penumbra={0.9} intensity={6} color="#fff4e4" decay={2} distance={5} />
      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={1.4} color="#ffffff" position={[-2, 2, 2]} scale={[2, 3, 1]} />
        <Lightformer form="rect" intensity={1.2} color="#fff4e4" position={[2, 2, 2]} scale={[2, 3, 1]} />
        <Lightformer form="rect" intensity={1} color="#ffffff" position={[0, 3, 1]} scale={[3, 1, 1]} />
      </Environment>

      {device === 'laptop' ? <Laptop f={f} /> : <Tablet f={f} />}
      <Props device={device} />
      <Room />
      <ContactShadows position={[0, DESK + 0.001, -0.05]} scale={1.6} opacity={0.3} blur={2.6} far={0.12} resolution={512} frames={1} color="#3a3127" />
    </>
  );
}
