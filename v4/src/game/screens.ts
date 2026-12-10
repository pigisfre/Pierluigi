// Le schermate del gioco "Full Stack", disegnate in pixel su un canvas 2D (320×240 logici).
// Lo stesso canvas diventa la texture dello schermo CRT nel 3D, o lo schermo 2D in modalità rapida.
import { SECTIONS, EMAIL } from '../content';
import { G } from './state';
import { drawSprite, CARD_COLORS, CARD_NAMES } from './sprites';

export const W = 320;
export const H = 240;
export const SCALE = 2;
/** Silkscreen è disegnato su una griglia di 8px: lo usiamo solo a 8, 16, 24 o 32px, sempre nitido */
export const PIXEL_FONT = 'Silkscreen, ui-monospace, monospace';
const snap = (size: number) => (size < 14 ? 8 : size < 20 ? 16 : size < 28 ? 24 : 32);
const font = (size: number, weight: number) => `${weight >= 600 || size >= 14 ? 700 : 400} ${snap(size)}px ${PIXEL_FONT}`;

const INK = '#f4f1ff';
const MUTED = '#b9b3d9';
const DIM = '#3a3458';
const BG = '#05040b';

type C = CanvasRenderingContext2D;

function text(c: C, s: string, x: number, y: number, size = 10, color = INK, align: CanvasTextAlign = 'left', weight = 500) {
  c.font = font(size, weight);
  c.textAlign = align;
  c.textBaseline = 'top';
  c.fillStyle = color;
  c.fillText(s, Math.round(x), Math.round(y));
}

function width(c: C, s: string, size = 10, weight = 500) {
  c.font = font(size, weight);
  return c.measureText(s).width;
}

function glowText(c: C, s: string, x: number, y: number, size: number, color: string, align: CanvasTextAlign = 'center') {
  c.save();
  c.shadowColor = color;
  c.shadowBlur = 8;
  text(c, s, x, y, size, color, align, 700);
  c.restore();
  text(c, s, x, y, size, color, align, 700);
}

/** testo su una fascia scura, sempre leggibile sopra la grafica */
function plate(c: C, s: string, x: number, y: number, size: number, color: string) {
  const w = width(c, s, size, 700) + 14;
  c.fillStyle = 'rgba(5,4,11,.88)';
  c.fillRect(Math.round(x - w / 2), y - 4, Math.round(w), size + 8);
  text(c, s, x, y, size, color, 'center', 700);
}

function wrap(c: C, s: string, max: number, size = 10): string[] {
  const out: string[] = [];
  let line = '';
  for (const w of s.split(' ')) {
    const tryLine = line ? line + ' ' + w : w;
    if (width(c, tryLine, size) > max && line) {
      out.push(line);
      line = w;
    } else line = tryLine;
  }
  if (line) out.push(line);
  return out;
}

const blink = (t: number, hz = 1.6) => Math.floor(t * hz * 2) % 2 === 0;

