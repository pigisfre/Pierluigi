// Le schermate del gioco "Full Stack", disegnate in pixel su un canvas 2D (320×240 logici).
// Lo stesso canvas diventa la texture dello schermo CRT nel 3D, o lo schermo 2D in modalità rapida.
import { SECTIONS, EMAIL } from '../content';
import { G } from './state';
import { drawSprite, CARD_COLORS, CARD_NAMES } from './sprites';
import { MINI, KIOSK, GOAL, LAYERS, MISSION_INFO, done, now, started, kioskCursor, deployMarker, stackMove } from './minigames';

export const W = 320;
export const H = 240;
export const SCALE = 2;
/** Silkscreen è disegnato su una griglia di 8px: lo usiamo solo a 8, 16, 24 o 32px, sempre nitido */
export const PIXEL_FONT = 'Silkscreen, ui-monospace, monospace';
const snap = (size: number) => (size < 14 ? 8 : size < 20 ? 16 : size < 28 ? 24 : 32);
const font = (size: number, weight: number) => `${weight >= 600 || size >= 14 ? 700 : 400} ${snap(size)}px ${PIXEL_FONT}`;

const INK = '#f2ede3';
const MUTED = '#b5ada0';
const DIM = '#3e3a34';
const BG = '#151412';
const ACCENT = '#ff6a4a';
const GOOD = '#8fd19e';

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
  text(c, s, x, y, size, color, align, 700);
}

