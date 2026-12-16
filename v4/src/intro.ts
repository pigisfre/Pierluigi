// Lo schermo della TV in apertura. Lo stesso disegno esiste due volte: dipinto sullo
// schermo 3D (canvas) e come primo blocco della pagina (un altro canvas, stessa funzione).
// Quando la camera arriva a schermo intero i due coincidono, così il sito "esce" dallo schermo.
//
// Il nome è spezzato in quattro blocchi giganti sparsi (PIER / LUIGI / SFRE / GOLA). Quando
// la TV si accende le lettere sono macchie liquide che si fondono tra loro, poi si
// solidificano nella scritta: sfocatura forte + soglia sull'alfa, schiarita man mano.
import { PROFILE } from './content';

export type Device = 'tv';

/** proporzioni (larghezza / altezza) dello schermo: un tubo catodico 4:3 */
export const ASPECT: Record<Device, number> = { tv: 4 / 3 };

export const deviceFor = (_vw: number, _vh: number): Device => 'tv';

export const INTRO_BG = '#151412';
const ACCENT = '#ff7a5c';
const INK = '#efe9de';
const MUTED = '#a8a092';
export const MONO = '"JetBrains Mono", ui-monospace, monospace';
const DISPLAY = 'Oswald, Archivo, sans-serif';
/** i caratteri che servono allo schermo: chi disegna aspetta questi prima di ridipingere */
export const INTRO_FONTS = ['700 100px Oswald', `500 16px ${MONO}`];

const WORDS = ['PIER', 'LUIGI', 'SFRE', 'GOLA'];

type Word = { t: string; x: number; y: number; align: 'left' | 'right' };
type Label = { t: string; x: number; y: number; align: 'left' | 'right'; color: string };
export type NameLayout = { fs: number; words: Word[]; labels: Label[]; lab: number; box: { x: number; y: number; w: number; h: number } };

let meter: CanvasRenderingContext2D | null = null;
/** larghezza di una parola in em (Oswald 700, maiuscolo) */
function em(t: string) {
  meter ??= document.createElement('canvas').getContext('2d')!;
  meter.font = `700 100px ${DISPLAY}`;
  return meter.measureText(t).width / 100;
}

/**
 * posizioni in px CSS con l'origine al centro della finestra; `y` è la linea di base.
 * In orizzontale due righe sfalsate (PIER  LUIGI / SFRE  GOLA), in verticale quattro
 * righe che si alternano tra sinistra e destra.
 */
