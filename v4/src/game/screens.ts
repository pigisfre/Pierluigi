// Le schermate di gioco, disegnate in pixel su un canvas 2D (320×240 logici).
// Lo stesso canvas diventa la texture dello schermo CRT nel 3D, o lo schermo 2D in modalità rapida.
import { SECTIONS, EMAIL } from '../content';
import { G } from './state';
import { drawSprite, CARD_COLORS, CARD_NAMES } from './sprites';

export const W = 320;
export const H = 240;
export const SCALE = 2;
const FONT = '"Press Start 2P", ui-monospace, monospace';

type C = CanvasRenderingContext2D;

function text(c: C, s: string, x: number, y: number, size = 8, color = '#f4f1ff', align: CanvasTextAlign = 'left') {
  c.font = `${size}px ${FONT}`;
  c.textAlign = align;
  c.textBaseline = 'top';
  c.fillStyle = color;
  c.fillText(s, Math.round(x), Math.round(y));
}

function glowText(c: C, s: string, x: number, y: number, size: number, color: string, align: CanvasTextAlign = 'center') {
  c.save();
  c.shadowColor = color;
  c.shadowBlur = 6;
  text(c, s, x, y, size, color, align);
  c.restore();
  text(c, s, x, y, size, '#ffffff', align);
}

const blink = (t: number, hz = 1.6) => Math.floor(t * hz * 2) % 2 === 0;

function frame(c: C, accent: string, title: string, t: number) {
  c.fillStyle = accent;
  c.fillRect(0, 0, W, 18);
  text(c, title, 8, 5, 8, '#07060d');
  text(c, blink(t, 0.8) ? '1P' : '  ', W - 8, 5, 8, '#07060d', 'right');
  // puntini delle pagine
  const s = SECTIONS[G.section];
  const n = s.pages.length;
  if (n > 1)
    for (let i = 0; i < n; i++) {
      c.fillStyle = i === G.page ? accent : '#3a3458';
      c.fillRect(W / 2 - n * 6 + i * 12 + 2, H - 9, 8, 4);
    }
}

function stars(c: C, t: number, dense = 60) {
  for (let i = 0; i < dense; i++) {
    const x = (i * 97.13 + t * (6 + (i % 3) * 5)) % W;
    const y = (i * 53.71) % (H * 0.55);
    c.fillStyle = i % 7 === 0 ? '#ffffff' : '#6b62a3';
    c.fillRect(Math.floor(x), Math.floor(y), 1, 1);
  }
}

function synthGrid(c: C, t: number, horizon: number, color: string) {
  // sole a righe
  const g = c.createLinearGradient(0, horizon - 70, 0, horizon);
  g.addColorStop(0, '#ffc247');
  g.addColorStop(1, '#ff3fa4');
  c.fillStyle = g;
  c.beginPath();
  c.arc(W / 2, horizon, 58, Math.PI, 0);
  c.fill();
  c.fillStyle = '#07060d';
  for (let i = 0; i < 6; i++) c.fillRect(W / 2 - 60, horizon - 6 - i * 9, 120, 1 + i * 0.6);
  // pavimento a griglia in prospettiva
  c.fillStyle = '#0d0820';
  c.fillRect(0, horizon, W, H - horizon);
  c.strokeStyle = color;
  c.lineWidth = 1;
  c.beginPath();
  for (let i = -12; i <= 12; i++) {
    c.moveTo(W / 2 + i * 6, horizon);
    c.lineTo(W / 2 + i * 60, H);
  }
  const ph = (t * 0.6) % 1;
  for (let k = 0; k < 9; k++) {
    const z = (k + ph) / 9;
    const y = horizon + Math.pow(z, 2.2) * (H - horizon);
    c.moveTo(0, Math.round(y) + 0.5);
    c.lineTo(W, Math.round(y) + 0.5);
  }
  c.stroke();
}

function chip(c: C, s: string, x: number, y: number, color: string) {
  const w = s.length * 8 + 8;
  c.strokeStyle = color;
  c.strokeRect(x + 0.5, y + 0.5, w, 13);
  text(c, s, x + 5, y + 3, 8, color);
  return w + 6;
}

