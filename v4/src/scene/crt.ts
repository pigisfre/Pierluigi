// Materiale del tubo catodico: curvatura, scanline, maschera RGB, disturbo al cambio canale,
// accensione e spegnimento (il quadro si schiaccia in una riga e poi in un punto).
import * as THREE from 'three';

const vert = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const frag = /* glsl */ `
uniform sampler2D uTex;
uniform float uTime;
uniform float uPower;
uniform float uStatic;
uniform float uBright;
uniform float uLines;
varying vec2 vUv;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

void main() {
  vec2 cc = vUv - 0.5;
  float d = dot(cc, cc);
  vec2 uv = 0.5 + cc * (1.0 + 0.10 * d);

  float p = uPower;
  float sy = clamp((p - 0.45) / 0.55, 0.006, 1.0);
  float sx = clamp(p / 0.45, 0.004, 1.0);
  vec2 q = (uv - 0.5) / vec2(sx, sy) + 0.5;

  // rollio verticale durante il cambio canale
  q.y = fract(q.y + uStatic * uStatic * 0.35 * sin(uTime * 7.0));
  float tear = uStatic * 0.03 * sin(q.y * 80.0 + uTime * 50.0);
  q.x += tear;

  vec3 col = vec3(0.0);
  float inside = step(0.0, q.x) * step(q.x, 1.0) * step(0.0, uv.y) * step(uv.y, 1.0) * step(0.0, uv.x) * step(uv.x, 1.0);
  if (inside > 0.5) {
    float ca = 0.0012 + uStatic * 0.008;
    col.r = texture2D(uTex, q + vec2(ca, 0.0)).r;
    col.g = texture2D(uTex, q).g;
    col.b = texture2D(uTex, q - vec2(ca, 0.0)).b;
    // scanline e maschera a triadi
    float sl = 0.72 + 0.28 * sin(q.y * uLines * 6.28318);
    float tri = mod(floor(q.x * 960.0), 3.0);
    vec3 mask = tri < 1.0 ? vec3(1.08, 0.94, 0.94) : tri < 2.0 ? vec3(0.94, 1.08, 0.94) : vec3(0.94, 0.94, 1.08);
    col *= sl * mask;
    // fosfori: un po' di bagliore anche sul nero
    col += vec3(0.005, 0.004, 0.003);
    float n = hash(floor(q * vec2(320.0, 240.0)) + floor(uTime * 30.0));
    col = mix(col, vec3(n * 0.9), uStatic * 0.85);
    // la riga luminosa dell'accensione/spegnimento
    col = mix(col, vec3(1.4), (1.0 - sy) * 0.85);
  }
  float vig = smoothstep(0.62, 0.30, length(cc * vec2(1.0, 1.12)));
  col *= mix(0.55, 1.0, vig);
  col *= (0.975 + 0.025 * sin(uTime * 110.0)) * uBright;
  // vetro spento: un velo grigio-blu
  col += vec3(0.004, 0.0035, 0.003);
  gl_FragColor = vec4(col, 1.0);
}`;

export function makeCrt(tex: THREE.Texture, bright = 1.35) {
  return new THREE.ShaderMaterial({
    vertexShader: vert,
    fragmentShader: frag,
    uniforms: {
      uTex: { value: tex },
      uTime: { value: 0 },
      uPower: { value: 0 },
      uStatic: { value: 0 },
      uBright: { value: bright },
      uLines: { value: 240 },
    },
    toneMapped: false,
  });
}