export function introLayout(vw: number, vh: number): NameLayout {
  const wide = vw / vh >= 1.05;
  const pad = Math.max(24, Math.min(vw, vh) * (wide ? 0.1 : 0.07));
  const bw = Math.min(vw - pad * 2, 1560);
  const lab = Math.round(Math.max(12, Math.min(15, vw * 0.011)));
  const cap = 0.74; // altezza delle maiuscole di Oswald, in em
  const w = WORDS.map(em);
  const words: Word[] = [];
  let fs: number;
  let top: number;
  let bottom: number;
  if (wide) {
    // la riga più larga, con il suo spazio in mezzo, decide il corpo
    // tanta aria tra i blocchi: le parole stanno agli spigoli, non si toccano
    const row1 = w[0] + w[1] + 1.2;
    const row2 = w[2] + w[3] + 1.2 + 0.7;
    const bh = vh - pad * 2 - lab * 8 - 120;
    fs = Math.min(bw / Math.max(row1, row2), bh / (cap * 2 + 0.62 + 0.2), vh * 0.25);
    const gap = fs * 0.62;
    const h = fs * (cap * 2 + 0.16) + gap;
    top = -h / 2 - lab * 1.5;
    const y1 = top + fs * cap;
    const y2 = y1 + gap + fs * cap;
    const L = -bw / 2;
    const R = bw / 2;
    words.push({ t: WORDS[0], x: L, y: y1, align: 'left' });
    words.push({ t: WORDS[1], x: R - fs * 0.1, y: y1 + fs * 0.2, align: 'right' });
    words.push({ t: WORDS[2], x: L + fs * 0.7, y: y2, align: 'left' });
    words.push({ t: WORDS[3], x: R - fs * 0.35, y: y2 + fs * 0.2, align: 'right' });
    bottom = y2 + fs * 0.2;
  } else {
    const bh = vh - pad * 2 - lab * 8 - 140;
    fs = Math.min(bw / (Math.max(...w) + 0.3), bh / (cap * 4 + 0.22 * 3));
    const gap = fs * 0.22;
    const h = fs * cap * 4 + gap * 3;
    top = -h / 2 - lab * 2;
    WORDS.forEach((t, i) => {
      const y = top + fs * cap * (i + 1) + gap * i;
      words.push(i % 2 ? { t, x: bw / 2, y, align: 'right' } : { t, x: -bw / 2, y, align: 'left' });
    });
    bottom = words[3].y;
  }
  // le didascalie in monospazio, piccole, agli spigoli del blocco
  const ly = bottom + lab * 3.6;
  const labels: Label[] = wide
    ? [
        { t: PROFILE.statement, x: -bw / 2, y: ly, align: 'left', color: INK },
        { t: PROFILE.stack, x: bw / 2, y: ly, align: 'right', color: MUTED },
        { t: 'Modugno (BA)', x: -bw / 2, y: top - lab * 2.4, align: 'left', color: MUTED },
      ]
    : [
        { t: PROFILE.statement, x: -bw / 2, y: ly, align: 'left', color: INK },
        { t: PROFILE.stack, x: -bw / 2, y: ly + lab * 1.9, align: 'left', color: MUTED },
        { t: 'Modugno (BA)', x: bw / 2, y: top - lab * 2.4, align: 'right', color: MUTED },
      ];
  return { fs, words, labels, lab, box: { x: -bw / 2, y: top, w: bw, h: bottom - top } };
}

/**
 * dipinge lo schermo. Il contenuto è centrato e misurato in modo che, con lo schermo
 * che copre la finestra, ogni scritta abbia le stesse misure del blocco HTML.
 * `melt`: 0 = macchie liquide, 1 = scritta solida. `drip`: scioglimenti brevi di una sola parola.
 */
export function drawIntro(cv: HTMLCanvasElement, vw: number, vh: number, device: Device, dpr: number, melt = 1, power = 1, drip?: number[]) {
  const s = ASPECT[device];
  const a = vw / vh;
  // lato dello schermo che combacia con la finestra quando la copre
  const ch = Math.round(Math.min(2400, (a < s ? vh : vw / s) * dpr));
  const cw = Math.round(ch * s);
  if (cv.width !== cw || cv.height !== ch) {
    cv.width = cw;
    cv.height = ch;
  }
  paint(cv, cw, ch, (a < s ? ch / vh : cw / vw), introLayout(vw, vh), melt, power, drip);
}

/** come drawIntro, ma il canvas è grande esattamente quanto la finestra (il blocco HTML) */
export function drawIntroFlat(cv: HTMLCanvasElement, vw: number, vh: number, dpr: number, melt = 1, drip?: number[]) {
  const cw = Math.round(vw * dpr);
  const ch = Math.round(vh * dpr);
  if (cv.width !== cw || cv.height !== ch) {
    cv.width = cw;
    cv.height = ch;
  }
  paint(cv, cw, ch, dpr, introLayout(vw, vh), melt, 1, drip);
}

function paint(cv: HTMLCanvasElement, cw: number, ch: number, m: number, L: NameLayout, melt: number, power: number, drip?: number[]) {
  const ctx = cv.getContext('2d')!;
  ctx.fillStyle = INTRO_BG;
  ctx.fillRect(0, 0, cw, ch);
  const cx = cw / 2;
  const cy = ch / 2;
  const k = L.words.map((_, i) => Math.min(melt, drip?.[i] ?? 1));
  drawWords(ctx, L, cx, cy, m, k);
  // didascalie: arrivano quando il nome è quasi solido
  const la = Math.min(1, Math.max(0, (melt - 0.55) / 0.45));
  if (la > 0) {
    ctx.globalAlpha = la;
    ctx.font = `500 ${L.lab * m}px ${MONO}`;
    ctx.textBaseline = 'alphabetic';
    for (const l of L.labels) {
      ctx.textAlign = l.align;
      ctx.fillStyle = l.color;
      ctx.fillText(l.t, cx + l.x * m, cy + l.y * m);
    }
    ctx.globalAlpha = 1;
  }
  if (power < 1) drawPower(ctx, cw, ch, m, power);
}