function chips(c: C, tags: string[], x: number, y: number, maxX: number, color: string) {
  let cx = x;
  let cy = y;
  for (const tag of tags) {
    const s = tag.toUpperCase();
    const w = s.length * 8 + 14;
    if (cx + w > maxX) {
      cx = x;
      cy += 18;
    }
    cx += chip(c, s, cx, cy, color);
  }
}

// ——— schermate ———

function start(c: C, t: number) {
  stars(c, t);
  synthGrid(c, t, 150, '#ff3fa4');
  glowText(c, 'PIERLUIGI', W / 2, 46, 24, '#ff3fa4');
  glowText(c, 'SFREGOLA', W / 2, 78, 16, '#2de2ff');
  text(c, 'FULL STACK DEVELOPER', W / 2, 104, 8, '#ffc247', 'center');
  if (blink(t)) glowText(c, 'PRESS START', W / 2, 196, 8, '#ffffff');
  text(c, 'CREDIT 1', W - 8, H - 12, 8, '#a9a3c9', 'right');
  text(c, '1P', 8, H - 12, 8, '#a9a3c9');
}

const STAGES = ['CAPGEMINI', 'DELOITTE', '???'];

function profilo(c: C, t: number, accent: string) {
  frame(c, accent, 'PLAYER SELECT', t);
  const p = G.page;
  // tessera del giocatore
  c.strokeStyle = accent;
  c.strokeRect(12.5, 30.5, W - 25, 128);
  if (p === 0) {
    drawSprite(c, 4, 26, 52, 5, accent);
    const rows: [string, string][] = [
      ['NOME', 'PIERLUIGI S.'],
      ['CLASSE', 'FULL STACK'],
      ['BASE', 'MODUGNO (BA)'],
      ['ARMI', 'JAVA / REACT'],
      ['SPECIALE', 'FRONT+BACK'],
    ];
    rows.forEach(([k, v], i) => {
      text(c, k, 104, 44 + i * 21, 8, '#a9a3c9');
      text(c, v, 104, 54 + i * 21, 8, '#f4f1ff');
    });
  } else {
    text(c, p === 1 ? 'STAGE ATTUALE' : 'STAGE PRECEDENTE', 24, 42, 8, '#a9a3c9');
    glowText(c, p === 1 ? 'DELOITTE' : 'CAPGEMINI', 24, 58, 16, accent, 'left');
    if (p === 2) text(c, 'ENGINEERING', 24, 78, 8, accent);
    const lines = p === 1
      ? ['MICROSERVIZI ENTERPRISE', 'JAVA + SPRING BOOT', 'REACT + ANGULAR', 'DISPOSITIVI, SERVIZI, DATI']
      : ['FRONTEND AUTOMOTIVE', 'E INDUSTRIALE', 'DATA VIZ + PRESTAZIONI', 'TEAM AGILE INTERNAZIONALI'];
    lines.forEach((l, i) => text(c, '> ' + l, 24, 96 + i * 14, 8, '#f4f1ff'));
  }
  // mappa del percorso
  const y = 190;
  const xs = [52, 160, 268];
  c.fillStyle = '#3a3458';
  c.fillRect(xs[0], y + 3, xs[2] - xs[0], 2);
  const here = p === 2 ? 0 : 1;
  STAGES.forEach((s, i) => {
    const on = i === here;
    c.fillStyle = on ? accent : i < 2 ? '#f4f1ff' : '#3a3458';
    c.fillRect(xs[i] - 4, y, 9, 9);
    text(c, s, xs[i], y + 14, 8, on ? accent : i < 2 ? '#a9a3c9' : '#3a3458', 'center');
    if (on && blink(t, 1.2)) text(c, 'P1', xs[i], y - 14, 8, '#ffffff', 'center');
  });
}

const LEVELS = ['KIOSK', 'ENTERPRISE', 'STACK'];