function frame(c: C, accent: string, t: number) {
  const s = SECTIONS[G.section];
  c.fillStyle = accent;
  c.fillRect(0, 0, W, 18);
  text(c, s.game.toUpperCase(), 8, 4, 10, BG, 'left', 700);
  if (blink(t, 0.8)) text(c, 'G1', W - 8, 4, 10, BG, 'right', 700);
  const n = s.pages.length;
  if (n > 1)
    for (let i = 0; i < n; i++) {
      c.fillStyle = i === G.page ? accent : DIM;
      c.fillRect(W / 2 - n * 7 + i * 14 + 2, H - 9, 10, 4);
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
  const g = c.createLinearGradient(0, horizon - 44, 0, horizon);
  g.addColorStop(0, '#ffc247');
  g.addColorStop(1, '#ff3fa4');
  c.fillStyle = g;
  c.beginPath();
  c.arc(W / 2, horizon, 42, Math.PI, 0);
  c.fill();
  c.fillStyle = BG;
  for (let i = 0; i < 5; i++) c.fillRect(W / 2 - 44, horizon - 5 - i * 8, 88, 1 + i * 0.6);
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
  for (let k = 0; k < 7; k++) {
    const z = (k + ph) / 7;
    const y = horizon + Math.pow(z, 2.2) * (H - horizon);
    c.moveTo(0, Math.round(y) + 0.5);
    c.lineTo(W, Math.round(y) + 0.5);
  }
  c.stroke();
}

function chips(c: C, tags: string[], x: number, y: number, maxX: number, color: string) {
  let cx = x;
  let cy = y;
  for (const tag of tags) {
    const s = tag.toUpperCase();
    const w = width(c, s, 9) + 10;
    if (cx + w > maxX) {
      cx = x;
      cy += 17;
    }
    c.strokeStyle = color;
    c.strokeRect(cx + 0.5, cy + 0.5, w, 13);
    text(c, s, cx + 5, cy + 2, 9, color);
    cx += w + 5;
  }
}

/** stemma con le iniziali, al posto di un personaggio */
function badge(c: C, x: number, y: number, size: number, accent: string) {
  c.fillStyle = '#120f22';
  c.fillRect(x, y, size, size);
  c.strokeStyle = accent;
  c.lineWidth = 2;
  c.strokeRect(x + 1, y + 1, size - 2, size - 2);
  c.lineWidth = 1;
  glowText(c, 'PS', x + size / 2, y + size / 2 - 10, 20, accent);
}

// ——— schermate ———

function start(c: C, t: number) {
  stars(c, t);
  synthGrid(c, t, 182, '#ff3fa4');
  glowText(c, 'FULL STACK', W / 2, 62, 32, '#ff3fa4');
  glowText(c, 'GAME', W / 2, 104, 16, '#2de2ff');
}

const WORLDS = ['CAPGEMINI', 'DELOITTE', '???'];

function profilo(c: C, t: number, accent: string) {
  frame(c, accent, t);
  const p = G.page;
  c.strokeStyle = accent;
  c.strokeRect(12.5, 28.5, W - 25, 136);
  if (p === 0) {
    // finta creazione del personaggio: il cursore passa sulle voci e "sceglie" i valori
    badge(c, 26, 40, 64, accent);
    text(c, 'G1', 58, 112, 9, accent, 'center', 700);
    const rows: [string, string][] = [
      ['NOME', 'PIERLUIGI S.'],
      ['CLASSE', 'FULL STACK'],
      ['BASE', 'MODUGNO (BA)'],
      ['ARMI', 'JAVA · REACT · ANGULAR'],
      ['MOSSA SPECIALE', 'DAL FRONTEND AI DATI'],
    ];
    const step = Math.floor(t * 0.9) % (rows.length + 2);
    rows.forEach(([k, v], i) => {
      const y = 36 + i * 22;
      const sel = i === step;
      text(c, k, 108, y, 9, sel ? accent : MUTED, 'left', sel ? 700 : 400);
      if (i <= step || step > rows.length) {
        const shown = sel ? v.slice(0, Math.ceil(((t * 0.9) % 1) * v.length * 1.6)) : v;
        text(c, shown, 118, y + 10, 10, sel ? '#ffffff' : INK, 'left', 700);
      } else text(c, '- - -', 118, y + 10, 10, DIM, 'left', 700);
      if (sel) {
        c.fillStyle = accent;
        c.beginPath();
        c.moveTo(108, y + 11); c.lineTo(113, y + 14); c.lineTo(108, y + 17);
        c.fill();
      }
    });
    const ok = step >= rows.length;
    c.fillStyle = ok ? accent : 'transparent';
    c.strokeStyle = accent;
    c.fillRect(W / 2 - 46, 148, 92, 14);
    c.strokeRect(W / 2 - 45.5, 148.5, 91, 13);
    text(c, ok ? 'CONFERMATO' : 'CONFERMA', W / 2, 151, 9, ok ? BG : accent, 'center', 700);
  } else {
    text(c, p === 1 ? 'STORIA DEL GIOCATORE · OGGI' : 'STORIA DEL GIOCATORE · PRIMA', 24, 38, 9, MUTED);
    glowText(c, p === 1 ? 'DELOITTE' : 'CAPGEMINI', 24, 52, 24, accent, 'left');
    if (p === 2) text(c, 'ENGINEERING', 24, 80, 9, accent, 'left', 700);
    const top = p === 2 ? 98 : 88;
    const lines = p === 1
      ? ['MICROSERVIZI ENTERPRISE', 'JAVA + SPRING BOOT', 'REACT + ANGULAR', 'DISPOSITIVI, SERVIZI, DATI']
      : ['FRONTEND AUTOMOTIVE E INDUSTRIALE', 'VISUALIZZAZIONE DATI', 'PRESTAZIONI E TESTING', 'TEAM AGILE INTERNAZIONALI'];
    lines.forEach((l, i) => {
      c.fillStyle = accent;
      c.fillRect(24, top + 4 + i * 16, 4, 4);
      text(c, l, 34, top + i * 16, 10, INK);
    });
  }
  // la mappa dei mondi
  const y = 184;
  const xs = [52, 160, 268];
  c.fillStyle = DIM;
  c.fillRect(xs[0], y + 3, xs[2] - xs[0], 2);
  const here = p === 2 ? 0 : 1;
  WORLDS.forEach((s, i) => {
    const on = i === here;
    c.fillStyle = on ? accent : i < 2 ? INK : DIM;
    c.fillRect(xs[i] - 4, y, 9, 9);
    text(c, s, xs[i], y + 14, 9, on ? accent : i < 2 ? MUTED : '#6b62a3', 'center', on ? 700 : 500);
    if (on && blink(t, 1.2)) text(c, 'G1', xs[i], y - 14, 9, '#ffffff', 'center', 700);
  });
}

const MISSIONS = ['KIOSK', 'ENTERPRISE', 'STRUMENTI'];

function missionIcon(c: C, i: number, x: number, y: number, color: string) {
  c.fillStyle = color;
  if (i === 0) {
    c.fillRect(x + 12, y, 16, 24);
    c.fillStyle = BG;
    c.fillRect(x + 14, y + 2, 12, 12);
    c.fillStyle = color;
    c.fillRect(x + 18, y + 24, 4, 6);
    c.fillRect(x + 10, y + 30, 20, 3);
  } else if (i === 1) {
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
    // chiave inglese
    c.fillRect(x + 8, y + 22, 6, 6);
    for (let k = 0; k < 6; k++) c.fillRect(x + 12 + k * 3, y + 20 - k * 3, 5, 5);
    c.fillRect(x + 26, y + 2, 4, 10);
    c.fillRect(x + 34, y + 2, 4, 10);
    c.fillRect(x + 26, y + 10, 12, 4);
  }
}

function progetti(c: C, t: number, accent: string) {
  frame(c, accent, t);
  const p = G.page;
  MISSIONS.forEach((name, i) => {
    const x = 14 + i * 100;
    const sel = p === i + 1;
    c.strokeStyle = sel ? accent : DIM;
    c.lineWidth = sel ? 2 : 1;
    c.strokeRect(x + 0.5, 28.5, 92, 70);
    c.lineWidth = 1;
    missionIcon(c, i, x + 26, 36, sel ? accent : '#8a80c8');
    text(c, name, x + 46, 74, 10, sel ? '#ffffff' : MUTED, 'center', 700);
    text(c, 'COMPLETATA', x + 46, 86, 8, sel ? '#3ddc97' : '#6b62a3', 'center');
    if (sel && blink(t, 2)) text(c, '▶', x - 3, 56, 10, accent);
  });
  if (p === 0) {
    plate(c, 'SCEGLI UNA MISSIONE', W / 2, 126, 12, accent);
    text(c, 'AVANZA CON LO SCROLL O IL JOYSTICK', W / 2, 152, 9, MUTED, 'center');
    return;
  }
  const s = SECTIONS[2].pages[p];
  text(c, 'MISSIONE ' + p, 14, 108, 9, MUTED);
  glowText(c, s.title.toUpperCase().replace('’', "'"), 14, 120, 12, accent, 'left');
  text(c, 'RICOMPENSE', 14, 142, 9, MUTED);
  chips(c, s.tags ?? [], 14, 156, W - 10, INK);
}

function curriculum(c: C, t: number, accent: string) {
  frame(c, accent, t);
  const p = G.page;
  if (p === 0) {
    drawSprite(c, 5, 22, 36, 5, accent);
    text(c, 'ARCHIVIO DI', 104, 38, 9, MUTED);
    text(c, 'PIERLUIGI SFREGOLA', 104, 50, 12, '#ffffff', 'left', 700);
    text(c, 'FULL STACK DEVELOPER', 104, 66, 10, accent);
    ['ESPERIENZE', 'COMPETENZE', 'FORMAZIONE', 'PROGETTI'].forEach((r, i) => {
      const y = 108 + i * 18;
      text(c, r, 28, y, 10, INK);
      c.fillStyle = DIM;
      for (let d = 0; d < 18; d++) c.fillRect(120 + d * 7, y + 7, 2, 2);
      text(c, 'PRONTO', W - 26, y, 9, '#3ddc97', 'right', 700);
    });
    if (blink(t)) plate(c, 'PREMI A: APRI IL CV COMPLETO', W / 2, 192, 10, accent);
    return;
  }
  if (p === 1) {
    const rows = [
      ['OGGI', 'DELOITTE', 'FULL STACK DEVELOPER'],
      ['07/2023 — 09/2025', 'CAPGEMINI ENGINEERING', 'ASSOCIATE PRODUCT SOFTWARE ENG.'],
      ['02/2023 — 07/2023', 'CAPGEMINI ENGINEERING', 'FULL STACK DEVELOPER · STAGE'],
    ];
    c.fillStyle = DIM;
    c.fillRect(30, 40, 2, 130);
    rows.forEach(([when, org, role], i) => {
      const y = 34 + i * 48;
      c.fillStyle = i === 0 ? accent : INK;
      c.fillRect(27, y + 4, 8, 8);
      text(c, when, 46, y, 9, accent);
      text(c, org, 46, y + 12, 11, '#ffffff', 'left', 700);
      text(c, role, 46, y + 26, 9, MUTED);
    });
  } else if (p === 2) {
    const rows: [string, string][] = [
      ['FRONTEND', 'REACT · ANGULAR · TYPESCRIPT · VITE'],
      ['BACKEND', 'JAVA 21 · SPRING BOOT · API REST'],
      ['DATI', 'POSTGRESQL · ORACLE · MONGODB · LIQUIBASE'],
      ['DELIVERY', 'DOCKER · KUBERNETES · GIT · JIRA'],
      ['AI', 'CLAUDE CODE NELLO SVILUPPO'],
    ];
    rows.forEach(([k, v], i) => {
      const y = 32 + i * 30;
      text(c, k, 22, y, 11, accent, 'left', 700);
      text(c, v, 22, y + 13, 9, INK);
    });
  } else {
    text(c, '06/2023 · LAUREA', 22, 36, 9, accent);
    wrap(c, 'INFORMATICA E TECNOLOGIE PER LA PRODUZIONE DEL SOFTWARE', 276, 12).forEach((l, i) =>
      text(c, l, 22, 50 + i * 16, 12, '#ffffff', 'left', 700),
    );
    text(c, 'UNIVERSITÀ DEGLI STUDI DI BARI', 22, 88, 10, MUTED);
    text(c, 'LINGUE', 22, 120, 9, accent);
    text(c, 'ITALIANO · INGLESE', 22, 132, 10, INK);
    text(c, 'ABILITÀ', 22, 154, 9, accent);
    wrap(c, 'COMUNICAZIONE · PROBLEM SOLVING · ADATTABILITÀ · COLLABORAZIONE · GESTIONE DEI CONFLITTI', 276, 9).forEach((l, i) =>
      text(c, l, 22, 166 + i * 13, 9, INK),
    );
  }
  text(c, 'A: CV COMPLETO', W - 14, H - 22, 9, accent, 'right', 700);
}

export const GRID = { cols: 4, x: 22, y: 30, w: 64, h: 78, gx: 6, gy: 8 };

export function cardAt(lx: number, ly: number): number {
  const { cols, x, y, w, h, gx, gy } = GRID;
  const cx = Math.floor((lx - x) / (w + gx));
  const cy = Math.floor((ly - y) / (h + gy));
  if (cx < 0 || cx >= cols || cy < 0 || cy > 1) return -1;
  if ((lx - x) % (w + gx) > w || (ly - y) % (h + gy) > h) return -1;
  return cy * cols + cx;
}

function bonus(c: C, t: number, accent: string) {
  frame(c, accent, t);
  const { cols, x, y, w, h, gx, gy } = GRID;
  G.memory.cards.forEach((card, i) => {
    const cx = x + (i % cols) * (w + gx);
    const cy = y + Math.floor(i / cols) * (h + gy);
    const sel = G.cursor === i;
    if (card.open || card.done) {
      c.fillStyle = '#120f22';
      c.fillRect(cx, cy, w, h);
      c.strokeStyle = card.done ? CARD_COLORS[card.kind] : INK;
      c.strokeRect(cx + 0.5, cy + 0.5, w - 1, h - 1);
      drawSprite(c, card.kind, cx + 14, cy + 12, 3, CARD_COLORS[card.kind]);
      text(c, CARD_NAMES[card.kind], cx + w / 2, cy + 56, 10, card.done ? CARD_COLORS[card.kind] : INK, 'center', 700);
    } else {
      c.fillStyle = '#2a1f5c';
      c.fillRect(cx, cy, w, h);
      c.fillStyle = '#3b2d7a';
      for (let k = 0; k < 6; k++) c.fillRect(cx + 4, cy + 6 + k * 12, w - 8, 4);
      text(c, 'PS', cx + w / 2, cy + h / 2 - 6, 12, '#ffffff', 'center', 700);
    }
    if (sel) {
      c.strokeStyle = blink(t, 2) ? '#ffffff' : accent;
      c.lineWidth = 2;
      c.strokeRect(cx - 2, cy - 2, w + 4, h + 4);
      c.lineWidth = 1;
    }
  });
  if (G.memory.won) {
    c.fillStyle = 'rgba(5,4,11,.9)';
    c.fillRect(0, 84, W, 64);
    glowText(c, 'BONUS COMPLETATO!', W / 2, 98, 14, accent);
    text(c, 'PREMI A PER RIGIOCARE', W / 2, 124, 10, INK, 'center');
  } else text(c, 'TROVA LE COPPIE DI PASSIONI', W / 2, 206, 10, MUTED, 'center');
}

function contatti(c: C, t: number, accent: string) {
  frame(c, accent, t);
  // due posti al cabinato: il primo è occupato, il secondo aspetta
  const slot = (x: number, title: string, name: string, on: boolean, col: string) => {
    c.strokeStyle = col;
    c.lineWidth = on ? 1 : 2;
    c.strokeRect(x + 0.5, 30.5, 136, 92);
    c.lineWidth = 1;
    text(c, title, x + 68, 38, 10, col, 'center', 700);
    if (on) {
      badge(c, x + 46, 54, 44, col);
      text(c, name, x + 68, 104, 10, INK, 'center', 700);
    } else {
      glowText(c, '?', x + 68, 58, 30, col);
      if (blink(t)) text(c, name, x + 68, 104, 10, '#ffffff', 'center', 700);
    }
  };
  slot(16, 'GIOCATORE 1', 'PIERLUIGI · PRONTO', true, '#ff7a3d');
  slot(168, 'GIOCATORE 2', 'POSTO LIBERO', false, accent);
  text(c, 'EMAIL', 24, 136, 9, MUTED);
  text(c, EMAIL.toUpperCase(), 24, 148, 11, '#ffffff', 'left', 700);
  text(c, 'GITHUB', 24, 168, 9, MUTED);
  text(c, 'GITHUB.COM/PIGISFRE', 24, 180, 11, '#ffffff', 'left', 700);
  if (blink(t)) plate(c, 'PREMI A: ENTRA IN PARTITA', W / 2, 208, 10, accent);
}

const DRAW = { start, profilo, progetti, curriculum, bonus, contatti };

export function drawScreen(c: C, t: number) {
  c.setTransform(SCALE, 0, 0, SCALE, 0, 0);
  c.imageSmoothingEnabled = false;
  c.fillStyle = BG;
  c.fillRect(0, 0, W, H);
  const s = SECTIONS[G.section];
  DRAW[s.id](c, t, s.accent);
}