/** testo su una fascia scura, sempre leggibile sopra la grafica */
function plate(c: C, s: string, x: number, y: number, size: number, color: string) {
  const w = width(c, s, size, 700) + 14;
  c.fillStyle = 'rgba(21,20,18,.88)';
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

const REDUCED = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const blink = (t: number, hz = 1.6) => REDUCED || Math.floor(t * hz * 2) % 2 === 0;

/** inviti all'azione: pulsano tra pieno e metà, non spariscono mai */
function cta(c: C, t: number, draw: () => void) {
  c.save();
  c.globalAlpha = blink(t, 1.2) ? 1 : 0.55;
  draw();
  c.restore();
}

function frame(c: C, accent: string, t: number, title?: string) {
  const s = SECTIONS[G.section];
  c.fillStyle = accent;
  c.fillRect(0, 0, W, 18);
  text(c, (title ?? s.game).toUpperCase(), 8, 4, 10, BG, 'left', 700);
  if (blink(t, 0.8)) text(c, 'G1', W - 8, 4, 10, BG, 'right', 700);
  const n = s.pages.length;
  if (n > 1 && !inline)
    for (let i = 0; i < n; i++) {
      c.fillStyle = i === G.page ? accent : DIM;
      c.fillRect(W / 2 - n * 7 + i * 14 + 2, H - 9, 10, 4);
    }
}

/** stemma con le iniziali, al posto di un personaggio */
function badge(c: C, x: number, y: number, size: number, accent: string) {
  c.fillStyle = '#22201c';
  c.fillRect(x, y, size, size);
  c.strokeStyle = accent;
  c.lineWidth = 2;
  c.strokeRect(x + 1, y + 1, size - 2, size - 2);
  c.lineWidth = 1;
  glowText(c, 'PS', x + size / 2, y + size / 2 - 10, 20, accent);
}

// ——— schermate ———

function start(c: C, t: number) {
  void t;
  text(c, 'FULL STACK', W / 2, 74, 32, ACCENT, 'center', 700);
  text(c, 'GAME', W / 2, 116, 16, INK, 'center', 700);
  c.fillStyle = DIM;
  c.fillRect(W / 2 - 60, 150, 120, 1);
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
    text(c, s, xs[i], y + 14, 9, on ? accent : i < 2 ? MUTED : '#7a7268', 'center', on ? 700 : 500);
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

/** riga di quadratini che si riempiono a ogni colpo riuscito */
function progress(c: C, n: number, x: number, y: number, accent: string) {
  for (let i = 0; i < GOAL; i++) {
    c.strokeStyle = accent;
    c.strokeRect(x + i * 14 + 0.5, y + 0.5, 10, 10);
    if (i < n) {
      c.fillStyle = accent;
      c.fillRect(x + i * 14 + 2, y + 2, 7, 7);
    }
  }
}

function feedback(c: C, f: { at: number; ok: boolean; msg: string }) {
  if (now() - f.at > (f.ok ? 0.45 : 0.8)) return;
  plate(c, f.msg || (f.ok ? 'OK!' : 'RIPROVA!'), W / 2, 38, 9, f.ok ? GOOD : ACCENT);
}

function missionDone(c: C, accent: string) {
  const last = G.page === 3;
  c.fillStyle = 'rgba(21,20,18,.86)';
  c.fillRect(0, 90, W, 64);
  glowText(c, 'MISSIONE COMPIUTA!', W / 2, 100, 16, accent);
  cta(c, now(), () => text(c, last ? 'A: VAI AI RECORD' : 'A: PROSSIMA MISSIONE', W / 2, 128, 9, '#ffffff', 'center', 700));
}

/** scheda iniziale: quale missione è, che gioco è, qual è l'obiettivo */
function missionIntro(c: C, i: number, accent: string) {
  const m = MISSION_INFO[i];
  c.fillStyle = BG;
  c.fillRect(0, 18, W, H - 18);
  text(c, `MISSIONE ${i + 1} DI 3`, W / 2, 40, 9, MUTED, 'center', 700);
  glowText(c, m.name, W / 2, 58, 24, accent);
  text(c, 'IL GIOCO', W / 2, 100, 9, MUTED, 'center');
  text(c, m.game, W / 2, 114, 10, '#ffffff', 'center', 700);
  text(c, 'OBIETTIVO', W / 2, 140, 9, MUTED, 'center');
  text(c, m.goal, W / 2, 154, 10, accent, 'center', 700);
  cta(c, now(), () => plate(c, 'PREMI A PER INIZIARE', W / 2, 190, 10, '#ffffff'));
}

function kiosk(c: C, t: number, accent: string) {
  const k = MINI.kiosk;
  // il totem
  c.fillStyle = '#22201c';
  c.fillRect(108, 40, 104, 160);
  c.strokeStyle = accent;
  c.strokeRect(108.5, 40.5, 103, 159);
  c.fillRect(150, 200, 20, 10);
  c.fillRect(132, 208, 56, 4);
  const cur = kioskCursor();
  for (let i = 0; i < 6; i++) {
    const x = KIOSK.x + (i % KIOSK.cols) * (KIOSK.w + KIOSK.gap);
    const y = KIOSK.y + Math.floor(i / KIOSK.cols) * (KIOSK.h + KIOSK.gap);
    const lit = i === k.target && !k.done;
    c.fillStyle = lit ? accent : '#34302a';
    c.fillRect(x, y, KIOSK.w, KIOSK.h);
    if (lit) text(c, '!', x + KIOSK.w / 2, y + 10, 9, BG, 'center', 700);
    if (i === cur && !k.done) {
      c.strokeStyle = '#ffffff';
      c.lineWidth = 2;
      c.strokeRect(x - 2, y - 2, KIOSK.w + 4, KIOSK.h + 4);
      c.lineWidth = 1;
    }
  }
  text(c, 'ORDINI', 160, 128, 9, MUTED, 'center');
  progress(c, k.hits, 126, 142, accent);
  text(c, 'TOCCA IL', 18, 70, 9, MUTED);
  text(c, 'PULSANTE', 18, 82, 9, MUTED);
  text(c, 'ACCESO', 18, 94, 9, accent, 'left', 700);
  text(c, 'O PREMI A', 228, 70, 9, MUTED);
  text(c, 'QUANDO IL', 228, 82, 9, MUTED);
  text(c, 'CURSORE', 228, 94, 9, MUTED);
  text(c, 'È SOPRA', 228, 106, 9, MUTED);
  feedback(c, k.f);
  if (k.done) missionDone(c, accent);
  void t;
}

const SERVICES = ['UTENTI', 'ORDINI', 'API', 'DATI', 'UI'];
const NODES = [[40, 60], [110, 44], [160, 84], [220, 44], [280, 60]];

function deploy(c: C, t: number, accent: string) {
  const d = MINI.deploy;
  c.strokeStyle = DIM;
  c.beginPath();
  for (let i = 0; i < NODES.length - 1; i++) {
    c.moveTo(NODES[i][0], NODES[i][1] + 6);
    c.lineTo(NODES[i + 1][0], NODES[i + 1][1] + 6);
  }
  c.stroke();
  NODES.forEach(([x, y], i) => {
    const on = i < d.hits;
    c.fillStyle = on ? accent : '#34302a';
    c.fillRect(x - 8, y, 16, 12);
    text(c, SERVICES[i], x, y + 16, 9, on ? '#ffffff' : MUTED, 'center', on ? 700 : 400);
  });
  // la barra del rilascio
  const bx = 30;
  const bw = 260;
  c.fillStyle = '#22201c';
  c.fillRect(bx, 140, bw, 16);
  c.fillStyle = GOOD;
  c.fillRect(bx + (d.zone - d.width / 2) * bw, 140, d.width * bw, 16);
  const m = bx + deployMarker() * bw;
  c.fillStyle = '#ffffff';
  c.fillRect(Math.round(m) - 1, 134, 3, 28);
  c.strokeStyle = accent;
  c.strokeRect(bx + 0.5, 140.5, bw - 1, 15);
  text(c, 'PREMI A QUANDO LA LINEA È NEL VERDE', W / 2, 170, 9, MUTED, 'center');
  text(c, 'OGNI COLPO RILASCIA UN SERVIZIO', W / 2, 184, 9, MUTED, 'center');
  feedback(c, d.f);
  if (d.done) missionDone(c, accent);
  void t;
}

function stacker(c: C, t: number, accent: string) {
  const s = MINI.stack;
  const base = 200;
  s.layers.forEach((l, i) => {
    const y = base - i * 22;
    c.fillStyle = i === 0 ? DIM : accent;
    c.fillRect(l.x, y, l.w, 18);
    text(c, LAYERS[i], l.x + l.w / 2, y + 5, 9, i === 0 ? INK : BG, 'center', 700);
  });
  if (!s.done) {
    const top = s.layers[s.layers.length - 1];
    const y = base - s.layers.length * 22;
    const x = stackMove();
    c.fillStyle = '#ffffff';
    c.fillRect(x, y, top.w, 18);
    text(c, LAYERS[s.layers.length], x + top.w / 2, y + 5, 9, BG, 'center', 700);
  }
  text(c, 'PREMI A PER FAR', 14, 44, 9, MUTED);
  text(c, 'CADERE IL BLOCCO', 14, 56, 9, MUTED);
  feedback(c, s.f);
  if (s.done) missionDone(c, accent);
  void t;
}

const GAMES = [kiosk, deploy, stacker];

function progetti(c: C, t: number, accent: string) {
  const p = G.page;
  if (p > 0) {
    const i = p - 1;
    const m = MISSION_INFO[i];
    frame(c, accent, t, `MISSIONE ${p}/3 · ${m.name}`);
    GAMES[i](c, t, accent);
    if (!started(i) && !done()[i]) missionIntro(c, i, accent);
    else {
      c.fillStyle = BG;
      c.fillRect(0, 18, W, 12);
      text(c, `${m.game} · ${m.goal}`, W / 2, 21, 8, accent, 'center');
    }
    return;
  }
  frame(c, accent, t);
  const d = done();
  MISSIONS.forEach((name, i) => {
    const x = 14 + i * 100;
    c.strokeStyle = d[i] ? GOOD : DIM;
    c.strokeRect(x + 0.5, 34.5, 92, 76);
    missionIcon(c, i, x + 26, 44, d[i] ? accent : '#9a9184');
    text(c, name, x + 46, 82, 10, '#ffffff', 'center', 700);
    text(c, d[i] ? 'COMPIUTA' : 'DA GIOCARE', x + 46, 96, 8, d[i] ? GOOD : MUTED, 'center');
  });
  plate(c, 'TRE MISSIONI, TRE GIOCHI', W / 2, 138, 9, accent);
  text(c, 'AVANZA PER GIOCARLE', W / 2, 160, 9, MUTED, 'center');
}

function curriculum(c: C, t: number, accent: string) {
  frame(c, accent, t);
  const p = G.page;
  if (p === 0) {
    glowText(c, 'TABELLA DEI RECORD', W / 2, 30, 16, accent);
    text(c, 'QUANDO', 22, 58, 9, MUTED);
    text(c, 'DOVE', 100, 58, 9, MUTED);
    text(c, 'RECORD', 206, 58, 9, MUTED);
    const rows = [
      ['OGGI', 'DELOITTE', 'FULL STACK'],
      ['2023-25', 'CAPGEMINI', 'SOFTWARE ENG.'],
      ['2023', 'CAPGEMINI', 'STAGE'],
      ['2023', 'UNI BARI', 'LAUREA'],
    ];
    rows.forEach(([a, b, r], i) => {
      const y = 76 + i * 20;
      const col = i === 0 ? '#ffffff' : INK;
      text(c, a, 22, y, 10, i === 0 ? accent : MUTED, 'left', 700);
      text(c, b, 100, y, 10, col, 'left', 700);
      text(c, r, 206, y, 10, col, 'left', i === 0 ? 700 : 400);
    });
    if (blink(t, 1.2)) text(c, 'NUOVO!', W - 16, 62, 8, GOOD, 'right', 700);
    cta(c, t, () => plate(c, 'PREMI A: APRI IL CV COMPLETO', W / 2, 172, 10, accent));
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
      c.fillStyle = '#22201c';
      c.fillRect(cx, cy, w, h);
      c.strokeStyle = card.done ? CARD_COLORS[card.kind] : INK;
      c.strokeRect(cx + 0.5, cy + 0.5, w - 1, h - 1);
      drawSprite(c, card.kind, cx + 14, cy + 12, 3, CARD_COLORS[card.kind]);
      text(c, CARD_NAMES[card.kind], cx + w / 2, cy + 56, 10, card.done ? CARD_COLORS[card.kind] : INK, 'center', 700);
    } else {
      c.fillStyle = '#2c2925';
      c.fillRect(cx, cy, w, h);
      c.fillStyle = '#3a3631';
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
    c.fillStyle = 'rgba(21,20,18,.9)';
    c.fillRect(0, 84, W, 64);
    glowText(c, 'TUTTE LE MIE PASSIONI!', W / 2, 98, 16, accent);
    text(c, 'PREMI A PER RIGIOCARE', W / 2, 124, 10, INK, 'center');
  } else {
    text(c, 'TROVA LE COPPIE DELLE MIE PASSIONI', W / 2, 206, 9, MUTED, 'center');
    const last = G.memory.last;
    if (performance.now() - last.at < 1400 && last.kind >= 0)
      plate(c, 'PASSIONE TROVATA: ' + CARD_NAMES[last.kind], W / 2, 98, 10, CARD_COLORS[last.kind]);
  }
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
  slot(16, 'GIOCATORE 1', 'PIERLUIGI · PRONTO', true, ACCENT);
  slot(168, 'GIOCATORE 2', 'POSTO LIBERO', false, accent);
  text(c, 'EMAIL', 24, 136, 9, MUTED);
  text(c, EMAIL.toUpperCase(), 24, 148, 11, '#ffffff', 'left', 700);
  text(c, 'GITHUB', 24, 168, 9, MUTED);
  text(c, 'GITHUB.COM/PIGISFRE', 24, 180, 11, '#ffffff', 'left', 700);
  cta(c, t, () => plate(c, 'PREMI A: SCRIVIMI', W / 2, 208, 10, accent));
}

const DRAW = { start, profilo, progetti, curriculum, bonus, contatti };

/** schermi dentro la pagina: niente puntini delle pagine */
let inline = false;

/** disegna una schermata precisa (sezione e pagina), per gli schermi dentro la pagina */
export function drawFor(c: C, t: number, section: number, page: number) {
  const s0 = G.section;
  const p0 = G.page;
  const o0 = G.outro;
  G.section = section;
  G.page = page;
  G.outro = 0;
  inline = true;
  try {
    drawScreen(c, t);
  } finally {
    inline = false;
    G.section = s0;
    G.page = p0;
    G.outro = o0;
  }
}

export function drawScreen(c: C, t: number) {
  c.setTransform(SCALE, 0, 0, SCALE, 0, 0);
  c.imageSmoothingEnabled = false;
  c.fillStyle = BG;
  c.fillRect(0, 0, W, H);
  if (G.outro > 0.5) return gameOver(c, t);
  const s = SECTIONS[G.section];
  DRAW[s.id](c, t, s.accent);
}

/** fine partita (si vede in modalità rapida; nel 3D lo schermo si spegne) */
function gameOver(c: C, t: number) {
  text(c, 'GAME OVER?', W / 2, 70, 24, ACCENT, 'center', 700);
  text(c, 'GRAZIE PER AVER GIOCATO', W / 2, 112, 10, INK, 'center', 700);
  cta(c, t, () => plate(c, 'PREMI A: GIOCA ANCORA', W / 2, 160, 10, '#ffffff'));
}
