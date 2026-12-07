import * as THREE from 'three';

// Schermate del laptop, disegnate su canvas. Contenuti illustrativi e generici:
// nessun cliente, nessun numero/risultato.

export type ScreenKind = 'boot' | 'kiosk' | 'enterprise' | 'stack';
export const SCREEN_ORDER: ScreenKind[] = ['boot', 'kiosk', 'enterprise', 'stack'];

const W = 1024;
const H = 640;
const C = {
  bg: '#0f1217',
  panel: '#171b23',
  card: '#1d222c',
  line: '#2a303d',
  text: '#eef0f4',
  mute: '#8a93a6',
  accent: '#ff6b2c',
  accentSoft: 'rgba(255,107,44,0.16)',
  ok: '#3ddc97',
  blue: '#7aa2ff',
  green: '#9fe0a5',
};
const SANS = (weight: number, size: number) => `${weight} ${size}px Archivo, "Helvetica Neue", Arial, sans-serif`;
const MONO = (size: number) => `${size}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;

type Ctx = CanvasRenderingContext2D;

function box(ctx: Ctx, x: number, y: number, w: number, h: number, r: number, fill?: string, stroke?: string) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function text(ctx: Ctx, s: string, x: number, y: number, font: string, color: string, align: CanvasTextAlign = 'left') {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}

function dot(ctx: Ctx, x: number, y: number, r: number, color: string) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

function chrome(ctx: Ctx, title: string) {
  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = C.panel;
  ctx.fillRect(0, 0, W, 44);
  dot(ctx, 24, 22, 7, '#ff5f57');
  dot(ctx, 46, 22, 7, '#febc2e');
  dot(ctx, 68, 22, 7, '#28c840');
  text(ctx, title, W / 2, 29, SANS(500, 17), C.mute, 'center');
}

function setStretch(ctx: Ctx, v: 'expanded' | 'normal') {
  const c = ctx as Ctx & { fontStretch?: string; letterSpacing?: string };
  if ('fontStretch' in c) c.fontStretch = v;
}

function drawBoot(ctx: Ctx) {
  const g = ctx.createRadialGradient(W / 2, H / 2, 20, W / 2, H / 2, 520);
  g.addColorStop(0, '#2a1a14');
  g.addColorStop(1, '#0b0d11');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  setStretch(ctx, 'expanded');
  text(ctx, 'PS', W / 2, H / 2 + 50, SANS(800, 190), C.accent, 'center');
  setStretch(ctx, 'normal');
  text(ctx, 'FULL STACK DEVELOPER', W / 2, H / 2 + 112, SANS(600, 22), C.mute, 'center');
  box(ctx, W / 2 - 140, H / 2 + 150, 280, 8, 4, C.line);
  box(ctx, W / 2 - 140, H / 2 + 150, 170, 8, 4, C.accent);
}

function qr(ctx: Ctx, x: number, y: number, size: number) {
  const n = 25;
  const cell = size / n;
  let seed = 7;
  const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  box(ctx, x - 14, y - 14, size + 28, size + 28, 14, '#f4f1ea');
  ctx.fillStyle = '#111';
  for (let r = 0; r < n; r++)
    for (let c = 0; c < n; c++) {
      const finder = (r < 7 && c < 7) || (r < 7 && c >= n - 7) || (r >= n - 7 && c < 7);
      if (!finder && rnd() > 0.52) ctx.fillRect(x + c * cell, y + r * cell, cell + 0.5, cell + 0.5);
    }
  const finder = (fx: number, fy: number) => {
    ctx.fillStyle = '#111';
    ctx.fillRect(fx, fy, cell * 7, cell * 7);
    ctx.fillStyle = '#f4f1ea';
    ctx.fillRect(fx + cell, fy + cell, cell * 5, cell * 5);
    ctx.fillStyle = '#111';
    ctx.fillRect(fx + cell * 2, fy + cell * 2, cell * 3, cell * 3);
  };
  finder(x, y);
  finder(x + (n - 7) * cell, y);
  finder(x, y + (n - 7) * cell);
}

function drawKiosk(ctx: Ctx) {
  chrome(ctx, 'Kiosk · dashboard di gestione');
  // sidebar
  ctx.fillStyle = C.panel;
  ctx.fillRect(0, 44, 200, H - 44);
  const items = ['Panoramica', 'Totem', 'Accessi', 'Pesa', 'Impostazioni'];
  items.forEach((it, i) => {
    const y = 96 + i * 52;
    if (i === 0) {
      box(ctx, 12, y - 28, 176, 42, 10, C.accentSoft);
      ctx.fillStyle = C.accent;
      ctx.fillRect(12, y - 28, 4, 42);
    }
    text(ctx, it, 34, y, SANS(i === 0 ? 600 : 500, 19), i === 0 ? C.text : C.mute);
  });
  text(ctx, 'Panoramica', 228, 98, SANS(700, 30), C.text);
  // stati
  const cards: [string, string, string][] = [
    ['Totem ingresso', 'Online', C.ok],
    ['Pesa', 'Pronta', C.ok],
    ['Sbarra', 'In attesa', C.accent],
  ];
  cards.forEach(([t, s, col], i) => {
    const x = 228 + i * 262;
    box(ctx, x, 122, 246, 104, 16, C.card, C.line);
    text(ctx, t, x + 20, 160, SANS(500, 18), C.mute);
    dot(ctx, x + 28, 196, 7, col);
    text(ctx, s, x + 44, 203, SANS(700, 22), C.text);
  });
  // verifica QR
  box(ctx, 228, 246, 380, 370, 18, C.card, C.line);
  text(ctx, 'Verifica QR', 252, 286, SANS(700, 22), C.text);
  qr(ctx, 266, 318, 170);
  text(ctx, 'Codice letto', 474, 352, SANS(500, 17), C.mute);
  text(ctx, 'Verifica…', 474, 382, SANS(600, 19), C.text);
  box(ctx, 470, 418, 118, 38, 19, 'rgba(61,220,151,0.16)');
  text(ctx, '✓ Accesso', 529, 443, SANS(700, 17), C.ok, 'center');
  // accessi
  box(ctx, 626, 246, 374, 370, 18, C.card, C.line);
  text(ctx, 'Ultimi accessi', 650, 286, SANS(700, 22), C.text);
  const rows: [string, string, string][] = [
    ['Conferimento', 'Verificato', C.ok],
    ['Conferimento', 'In pesa', C.accent],
    ['Conferimento', 'Uscito', C.mute],
    ['Conferimento', 'Verificato', C.ok],
    ['Conferimento', 'Uscito', C.mute],
  ];
  rows.forEach(([t, s, col], i) => {
    const y = 330 + i * 56;
    box(ctx, 650, y - 22, 40, 32, 8, C.line);
    ctx.fillStyle = C.mute;
    ctx.fillRect(658, y - 12, 18, 10);
    ctx.fillRect(676, y - 8, 8, 6);
    text(ctx, t, 706, y, SANS(500, 18), C.text);
    box(ctx, 860, y - 20, 118, 30, 15, 'rgba(255,255,255,0.05)');
    dot(ctx, 878, y - 5, 5, col);
    text(ctx, s, 890, y + 1, SANS(600, 15), C.text);
  });
}

function drawEnterprise(ctx: Ctx) {
  chrome(ctx, 'Piattaforma enterprise · micro-frontend');
  const tiles = ['Shell', 'Modulo A', 'Modulo B', 'Modulo C'];
  tiles.forEach((t, i) => {
    const x = 24 + (i % 2) * 272;
    const y = 64 + Math.floor(i / 2) * 162;
    const hot = i === 2;
    box(ctx, x, y, 258, 148, 16, C.card, hot ? C.accent : C.line);
    text(ctx, t, x + 20, y + 38, SANS(700, 21), C.text);
    text(ctx, hot ? 'in sviluppo' : 'single-spa', x + 20, y + 64, SANS(500, 15), hot ? C.accent : C.mute);
    for (let k = 0; k < 3; k++) box(ctx, x + 20, y + 84 + k * 18, 200 - k * 50, 8, 4, C.line);
  });
  box(ctx, 580, 64, 420, 310, 16, C.card, C.line);
  text(ctx, 'Servizi', 604, 104, SANS(700, 21), C.text);
  ['api-gateway', 'service-a', 'service-b', 'auth', 'batch'].forEach((s, i) => {
    const y = 148 + i * 46;
    text(ctx, s, 604, y, MONO(18), C.text);
    box(ctx, 900, y - 20, 76, 28, 14, 'rgba(61,220,151,0.14)');
    dot(ctx, 917, y - 6, 5, C.ok);
    text(ctx, 'UP', 948, y, SANS(700, 14), C.ok, 'center');
  });
  // terminale
  box(ctx, 24, 392, 976, 228, 16, '#0a0c10', C.line);
  const lines: [string, string][] = [
    ['$ data-tool clean --env collaudo --dry-run', C.text],
    ['› ambiente: collaudo · modalità: anteprima', C.mute],
    ['✓ controlli di sicurezza superati', C.ok],
    ['✓ nessuna modifica applicata (dry-run)', C.ok],
    ['› log salvato · procedura reversibile', C.mute],
  ];
  lines.forEach(([l, col], i) => text(ctx, l, 48, 436 + i * 36, MONO(20), col));
  ctx.fillStyle = C.accent;
  ctx.fillRect(48, 600, 12, 4);
}

function drawStack(ctx: Ctx) {
  chrome(ctx, 'ProgettiController.java');
  ctx.fillStyle = C.panel;
  ctx.fillRect(0, 44, 230, H - 44 - 40);
  text(ctx, 'PROGETTO', 22, 82, SANS(700, 13), C.mute);
  const files = ['App.tsx', 'Dashboard.tsx', 'ProgettiController.java', 'ProgettiService.java', 'schema.sql'];
  files.forEach((f, i) => {
    const y = 118 + i * 40;
    if (i === 2) box(ctx, 10, y - 26, 210, 36, 8, C.accentSoft);
    text(ctx, f, 24, y, SANS(500, 16), i === 2 ? C.text : C.mute);
  });
  type Seg = [string, string];
  const K = C.blue;
  const A = C.accent;
  const Sg = C.green;
  const T = C.text;
  const code: Seg[][] = [
    [['@RestController', A]],
    [['@RequestMapping', A], ['(', T], ['"/api/progetti"', Sg], [')', T]],
    [['public class ', K], ['ProgettiController {', T]],
    [],
    [['  private final ', K], ['ProgettiService service;', T]],
    [],
    [['  @GetMapping', A]],
    [['  public ', K], ['List<Progetto> inEvidenza() {', T]],
    [['    return ', K], ['service.inEvidenza();', T]],
    [['  }', T]],
    [['}', T]],
  ];
  code.forEach((segs, i) => {
    const y = 96 + i * 40;
    text(ctx, String(i + 1), 276, y, MONO(18), '#4b5366', 'right');
    let x = 300;
    ctx.font = MONO(21);
    for (const [s, col] of segs) {
      text(ctx, s, x, y, MONO(21), col);
      x += ctx.measureText(s).width;
    }
  });
  ctx.fillStyle = C.accent;
  ctx.fillRect(0, H - 40, 8, 40);
  ctx.fillStyle = C.panel;
  ctx.fillRect(8, H - 40, W - 8, 40);
  text(ctx, 'Java · Spring Boot · React · Angular · TypeScript · PostgreSQL', 28, H - 14, SANS(500, 16), C.mute);
}

const DRAW: Record<ScreenKind, (ctx: Ctx) => void> = {
  boot: drawBoot,
  kiosk: drawKiosk,
  enterprise: drawEnterprise,
  stack: drawStack,
};

export function makeScreens(): Record<ScreenKind, THREE.CanvasTexture> {
  const out = {} as Record<ScreenKind, THREE.CanvasTexture>;
  const canvases = {} as Record<ScreenKind, HTMLCanvasElement>;
  for (const k of SCREEN_ORDER) {
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    DRAW[k](c.getContext('2d')!);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    canvases[k] = c;
    out[k] = tex;
  }
  // ridisegna quando Archivo è caricato
  document.fonts?.ready.then(() => {
    for (const k of SCREEN_ORDER) {
      DRAW[k](canvases[k].getContext('2d')!);
      out[k].needsUpdate = true;
    }
  });
  return out;
}

/** monogramma sul retro del coperchio */
export function makeEmblem(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const draw = () => {
    const ctx = c.getContext('2d')!;
    ctx.clearRect(0, 0, 512, 512);
    ctx.beginPath();
    ctx.arc(256, 256, 220, 0, Math.PI * 2);
    ctx.strokeStyle = C.accent;
    ctx.lineWidth = 14;
    ctx.stroke();
    setStretch(ctx, 'expanded');
    text(ctx, 'PS', 256, 318, SANS(800, 170), C.accent, 'center');
    setStretch(ctx, 'normal');
  };
  draw();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  document.fonts?.ready.then(() => {
    draw();
    tex.needsUpdate = true;
  });
  return tex;
}