// ——— le lettere liquide ———

let work: HTMLCanvasElement | null = null;
const canFilter = (() => {
  try {
    const c = document.createElement('canvas').getContext('2d') as CanvasRenderingContext2D & { filter?: string };
    if (typeof c.filter !== 'string') return false;
    c.filter = 'blur(2px)';
    return c.filter === 'blur(2px)';
  } catch {
    return false;
  }
})();

function wordFont(ctx: CanvasRenderingContext2D, px: number) {
  ctx.font = `700 ${px}px ${DISPLAY}`;
  ctx.textBaseline = 'alphabetic';
}

function drawWords(ctx: CanvasRenderingContext2D, L: NameLayout, cx: number, cy: number, m: number, k: number[]) {
  const solid = L.words.filter((_, i) => k[i] >= 1);
  const soft = L.words.map((w, i) => ({ w, k: k[i] })).filter((x) => x.k < 1);
  // le parole già solide: testo pieno, nitido
  ctx.fillStyle = ACCENT;
  wordFont(ctx, L.fs * m);
  for (const w of solid) {
    ctx.textAlign = w.align;
    ctx.fillText(w.t, cx + w.x * m, cy + w.y * m);
  }
  if (!soft.length) return;
  // quelle ancora liquide: disegnate piccole e sfocate, poi una soglia sull'alfa le rende
  // macchie con i bordi netti che si fondono tra loro
  const kMin = Math.min(...soft.map((x) => x.k));
  const blur = L.fs * 0.3 * Math.pow(1 - kMin, 1.4) + L.fs * 0.012; // px CSS
  const bx = L.box.x - L.fs * 0.6;
  const by = L.box.y - L.fs * 0.6;
  const bw = L.box.w + L.fs * 1.2;
  const bh = L.box.h + L.fs * 1.2;
  // risoluzione del lavoro: bassa quando le macchie sono grandi, mai troppi pixel
  const q = Math.max(0.05, Math.min(m * 0.6, 10 / blur, Math.sqrt(380000 / (bw * bh))));
  const W = Math.ceil(bw * q);
  const H = Math.ceil(bh * q);
  work ??= document.createElement('canvas');
  if (work.width !== W || work.height !== H) {
    work.width = W;
    work.height = H;
  }
  const w2 = work.getContext('2d', { willReadFrequently: true })!;
  w2.clearRect(0, 0, W, H);
  const t = performance.now() / 1000;
  if (canFilter) (w2 as CanvasRenderingContext2D & { filter: string }).filter = `blur(${(blur * q).toFixed(2)}px)`;
  w2.fillStyle = '#fff';
  soft.forEach(({ w, k: kw }, i) => {
    const amt = 1 - kw;
    // ogni parola ondeggia un po' mentre è liquida
    const dx = Math.sin(t * 2.1 + i * 1.7) * L.fs * 0.05 * amt;
    const dy = Math.cos(t * 1.6 + i * 2.3) * L.fs * 0.04 * amt;
    // all'inizio le lettere sono più grosse: si gonfiano e si toccano
    const grow = 1 + amt * 0.12;
    w2.save();
    const ox = (w.x + dx - bx) * q;
    const oy = (w.y + dy - by - L.fs * 0.37) * q;
    w2.translate(ox, oy);
    w2.scale(grow, grow * (1 + amt * 0.1));
    wordFont(w2, L.fs * q);
    w2.textAlign = w.align;
    w2.fillText(w.t, 0, L.fs * 0.37 * q);
    w2.restore();
  });
  if (canFilter) (w2 as CanvasRenderingContext2D & { filter: string }).filter = 'none';
  // senza filtro del canvas (alcuni Safari) la sfocatura si ottiene rimpicciolendo e riallargando
  if (!canFilter) softenByScaling(w2, W, H, blur * q);
  const img = w2.getImageData(0, 0, W, H);
  const d = img.data;
  // soglia più bassa quando la sfocatura è forte, così le macchie restano piene
  const th = 0.5 - 0.26 * Math.pow(1 - kMin, 1.2);
  const lo = (th - 0.06) * 255;
  const span = 0.12 * 255;
  for (let i = 3; i < d.length; i += 4) {
    const v = (d[i] - lo) / span;
    const a = v <= 0 ? 0 : v >= 1 ? 1 : v * v * (3 - 2 * v);
    d[i - 3] = 255;
    d[i - 2] = 122;
    d[i - 1] = 92;
    d[i] = a * 255;
  }
  w2.putImageData(img, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(work, cx + bx * m, cy + by * m, bw * m, bh * m);
}

let tmp: HTMLCanvasElement | null = null;
function softenByScaling(c: CanvasRenderingContext2D, W: number, H: number, r: number) {
  if (r < 1) return;
  const f = Math.max(0.04, 1 / r);
  const sw = Math.max(1, Math.round(W * f));
  const sh = Math.max(1, Math.round(H * f));
  tmp ??= document.createElement('canvas');
  tmp.width = sw;
  tmp.height = sh;
  const t = tmp.getContext('2d')!;
  t.imageSmoothingEnabled = true;
  t.drawImage(c.canvas, 0, 0, sw, sh);
  c.clearRect(0, 0, W, H);
  c.imageSmoothingEnabled = true;
  c.drawImage(tmp, 0, 0, W, H);
}

// ——— l'accensione del tubo: buio, una riga che si allarga, il lampo, poi un filo di statico ———

const OFF = '#0d0e0d';
function drawPower(ctx: CanvasRenderingContext2D, cw: number, ch: number, m: number, p: number) {
  const cx = cw / 2;
  const cy = ch / 2;
  if (p <= 0) {
    ctx.fillStyle = OFF;
    ctx.fillRect(0, 0, cw, ch);
    return;
  }
  if (p < 0.55) {
    // fuori dalla banda accesa lo schermo è ancora spento
    const a = Math.min(1, p / 0.22);
    const b = Math.max(0, (p - 0.22) / 0.33);
    const half = Math.max(1.5 * m, (ch / 2) * Math.pow(b, 1.6));
    const w = cw * (0.04 + 0.96 * Math.pow(a, 0.7));
    ctx.fillStyle = OFF;
    ctx.fillRect(0, 0, cw, cy - half);
    ctx.fillRect(0, cy + half, cw, ch - cy - half);
    if (w < cw) {
      ctx.fillRect(0, cy - half, (cw - w) / 2, half * 2);
      ctx.fillRect(cx + w / 2, cy - half, (cw - w) / 2, half * 2);
    }
    ctx.fillStyle = `rgba(255, 246, 236, ${0.95 - b * 0.55})`;
    ctx.fillRect(cx - w / 2, cy - half, w, half * 2);
    // alone della riga
    const g = ctx.createLinearGradient(0, cy - half - 24 * m, 0, cy + half + 24 * m);
    g.addColorStop(0, 'rgba(255, 200, 180, 0)');
    g.addColorStop(0.5, `rgba(255, 220, 200, ${0.35 * (1 - b)})`);
    g.addColorStop(1, 'rgba(255, 200, 180, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(cx - w / 2, cy - half - 24 * m, w, half * 2 + 48 * m);
    return;
  }
  // statico che si dirada
  const k = (p - 0.55) / 0.45;
  const n = Math.round(900 * (1 - k));
  const s = Math.max(2, 3 * m);
  for (let i = 0; i < n; i++) {
    const v = (Math.random() * 255) | 0;
    ctx.fillStyle = `rgba(${v}, ${v}, ${v}, ${0.55 * (1 - k)})`;
    ctx.fillRect(Math.random() * cw, Math.random() * ch, s * (1 + Math.random() * 3), s);
  }
  ctx.fillStyle = `rgba(255, 246, 236, ${0.25 * (1 - k) * (1 - k)})`;
  ctx.fillRect(0, 0, cw, ch);
}