function levelIcon(c: C, i: number, x: number, y: number, color: string) {
  c.fillStyle = color;
  if (i === 0) {
    // totem
    c.fillRect(x + 12, y, 16, 24);
    c.fillStyle = '#07060d';
    c.fillRect(x + 14, y + 2, 12, 12);
    c.fillStyle = color;
    c.fillRect(x + 18, y + 24, 4, 6);
    c.fillRect(x + 10, y + 30, 20, 3);
  } else if (i === 1) {
    // nodi a microservizi
    const pts = [[6, 6], [32, 4], [20, 18], [4, 28], [34, 28]];
    c.strokeStyle = color;
    c.beginPath();
    for (const [a, b] of [[0, 2], [1, 2], [2, 3], [2, 4], [0, 1]]) {
      c.moveTo(x + pts[a][0] + 2, y + pts[a][1] + 2);
      c.lineTo(x + pts[b][0] + 2, y + pts[b][1] + 2);
    }
    c.stroke();
    for (const [px, py] of pts) c.fillRect(x + px, y + py, 5, 5);
  } else {
    // pila di livelli
    for (let k = 0; k < 4; k++) c.fillRect(x + 4 + k * 2, y + 26 - k * 8, 32 - k * 4, 5);
  }
}

function progetti(c: C, t: number, accent: string) {
  frame(c, accent, 'LEVEL SELECT', t);
  const p = G.page;
  LEVELS.forEach((name, i) => {
    const x = 14 + i * 100;
    const sel = p === i + 1;
    c.strokeStyle = sel ? accent : '#3a3458';
    c.lineWidth = sel ? 2 : 1;
    c.strokeRect(x + 0.5, 28.5, 92, 66);
    c.lineWidth = 1;
    levelIcon(c, i, x + 26, 36, sel ? accent : '#6b62a3');
    text(c, name, x + 46, 80, 8, sel ? '#ffffff' : '#a9a3c9', 'center');
    if (sel && blink(t, 2)) text(c, '>', x - 2, 56, 8, accent);
  });
  if (p === 0) {
    if (blink(t)) glowText(c, 'SCEGLI UN LIVELLO', W / 2, 128, 8, accent);
    text(c, 'SCORRI O MUOVI IL JOYSTICK', W / 2, 152, 8, '#a9a3c9', 'center');
    return;
  }
  const s = SECTIONS[2].pages[p];
  const subtitle = ['DAL TOUCH ALLA GESTIONE', 'MICROSERVIZI E MICRO-FE', 'L’INVENTARIO'][p - 1].replace('’', "'");
  text(c, 'LIVELLO ' + p, 14, 106, 8, '#a9a3c9');
  glowText(c, subtitle, 14, 120, 8, accent, 'left');
  text(c, 'POWER-UP', 14, 140, 8, '#a9a3c9');
  chips(c, (s.tags ?? []).slice(0, p === 3 ? 10 : 4), 14, 154, W - 10, '#f4f1ff');
}

function curriculum(c: C, t: number, accent: string) {
  frame(c, accent, 'SAVE FILE', t);
  drawSprite(c, 5, 22, 40, 5, accent);
  text(c, 'SLOT A', 104, 40, 8, '#a9a3c9');
  text(c, 'PIERLUIGI S.', 104, 54, 8, '#ffffff');
  text(c, 'FULL STACK DEVELOPER', 104, 68, 8, accent);
  const rows = ['ESPERIENZE', 'PROGETTI', 'COMPETENZE', 'FORMAZIONE'];
  rows.forEach((r, i) => {
    const y = 116 + i * 16;
    text(c, r, 24, y, 8, '#f4f1ff');
    for (let d = 0; d < 14; d++) c.fillRect(120 + d * 8, y + 6, 2, 2);
    const ok = (t * 2) % 6 > i * 0.4;
    text(c, ok ? 'OK' : '..', W - 24, y, 8, ok ? '#3ddc97' : '#6b62a3', 'right');
  });
  if (blink(t)) glowText(c, 'PREMI A: APRI IL CV', W / 2, 196, 8, accent);
}

