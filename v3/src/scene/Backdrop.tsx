import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { CHAPTERS } from '../content';
import { chapter, S } from '../scroll';
import { isMobile } from './poses';

// Sfondo dentro la scena 3D (così luci, bloom e grana lo trattano come il resto):
// studio freddo ↔ tramonto in base allo scroll, con fumo procedurale nel momento manifesto.

const vert = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.9999, 1.0);
}`;

const frag = /* glsl */ `
varying vec2 vUv;
uniform float uTime, uHeat, uMani, uAspect;

vec3 lin(vec3 c) { return pow(c, vec3(2.2)); }

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.03 + 17.0; a *= 0.5; }
  return v;
}

void main() {
  vec2 uv = vUv;
  vec2 q = vec2((uv.x - 0.5) * uAspect, uv.y);

  // studio freddo: luce dall'alto, orizzonte morbido, fondo scuro
  vec3 cool = mix(lin(vec3(0.055, 0.063, 0.08)), lin(vec3(0.17, 0.19, 0.23)), smoothstep(0.0, 0.9, uv.y));
  float top = exp(-pow(length((q - vec2(0.0, 0.95)) * vec2(0.9, 1.6)), 2.0) * 2.2);
  cool += lin(vec3(0.62, 0.7, 0.86)) * top * 0.35;
  float horizon = exp(-pow((uv.y - 0.3) * 7.0, 2.0));
  cool += lin(vec3(0.32, 0.36, 0.44)) * horizon * 0.25;

  // tramonto
  float y = 1.0 - uv.y;
  vec3 warm = lin(vec3(0.07, 0.047, 0.043));
  warm = mix(warm, lin(vec3(0.17, 0.075, 0.047)), smoothstep(0.0, 0.28, y));
  warm = mix(warm, lin(vec3(0.48, 0.18, 0.07)), smoothstep(0.28, 0.58, y));
  warm = mix(warm, lin(vec3(0.85, 0.34, 0.12)), smoothstep(0.58, 0.82, y));
  warm = mix(warm, lin(vec3(0.94, 0.54, 0.24)), smoothstep(0.82, 1.0, y));
  float sun = exp(-pow(length((q - vec2(0.18 * uAspect, -0.05)) * vec2(0.8, 1.3)), 2.0) * 2.5);
  warm += lin(vec3(1.0, 0.78, 0.5)) * sun * 0.6;

  vec3 col = mix(cool, warm, uHeat);

  // fumo: due strati che scorrono in direzioni diverse
  vec2 p = q * 2.2;
  float t = uTime * 0.035;
  float s1 = fbm(p + vec2(t, -t * 0.6) + fbm(p * 0.7 - t) * 1.6);
  float s2 = fbm(p * 1.7 - vec2(t * 1.3, t * 0.4) + 5.0);
  float smoke = smoothstep(0.42, 0.9, s1) * 0.8 + smoothstep(0.5, 0.95, s2) * 0.5;
  smoke *= smoothstep(0.0, 0.35, uv.y) * smoothstep(1.05, 0.45, uv.y);
  vec3 smokeCol = mix(lin(vec3(0.7, 0.74, 0.82)), lin(vec3(1.0, 0.8, 0.62)), uHeat);
  col += smokeCol * smoke * (0.05 + uHeat * 0.07 + uMani * 0.5);
  // sotto, il fumo scuro dà profondità
  col *= 1.0 - smoothstep(0.55, 0.95, s2) * uMani * 0.35 * smoothstep(0.5, 0.0, uv.y);

  gl_FragColor = vec4(col, 1.0);
}`;

export function Backdrop() {
  const size = useThree((s) => s.size);
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: vert,
        fragmentShader: frag,
        uniforms: { uTime: { value: 0 }, uHeat: { value: 0 }, uMani: { value: 0 }, uAspect: { value: 1 } },
        depthTest: false,
        depthWrite: false,
      }),
    [],
  );
  const st = useRef({ heat: 0, mani: 0 });
  useFrame((state, dt) => {
    const k = 1 - Math.exp(-dt * 6);
    st.current.heat += (S.heat - st.current.heat) * k;
    st.current.mani += (S.mani - st.current.mani) * k;
    mat.uniforms.uTime.value = state.clock.elapsedTime;
    mat.uniforms.uHeat.value = st.current.heat;
    mat.uniforms.uMani.value = st.current.mani;
    mat.uniforms.uAspect.value = size.width / size.height;
  });
  return (
    <mesh frustumCulled={false} renderOrder={-1000} material={mat}>
      <planeGeometry args={[2, 2]} />
    </mesh>
  );
}

/* ---------------- scritta gigante del manifesto ---------------- */

const DEPTH = -3.2; // dietro agli oggetti

function drawText(text: string, mobile: boolean) {
  const c = document.createElement('canvas');
  c.width = 2048;
  c.height = mobile ? 1400 : 560;
  const g = c.getContext('2d')!;
  const lines = mobile ? splitTwo(text) : [text];
  let px = mobile ? 420 : 430;
  const setFont = () => {
    g.font = `800 ${px}px Archivo, 'Helvetica Neue', Arial, sans-serif`;
    (g as unknown as { fontStretch: string }).fontStretch = 'expanded';
    (g as unknown as { letterSpacing: string }).letterSpacing = `${-0.02 * px}px`;
  };
  setFont();
  const widest = () => Math.max(...lines.map((l) => g.measureText(l).width));
  while (widest() > c.width * 0.96 && px > 60) {
    px -= 10;
    setFont();
  }
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#fff1e2';
  g.shadowColor = 'rgba(255,140,70,0.55)';
  g.shadowBlur = 60;
  const lh = px * 0.9;
  const y0 = c.height / 2 - ((lines.length - 1) * lh) / 2;
  lines.forEach((l, i) => g.fillText(l, c.width / 2, y0 + i * lh));
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return { tex, aspect: c.width / c.height };
}

function splitTwo(text: string) {
  const w = text.split(' ');
  if (w.length < 2) return [text];
  let best = 1;
  let diff = Infinity;
  for (let i = 1; i < w.length; i++) {
    const d = Math.abs(w.slice(0, i).join(' ').length - w.slice(i).join(' ').length);
    if (d < diff) {
      diff = d;
      best = i;
    }
  }
  return [w.slice(0, best).join(' '), w.slice(best).join(' ')];
}

export function Manifesto() {
  const size = useThree((s) => s.size);
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const mobile = isMobile(size.width, size.height);
  const [fontsReady, setFontsReady] = useState(false);
  useEffect(() => {
    // ridisegna le scritte quando il font Archivo è caricato
    document.fonts?.load('800 100px Archivo').then(() => setFontsReady(true));
  }, []);
  const items = useMemo(
    () =>
      CHAPTERS.map((c) => {
        const { tex, aspect } = drawText(c.manifesto, mobile);
        const mat = new THREE.MeshBasicMaterial({
          map: tex,
          transparent: true,
          opacity: 0,
          depthWrite: false,
          toneMapped: false,
        });
        return { id: c.id, mat, aspect };
      }),
    [mobile, fontsReady],
  );
  useEffect(() => () => items.forEach((i) => (i.mat.map?.dispose(), i.mat.dispose())), [items]);
  const refs = useRef<(THREE.Mesh | null)[]>([]);

  useFrame(() => {
    const dist = camera.position.z - DEPTH;
    const h = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * dist;
    const w = h * camera.aspect;
    items.forEach((it, i) => {
      const mesh = refs.current[i];
      if (!mesh) return;
      const c = chapter(it.id);
      const t = Math.min(1, Math.max(0, (c.p * c.n - (c.n - 1)) / 0.6));
      const m = t * t * (3 - 2 * t) * (1 - c.leave);
      it.mat.opacity = m;
      mesh.visible = m > 0.002;
      if (!mesh.visible) return;
      const width = w * (mobile ? 0.94 : 0.96) * (0.92 + 0.08 * m + 0.05 * c.leave);
      mesh.scale.set(width, width / it.aspect, 1);
      mesh.position.set(0, mobile ? h * 0.22 : -0.05 * h, DEPTH);
    });
  });

  return (
    <>
      {items.map((it, i) => (
        <mesh key={it.id + mobile} ref={(m) => void (refs.current[i] = m)} material={it.mat} renderOrder={-500}>
          <planeGeometry args={[1, 1]} />
        </mesh>
      ))}
    </>
  );
}
