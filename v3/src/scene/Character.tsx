import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { reducedMotion } from './poses';

// Personaggio 3D originale, costruito in codice: proporzioni da "giocattolo",
// capelli ricci, barba corta, occhi chiari, felpa nera, cargo, sneakers con accenti
// arancioni e badge al collo (senza scritte né loghi).
// Unità interne: altezza 1.8; il gruppo esterno lo riporta ad altezza 1 con l'origine al centro.

const H = 1.8;

const C = {
  skin: '#dfa680',
  hair: '#6b4428',
  beard: '#6a4630',
  hoodie: '#2b2f38',
  hoodieDark: '#22252c',
  pants: '#3a3f4a',
  shoe: '#17191e',
  sole: '#f1ece2',
  orange: '#ff7a1a',
  iris: '#7c9aae',
  brow: '#46301f',
};

type V3 = [number, number, number];

/**
 * Viso dipinto sulla testa (texture equirettangolare della sfera): occhi chiari,
 * sopracciglia folte, barba corta sfumata, baffi e sorriso. Stile da personaggio di gioco.
 * Coordinate: az = gradi dal centro del viso (positivo verso destra del personaggio),
 * el = gradi dall'alto della testa (90 = equatore).
 */
function makeFace() {
  const W = 2048;
  const Hh = 1024;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = Hh;
  const g = c.getContext('2d')!;
  const px = W / 360;
  const X = (az: number) => (0.25 + az / 360) * W;
  const Y = (el: number) => (el / 180) * Hh;
  g.fillStyle = C.skin;
  g.fillRect(0, 0, W, Hh);

  // guance leggermente rosate
  for (const s of [-1, 1]) {
    const gr = g.createRadialGradient(X(s * 30), Y(98), 0, X(s * 30), Y(98), 14 * px);
    gr.addColorStop(0, 'rgba(226,120,100,0.28)');
    gr.addColorStop(1, 'rgba(226,120,100,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, W, Hh);
  }

  // barba: maschera morbida (basette → guance → mento), poi "puntinata" per l'effetto corto
  const beard = document.createElement('canvas');
  beard.width = W;
  beard.height = Hh;
  const b = beard.getContext('2d')!;
  b.filter = `blur(${3.2 * px}px)`;
  b.fillStyle = '#000';
  b.beginPath();
  b.moveTo(X(-80), Y(78));
  b.bezierCurveTo(X(-62), Y(86), X(-42), Y(100), X(-24), Y(103));
  b.bezierCurveTo(X(-12), Y(101), X(12), Y(101), X(24), Y(103));
  b.bezierCurveTo(X(42), Y(100), X(62), Y(86), X(80), Y(78));
  b.lineTo(X(84), Y(120));
  b.bezierCurveTo(X(60), Y(160), X(-60), Y(160), X(-84), Y(120));
  b.closePath();
  b.fill();
  b.filter = 'none';
  // bocca libera dalla barba
  b.globalCompositeOperation = 'destination-out';
  b.filter = `blur(${1.2 * px}px)`;
  b.beginPath();
  b.ellipse(X(0), Y(116.5), 11 * px, 3.2 * px, 0, 0, Math.PI * 2);
  b.fill();
  b.filter = 'none';
  // colore + grana
  b.globalCompositeOperation = 'source-in';
  b.fillStyle = C.beard;
  b.fillRect(0, 0, W, Hh);
  b.globalCompositeOperation = 'source-atop';
  let seed = 3;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 26000; i++) {
    const x = X(-90 + rnd() * 180);
    const y = Y(75 + rnd() * 90);
    b.fillStyle = rnd() > 0.5 ? 'rgba(40,24,14,0.55)' : 'rgba(130,90,60,0.35)';
    b.fillRect(x, y, 2.2, 2.2);
  }
  g.globalAlpha = 0.72;
  g.drawImage(beard, 0, 0);
  g.globalAlpha = 1;

  // baffi
  g.fillStyle = C.beard;
  g.filter = `blur(${0.6 * px}px)`;
  g.beginPath();
  g.moveTo(X(-15), Y(113));
  g.quadraticCurveTo(X(-8), Y(106.5), X(0), Y(108.5));
  g.quadraticCurveTo(X(8), Y(106.5), X(15), Y(113));
  g.quadraticCurveTo(X(0), Y(110.5), X(-15), Y(113));
  g.fill();
  g.filter = 'none';

  // sorriso
  g.strokeStyle = '#5b231d';
  g.lineCap = 'round';
  g.lineWidth = 1.5 * px;
  g.beginPath();
  g.moveTo(X(-10), Y(115));
  g.quadraticCurveTo(X(0), Y(120.5), X(10), Y(115));
  g.stroke();
  g.strokeStyle = 'rgba(160,80,70,0.6)';
  g.lineWidth = 1 * px;
  g.beginPath();
  g.moveTo(X(-5), Y(121.5));
  g.quadraticCurveTo(X(0), Y(123), X(5), Y(121.5));
  g.stroke();

  // occhi
  for (const s of [-1, 1]) {
    const cx = X(s * 21);
    const cy = Y(81);
    g.save();
    g.beginPath();
    g.ellipse(cx, cy, 10 * px, 7.2 * px, 0, 0, Math.PI * 2);
    g.clip();
    g.fillStyle = '#fbf8f3';
    g.fillRect(cx - 12 * px, cy - 9 * px, 24 * px, 18 * px);
    const ir = g.createRadialGradient(cx, cy, 0, cx, cy, 6 * px);
    ir.addColorStop(0, '#a9c3d3');
    ir.addColorStop(0.75, C.iris);
    ir.addColorStop(1, '#41596a');
    g.fillStyle = ir;
    g.beginPath();
    g.arc(cx + s * -0.6 * px, cy + 0.4 * px, 6 * px, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#121416';
    g.beginPath();
    g.arc(cx + s * -0.6 * px, cy + 0.4 * px, 2.8 * px, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.arc(cx + 1.8 * px, cy - 1.8 * px, 1.3 * px, 0, Math.PI * 2);
    g.fill();
    // palpebra superiore in ombra
    g.fillStyle = 'rgba(120,70,50,0.25)';
    g.fillRect(cx - 12 * px, cy - 9 * px, 24 * px, 4 * px);
    g.restore();
    // linea delle ciglia
    g.strokeStyle = '#2a1a12';
    g.lineWidth = 1.3 * px;
    g.beginPath();
    g.ellipse(cx, cy, 10 * px, 7.2 * px, 0, Math.PI * 1.08, Math.PI * 1.92);
    g.stroke();
  }

  // sopracciglia folte, leggermente arcuate
  g.strokeStyle = C.brow;
  g.lineCap = 'round';
  for (const s of [-1, 1]) {
    g.lineWidth = 3.6 * px;
    g.beginPath();
    g.moveTo(X(s * 11), Y(70));
    g.quadraticCurveTo(X(s * 21), Y(65), X(s * 32), Y(69));
    g.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function Limb({ a, b, r, mat }: { a: V3; b: V3; r: number; mat: THREE.Material }) {
  const { pos, quat, len } = useMemo(() => {
    const va = new THREE.Vector3(...a);
    const vb = new THREE.Vector3(...b);
    const dir = vb.clone().sub(va);
    const len = dir.length();
    const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    return { pos: va.add(vb).multiplyScalar(0.5), quat, len };
  }, [a, b]);
  return (
    <mesh position={pos} quaternion={quat} material={mat}>
      <capsuleGeometry args={[r, len, 8, 20]} />
    </mesh>
  );
}

// articolazioni (x destra, y su, z avanti)
const J = {
  shL: [-0.25, 1.37, 0] as V3,
  shR: [0.25, 1.37, 0] as V3,
  elL: [-0.31, 1.11, -0.01] as V3,
  elR: [0.32, 1.12, 0.02] as V3,
  wrL: [-0.33, 0.88, 0.06] as V3,
  wrR: [0.31, 0.9, 0.09] as V3,
  hipL: [-0.1, 0.86, 0] as V3,
  hipR: [0.1, 0.86, 0] as V3,
  knL: [-0.115, 0.48, 0.02] as V3,
  knR: [0.125, 0.48, 0.01] as V3,
  anL: [-0.125, 0.12, 0] as V3,
  anR: [0.14, 0.12, -0.01] as V3,
};

/** riccioli: sfere distribuite sulla calotta, con variazioni di grandezza e colore */
function useCurls() {
  return useMemo(() => {
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const list: { p: THREE.Vector3; s: number; c: number; rot: THREE.Euler }[] = [];
    const d = new THREE.Vector3();
    let guard = 0;
    while (list.length < 130 && guard++ < 5000) {
      d.set(rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1);
      if (d.lengthSq() > 1 || d.lengthSq() < 0.01) continue;
      d.normalize();
      // niente capelli sul viso e sotto le orecchie (dietro scendono un po' di più)
      if (d.y < 0.5 && d.z > 0.3) continue; // fronte libera
      if (d.y < -0.05 && d.z > -0.2) continue;
      if (d.y < -0.4) continue;
      if (Math.abs(d.x) > 0.85 && d.y < 0.25) continue; // orecchie scoperte
      const r = 0.172 + rnd() * 0.03 + Math.max(0, d.y) * 0.025; // un po' di volume in alto
      list.push({
        p: new THREE.Vector3(d.x * r * 1.02, d.y * r * 1.1 + 0.02, d.z * r),
        s: 0.045 + rnd() * 0.03,
        c: rnd(),
        rot: new THREE.Euler(rnd() * 3, rnd() * 3, rnd() * 3),
      });
    }
    // ciuffo che cade sulla fronte
    for (const [x, y, z, s] of [
      [-0.075, 0.13, 0.13, 0.045],
      [0.0, 0.145, 0.135, 0.05],
      [0.085, 0.125, 0.125, 0.042],
      [0.045, 0.118, 0.145, 0.034],
    ])
      list.push({ p: new THREE.Vector3(x, y, z), s, c: rnd(), rot: new THREE.Euler(0.8, rnd(), rnd()) });
    return list;
  }, []);
}

export function Character() {
  const torso = useRef<THREE.Group>(null!);
  const head = useRef<THREE.Group>(null!);
  const curlsMesh = useRef<THREE.InstancedMesh>(null!);
  const curls = useCurls();

  const m = useMemo(() => {
    const std = (color: string, roughness: number, extra: Partial<THREE.MeshPhysicalMaterialParameters> = {}) =>
      new THREE.MeshPhysicalMaterial({ color, roughness, metalness: 0, ...extra });
    return {
      face: std('#ffffff', 0.6, { map: makeFace(), sheen: 0.25, sheenColor: new THREE.Color('#ffcfb0') }),
      skin: std(C.skin, 0.55, { sheen: 0.3, sheenColor: new THREE.Color('#ffcfb0') }),
      hair: std(C.hair, 0.6, { sheen: 0.6, sheenColor: new THREE.Color('#a8774f') }),
      beard: std(C.beard, 0.95),
      hoodie: std(C.hoodie, 0.88, { sheen: 0.5, sheenRoughness: 0.6, sheenColor: new THREE.Color('#4a5060') }),
      hoodieDark: std(C.hoodieDark, 0.9),
      pants: std(C.pants, 0.85, { sheen: 0.3, sheenColor: new THREE.Color('#555b66') }),
      shoe: std(C.shoe, 0.45, { clearcoat: 0.4 }),
      sole: std(C.sole, 0.6),
      orange: std(C.orange, 0.45, { emissive: new THREE.Color(C.orange), emissiveIntensity: 0.08 }),
      white: std('#f7f5f0', 0.3, { clearcoat: 0.6 }),
      eyeWhite: std('#fbfaf7', 0.25, { clearcoat: 1 }),
      iris: std(C.iris, 0.3, { clearcoat: 1 }),
      pupil: std('#0d0f12', 0.2, { clearcoat: 1 }),
      brow: std(C.brow, 0.9),
      mouth: std('#6d2f26', 0.6),
      clip: std('#2a2d33', 0.4, { metalness: 0.7 }),
    };
  }, []);

  const g = useMemo(
    () => ({
      shoe: new RoundedBoxGeometry(0.15, 0.11, 0.3, 3, 0.045),
      sole: new RoundedBoxGeometry(0.16, 0.04, 0.32, 3, 0.018),
      stripe: new RoundedBoxGeometry(0.01, 0.045, 0.13, 2, 0.004),
      heel: new RoundedBoxGeometry(0.1, 0.06, 0.03, 2, 0.012),
      pocket: new RoundedBoxGeometry(0.05, 0.15, 0.13, 2, 0.02),
      kanga: new RoundedBoxGeometry(0.27, 0.12, 0.03, 3, 0.014),
      badge: new RoundedBoxGeometry(0.085, 0.12, 0.012, 2, 0.008),
      lanyard: new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(-0.08, 1.44, 0.06),
          new THREE.Vector3(-0.07, 1.33, 0.155),
          new THREE.Vector3(-0.02, 1.2, 0.19),
          new THREE.Vector3(0, 1.17, 0.195),
          new THREE.Vector3(0.02, 1.2, 0.19),
          new THREE.Vector3(0.07, 1.33, 0.155),
          new THREE.Vector3(0.08, 1.44, 0.06),
        ]),
        48,
        0.009,
        6,
        false,
      ),
      hairCap: new THREE.SphereGeometry(0.18, 40, 20, 0, Math.PI * 2, 0, Math.PI * 0.4),
      curl: new THREE.IcosahedronGeometry(1, 2),
    }),
    [],
  );

  useLayoutEffect(() => {
    const mtx = new THREE.Matrix4();
    const col = new THREE.Color();
    const base = new THREE.Color(C.hair);
    curls.forEach((c, i) => {
      // ciocche allungate e ruotate a caso: ricci morbidi, non palline
      mtx.compose(c.p, new THREE.Quaternion().setFromEuler(c.rot), new THREE.Vector3(c.s * 1.35, c.s * 0.7, c.s));
      curlsMesh.current.setMatrixAt(i, mtx);
      col.copy(base).offsetHSL(0, 0, (c.c - 0.5) * 0.08);
      curlsMesh.current.setColorAt(i, col);
    });
    curlsMesh.current.instanceMatrix.needsUpdate = true;
    if (curlsMesh.current.instanceColor) curlsMesh.current.instanceColor.needsUpdate = true;
  }, [curls]);

  useFrame((state, dt) => {
    if (reducedMotion()) return;
    const t = state.clock.elapsedTime;
    // respiro
    const br = Math.sin(t * 1.8) * 0.012;
    torso.current.scale.set(1 + br * 0.5, 1 + br, 1 + br);
    // la testa segue un po' il mouse
    const k = 1 - Math.exp(-dt * 5);
    head.current.rotation.y += (state.pointer.x * 0.35 - head.current.rotation.y) * k;
    head.current.rotation.x += (-state.pointer.y * 0.12 + Math.sin(t * 0.7) * 0.02 - head.current.rotation.x) * k;
    head.current.rotation.z = Math.sin(t * 0.5) * 0.025;
  });

  const side = (s: 1 | -1) => (s === 1 ? 'R' : 'L');

  return (
    <group scale={1 / H} position={[0, -0.5, 0]}>
      {/* --- gambe e scarpe --- */}
      {([-1, 1] as const).map((s) => {
        const hip = J[`hip${side(s)}`];
        const kn = J[`kn${side(s)}`];
        const an = J[`an${side(s)}`];
        return (
          <group key={s}>
            <Limb a={hip} b={kn} r={0.1} mat={m.pants} />
            <Limb a={kn} b={an} r={0.088} mat={m.pants} />
            {/* tasca cargo */}
            <mesh geometry={g.pocket} material={m.pants} position={[hip[0] + s * 0.1, 0.66, 0.01]} />
            {/* polsino arricciato */}
            <mesh position={[an[0], 0.16, an[2]]} rotation={[Math.PI / 2, 0, 0]} material={m.pants}>
              <torusGeometry args={[0.083, 0.022, 8, 24]} />
            </mesh>
            <group position={[an[0], 0, an[2] + 0.045]} rotation={[0, s * 0.12, 0]}>
              <mesh geometry={g.shoe} material={m.shoe} position={[0, 0.085, 0]} />
              <mesh geometry={g.sole} material={m.sole} position={[0, 0.025, 0]} />
              <mesh geometry={g.stripe} material={m.orange} position={[s * 0.076, 0.08, 0.02]} />
              <mesh geometry={g.heel} material={m.orange} position={[0, 0.12, -0.15]} />
              {/* lacci */}
              {[0, 1, 2].map((i) => (
                <mesh key={i} position={[0, 0.142, 0.03 + i * 0.035]} material={m.sole}>
                  <boxGeometry args={[0.06, 0.008, 0.01]} />
                </mesh>
              ))}
            </group>
          </group>
        );
      })}

      {/* --- busto (respira) --- */}
      <group ref={torso} position={[0, 0.86, 0]}>
        <group position={[0, -0.86, 0]}>
          {/* bacino */}
          <mesh position={[0, 0.88, 0]} scale={[1.2, 0.75, 0.85]} material={m.pants}>
            <sphereGeometry args={[0.16, 24, 16]} />
          </mesh>
          {/* felpa */}
          <mesh position={[0, 1.15, 0]} scale={[1.12, 1, 0.76]} material={m.hoodie}>
            <capsuleGeometry args={[0.2, 0.3, 10, 28]} />
          </mesh>
          {/* fondo felpa a costine */}
          <mesh position={[0, 0.93, 0]} scale={[1.12, 1, 0.78]} rotation={[Math.PI / 2, 0, 0]} material={m.hoodieDark}>
            <torusGeometry args={[0.185, 0.035, 10, 40]} />
          </mesh>
          <mesh geometry={g.kanga} material={m.hoodieDark} position={[0, 1.02, 0.148]} rotation={[0.12, 0, 0]} />
          {/* cappuccio dietro il collo */}
          <mesh position={[0, 1.43, -0.04]} rotation={[Math.PI / 2 + 0.35, 0, 0]} scale={[1.15, 1, 1]} material={m.hoodie}>
            <torusGeometry args={[0.12, 0.055, 12, 32]} />
          </mesh>
          {/* spalle */}
          {([-1, 1] as const).map((s) => (
            <mesh key={s} position={J[`sh${side(s)}`]} material={m.hoodie}>
              <sphereGeometry args={[0.082, 20, 14]} />
            </mesh>
          ))}
          {/* braccia */}
          {([-1, 1] as const).map((s) => {
            const sh = J[`sh${side(s)}`];
            const el = J[`el${side(s)}`];
            const wr = J[`wr${side(s)}`];
            return (
              <group key={s}>
                <Limb a={sh} b={el} r={0.068} mat={m.hoodie} />
                <Limb a={el} b={wr} r={0.062} mat={m.hoodie} />
                <mesh position={[wr[0], wr[1] + 0.02, wr[2]]} material={m.hoodieDark} rotation={[0.25, 0, s * 0.1]}>
                  <torusGeometry args={[0.06, 0.02, 8, 20]} />
                </mesh>
                {/* mano */}
                <mesh position={[wr[0] + s * 0.005, wr[1] - 0.06, wr[2] + 0.01]} scale={[0.85, 1.15, 0.7]} material={m.skin}>
                  <sphereGeometry args={[0.058, 20, 14]} />
                </mesh>
                <mesh position={[wr[0] - s * 0.03, wr[1] - 0.045, wr[2] + 0.04]} rotation={[0.4, 0, s * 0.5]} material={m.skin}>
                  <capsuleGeometry args={[0.017, 0.04, 4, 10]} />
                </mesh>
              </group>
            );
          })}
          {/* cordino e badge (senza scritte) */}
          <mesh geometry={g.lanyard} material={m.orange} />
          <mesh position={[0, 1.165, 0.198]} material={m.clip}>
            <boxGeometry args={[0.022, 0.03, 0.012]} />
          </mesh>
          <mesh geometry={g.badge} material={m.white} position={[0, 1.1, 0.205]} rotation={[0.08, 0, 0]} />
          {/* collo */}
          <mesh position={[0, 1.46, 0]} material={m.skin}>
            <cylinderGeometry args={[0.058, 0.064, 0.12, 20]} />
          </mesh>

          {/* --- testa --- */}
          <group ref={head} position={[0, 1.49, 0]}>
            <group position={[0, 0.15, 0]} scale={1.22}>
              <mesh scale={[0.95, 1.08, 1]} material={m.face}>
                <sphereGeometry args={[0.17, 40, 28]} />
              </mesh>
              {/* orecchie */}
              {([-1, 1] as const).map((s) => (
                <mesh key={s} position={[s * 0.158, -0.005, -0.005]} scale={[0.45, 1, 0.75]} material={m.skin}>
                  <sphereGeometry args={[0.04, 14, 10]} />
                </mesh>
              ))}
              {/* naso */}
              <mesh position={[0, -0.02, 0.168]} scale={[0.8, 1, 0.9]} material={m.skin}>
                <sphereGeometry args={[0.028, 16, 12]} />
              </mesh>
              {/* capelli ricci */}
              <mesh geometry={g.hairCap} material={m.hair} position={[0, 0.025, -0.012]} scale={[1, 1.08, 1]} />
              <instancedMesh ref={curlsMesh} args={[g.curl, m.hair, curls.length]} />
            </group>
          </group>
        </group>
      </group>
    </group>
  );
}