export const GRID = { cols: 4, x: 22, y: 34, w: 64, h: 76, gx: 6, gy: 8 };

export function cardAt(lx: number, ly: number): number {
  const { cols, x, y, w, h, gx, gy } = GRID;
  const cx = Math.floor((lx - x) / (w + gx));
  const cy = Math.floor((ly - y) / (h + gy));
  if (cx < 0 || cx >= cols || cy < 0 || cy > 1) return -1;
  if ((lx - x) % (w + gx) > w || (ly - y) % (h + gy) > h) return -1;
  return cy * cols + cx;
}

function bonus(c: C, t: number, accent: string) {
  frame(c, accent, 'BONUS STAGE', t);
  const { cols, x, y, w, h, gx, gy } = GRID;
  G.memory.cards.forEach((card, i) => {
    const cx = x + (i % cols) * (w + gx);
    const cy = y + Math.floor(i / cols) * (h + gy);
    const sel = G.cursor === i;
    if (card.open || card.done) {
      c.fillStyle = '#120f22';
      c.fillRect(cx, cy, w, h);
      c.strokeStyle = card.done ? CARD_COLORS[card.kind] : '#f4f1ff';
      c.strokeRect(cx + 0.5, cy + 0.5, w - 1, h - 1);
      drawSprite(c, card.kind, cx + 14, cy + 12, 3, CARD_COLORS[card.kind]);
      text(c, CARD_NAMES[card.kind], cx + w / 2, cy + 56, 8, card.done ? CARD_COLORS[card.kind] : '#f4f1ff', 'center');
    } else {
      c.fillStyle = '#2a1f5c';
      c.fillRect(cx, cy, w, h);
      c.fillStyle = '#3b2d7a';
      for (let k = 0; k < 6; k++) c.fillRect(cx + 4, cy + 6 + k * 12, w - 8, 4);
      text(c, '?', cx + w / 2, cy + h / 2 - 4, 8, '#ffffff', 'center');
    }
    if (sel) {
      c.strokeStyle = blink(t, 2) ? '#ffffff' : accent;
      c.lineWidth = 2;
      c.strokeRect(cx - 2, cy - 2, w + 4, h + 4);
      c.lineWidth = 1;
    }
  });
  if (G.memory.won) {
    c.fillStyle = 'rgba(7,6,13,.86)';
    c.fillRect(0, 84, W, 64);
    glowText(c, 'BONUS COMPLETATO!', W / 2, 100, 8, accent);
    text(c, 'PREMI A PER RIGIOCARE', W / 2, 124, 8, '#f4f1ff', 'center');
  } else text(c, 'TROVA LE COPPIE', W / 2, 212, 8, '#a9a3c9', 'center');
}

function contatti(c: C, t: number, accent: string) {
  stars(c, t, 40);
  glowText(c, 'CONTINUE?', W / 2, 30, 16, accent);
  const n = 9 - (Math.floor(t) % 10);
  glowText(c, String(n), W / 2, 58, 24, '#ffffff');
  drawSprite(c, 6, W / 2 - 18, 96, 3, '#ff3fa4');
  text(c, 'EMAIL', 28, 142, 8, '#a9a3c9');
  text(c, EMAIL.toUpperCase(), 28, 156, 8, '#ffffff');
  text(c, 'GITHUB', 28, 176, 8, '#a9a3c9');
  text(c, 'GITHUB.COM/PIGISFRE', 28, 190, 8, '#ffffff');
  if (blink(t)) glowText(c, 'PREMI A: SCRIVIMI', W / 2, 218, 8, accent);
}

const DRAW = { start, profilo, progetti, curriculum, bonus, contatti };

export function drawScreen(c: C, t: number) {
  c.setTransform(SCALE, 0, 0, SCALE, 0, 0);
  c.imageSmoothingEnabled = false;
  c.fillStyle = '#05040b';
  c.fillRect(0, 0, W, H);
  const s = SECTIONS[G.section];
  DRAW[s.id](c, t, s.accent);
}
