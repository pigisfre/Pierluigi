// Lo schermo della TV in apertura. Lo stesso disegno esiste due volte: dipinto sullo
// schermo 3D (canvas) e come primo blocco della pagina (un altro canvas, stessa funzione).
// Quando la camera arriva a schermo intero i due coincidono, così il sito "esce" dallo schermo.
//
// Il nome e il mestiere come un manifesto (PIERLUIGI ✱ / SFREGOLA / FULL ✱ STACK / DEVELOPER). Quando
// la TV si accende le lettere sono macchie liquide che si fondono tra loro, poi si
// solidificano nella scritta (sfocatura + soglia sull'alfa); poi il testo resta "fuori fuoco".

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

type Word = { t: string; x: number; y: number; align: 'left' | 'right'; depth: number };
type Label = { lines: string[]; x: number; y: number; align: 'left' | 'right'; color: string };
export type NameLayout = { fs: number; words: Word[]; labels: Label[]; lab: number; box: { x: number; y: number; w: number; h: number } };

let meter: CanvasRenderingContext2D | null = null;
/** larghezza di una parola in em (Oswald 700, maiuscolo) */
function em(t: string) {
  meter ??= document.createElement('canvas').getContext('2d')!;
  meter.font = `700 100px ${DISPLAY}`;
  return meter.measureText(t).width / 100;
}

/** il segno che stacca le parole: un asterisco pieno, disegnato (non è un carattere del font) */
const STAR = '*';
const CAP = 0.74; // altezza delle maiuscole di Oswald, in em
const STAR_EM = CAP * 1.15;

/** larghezza in em di un blocco del manifesto */
const width = (t: string) => (t === STAR ? STAR_EM : em(t));

/** riga del manifesto: parole, allineamento, rientro in em (o "dopo la parola X") e quanto è fuori fuoco */
type Row = { t: string; align: 'left' | 'right'; indent?: number; after?: string; depth: number }[];

// in orizzontale: righe sfalsate che riempiono lo schermo da bordo a bordo
const WIDE: Row[] = [
  [{ t: 'PIERLUIGI', align: 'left', depth: 1 }, { t: STAR, align: 'right', indent: 0.15, depth: 1.4 }],
  [{ t: 'SFREGOLA', align: 'right', depth: 0.9 }],
  [{ t: 'FULL', align: 'left', indent: 0.35, depth: 1.3 }, { t: STAR, align: 'left', after: 'FULL', depth: 2.2 }, { t: 'STACK', align: 'right', depth: 1.1 }],
  [{ t: 'DEVELOPER', align: 'right', depth: 1.9 }],
];
// in verticale: una riga per blocco, alternando i lati
const TALL: Row[] = [
  [{ t: 'PIERLUIGI', align: 'left', depth: 1 }],
  [{ t: 'SFREGOLA', align: 'right', depth: 0.9 }],
  [{ t: STAR, align: 'left', indent: 0.1, depth: 1.6 }, { t: 'FULL', align: 'right', depth: 1.3 }],
  [{ t: 'STACK', align: 'left', depth: 1.1 }],
  [{ t: 'DEVELOPER', align: 'right', depth: 1.9 }],
];

/**
 * posizioni in px CSS con l'origine al centro della finestra; `y` è la linea di base.
 * Il nome e il mestiere come un manifesto: parole enormi, strette, agli spigoli,
 * con piccole didascalie negli spazi vuoti.
 */
export function introLayout(vw: number, vh: number): NameLayout {
  const wide = vw / vh >= 1.05;
  const pad = Math.max(18, Math.min(vw, vh) * (wide ? 0.045 : 0.05));
  const bw = Math.min(vw - pad * 2, 1680);
  const lab = Math.round(Math.max(11, Math.min(14, vw * 0.0095)));
  const cap = CAP;
  const lead = 0.16; // spazio tra le righe, in em
  const rows = wide ? WIDE : TALL;
  const rowEm = rows.map((r) => r.reduce((n, w) => n + width(w.t) + (w.indent ?? 0), 0) + (r.length - 1) * 0.6);
  const bh = vh - pad * 2 - (wide ? 150 : 190);
  const fs = Math.min(bw / Math.max(...rowEm), bh / (rows.length * cap + (rows.length - 1) * lead));
  const h = fs * (rows.length * cap + (rows.length - 1) * lead);
  const top = -h / 2 + (wide ? 10 : 0);
  const L = -bw / 2;
  const R = bw / 2;
  const words: Word[] = [];
  rows.forEach((r, i) => {
    const y = top + fs * (cap * (i + 1) + lead * i);
    for (const w of r) {
      const ind = w.after ? (r.find((o) => o.t === w.after)?.indent ?? 0) + em(w.after) + 0.4 : (w.indent ?? 0);
      words.push({ t: w.t, y, align: w.align, depth: w.depth, x: w.align === 'left' ? L + ind * fs : R - ind * fs });
    }
  });
  const bottom = top + h;
  const rowMid = (i: number) => top + fs * (cap * i + lead * i + cap / 2);
  const labels: Label[] = wide
    ? [
        // nello spazio a sinistra di SFREGOLA
        { lines: ['Front end', '+ back end'], x: L, y: rowMid(1) - lab * 0.6, align: 'left', color: INK },
        // a sinistra di DEVELOPER
        { lines: ['Modugno (BA)', 'oggi in Deloitte'], x: L, y: rowMid(3) - lab * 0.6, align: 'left', color: MUTED },
      ]
    : [
        { lines: ['Front end + back end'], x: L, y: bottom + lab * 2.6, align: 'left', color: INK },
        { lines: ['Modugno (BA) · oggi in Deloitte'], x: L, y: bottom + lab * 4.4, align: 'left', color: MUTED },
      ];
  return { fs, words, labels, lab, box: { x: L, y: top - fs * 0.1, w: bw, h: h + fs * 0.2 } };
}

/**
 * dipinge lo schermo. Il contenuto è centrato e misurato in modo che, con lo schermo
 * che copre la finestra, ogni scritta abbia le stesse misure del blocco HTML.
 * `melt`: 0 = macchie liquide, 1 = scritta solida. `drip`: scioglimenti brevi di una sola parola.
 * `hover`: 0..1 per parola, quanto è a fuoco sotto il mouse.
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
  paint(cv, cw, ch, a < s ? ch / vh : cw / vw, introLayout(vw, vh), melt, power, drip);
}

/** come drawIntro, ma il canvas è grande esattamente quanto la finestra (il blocco HTML) */
export function drawIntroFlat(cv: HTMLCanvasElement, vw: number, vh: number, dpr: number, melt = 1, drip?: number[], hover?: number[]) {
  const cw = Math.round(vw * dpr);
  const ch = Math.round(vh * dpr);
  if (cv.width !== cw || cv.height !== ch) {
    cv.width = cw;
    cv.height = ch;
  }
  paint(cv, cw, ch, dpr, introLayout(vw, vh), melt, 1, drip, hover);
}

/** quale blocco corallo c'è sotto il punto (px CSS dalla finestra), o -1 */
export function introHit(vw: number, vh: number, x: number, y: number) {
  const L = introLayout(vw, vh);
  const px = x - vw / 2;
  const py = y - vh / 2;
  return L.words.findIndex((w) => {
    const b = bounds(L, w);
    return px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h;
  });
}

function paint(cv: HTMLCanvasElement, cw: number, ch: number, m: number, L: NameLayout, melt: number, power: number, drip?: number[], hover?: number[]) {
  const ctx = cv.getContext('2d')!;
  ctx.fillStyle = INTRO_BG;
  ctx.fillRect(0, 0, cw, ch);
  const cx = cw / 2;
  const cy = ch / 2;
  const k = L.words.map((_, i) => Math.min(melt, drip?.[i] ?? 1));
  drawWords(ctx, L, cx, cy, m, k, hover);
  // didascalie: arrivano quando il nome è quasi solido
  const la = Math.min(1, Math.max(0, (melt - 0.55) / 0.45));
  if (la > 0) {
    ctx.globalAlpha = la;
    ctx.font = `500 ${L.lab * m}px ${MONO}`;
    ctx.textBaseline = 'alphabetic';
    for (const l of L.labels) {
      ctx.textAlign = l.align;
      ctx.fillStyle = l.color;
      l.lines.forEach((t, i) => ctx.fillText(t, cx + l.x * m, cy + (l.y + i * L.lab * 1.45) * m));
    }
    ctx.globalAlpha = 1;
  }
  if (power < 1) drawPower(ctx, cw, ch, m, power);
}

/** gli asterischi girano piano, uno in un senso e uno nell'altro */
function spinOf(L: NameLayout, i: number) {
  const w = L.words[i];
  if (!w || w.t !== STAR) return 0;
  const n = L.words.slice(0, i).filter((o) => o.t === STAR).length;
  const t = performance.now() / 1000;
  return n % 2 ? -t * ((Math.PI * 2) / 34) : t * ((Math.PI * 2) / 26);
}

/** riquadro di un blocco in px CSS (origine al centro della finestra) */
function bounds(L: NameLayout, w: Word) {
  const wpx = width(w.t) * L.fs;
  const h = (w.t === STAR ? STAR_EM : CAP) * L.fs;
  const x = w.align === 'left' ? w.x : w.x - wpx;
  const y = w.t === STAR ? w.y - (CAP * L.fs) / 2 - h / 2 : w.y - h;
  return { x, y, w: wpx, h };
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

/** scrive un blocco: il testo col font, l'asterisco come forma (sei bracci arrotondati) */
function put(c: CanvasRenderingContext2D, t: string, x: number, y: number, px: number, spin = 0) {
  if (t !== STAR) return c.fillText(t, x, y);
  const d = STAR_EM * px;
  const r = d / 2;
  const sx = c.textAlign === 'right' ? x - r : c.textAlign === 'center' ? x : x + r;
  const sy = y - (CAP * px) / 2;
  const arm = r * 0.46;
  // tre tratti dal capo tondo che si incrociano al centro: sei bracci pieni, senza buchi
  c.save();
  c.strokeStyle = c.fillStyle;
  c.lineWidth = arm;
  c.lineCap = 'round';
  c.beginPath();
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI) / 3 + Math.PI / 2 + spin;
    const dx = Math.cos(a) * (r - arm / 2);
    const dy = Math.sin(a) * (r - arm / 2);
    c.moveTo(sx - dx, sy - dy);
    c.lineTo(sx + dx, sy + dy);
  }
  c.stroke();
  c.restore();
}

function wordFont(ctx: CanvasRenderingContext2D, px: number) {
  ctx.font = `700 ${px}px ${DISPLAY}`;
  ctx.textBaseline = 'alphabetic';
}

function drawWords(ctx: CanvasRenderingContext2D, L: NameLayout, cx: number, cy: number, m: number, k: number[], hover?: number[]) {
  // le parole quasi solide si vedono già "fuori fuoco", poi restano così
  const fade = k.map((x) => Math.min(1, Math.max(0, (x - 0.78) / 0.22)));
  const soft = L.words.map((w, i) => ({ w, k: k[i], i })).filter((x) => x.k < 1);
  if (soft.length) drawLiquid(ctx, L, cx, cy, m, soft);
  // sopra le macchie, il testo sfocato che le sostituisce (nitido dove passa il mouse)
  drawSprites(ctx, L, cx, cy, m, fade, hover);
}

function drawLiquid(ctx: CanvasRenderingContext2D, L: NameLayout, cx: number, cy: number, m: number, soft: { w: Word; k: number; i: number }[]) {
  // quelle ancora liquide: disegnate piccole e sfocate, poi una soglia sull'alfa le rende
  // macchie con i bordi netti che si fondono tra loro
  const kMin = Math.min(...soft.map((x) => x.k));
  const blur = L.fs * 0.2 * Math.pow(1 - kMin, 1.4) + L.fs * 0.012; // px CSS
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
    const grow = 1 + amt * 0.05;
    w2.save();
    const ox = (w.x + dx - bx) * q;
    const oy = (w.y + dy - by - L.fs * 0.37) * q;
    w2.translate(ox, oy);
    w2.scale(grow, grow * (1 + amt * 0.04));
    wordFont(w2, L.fs * q);
    w2.textAlign = w.align;
    put(w2, w.t, 0, L.fs * 0.37 * q, L.fs * q, spinOf(L, L.words.indexOf(w)));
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
  // bordi morbidi come il resto del testo, così il liquido non sembra "più a fuoco"
  const f = ctx as CanvasRenderingContext2D & { filter: string };
  if (canFilter) f.filter = `blur(${(L.fs * 0.008 * m).toFixed(2)}px)`;
  ctx.drawImage(work, cx + bx * m, cy + by * m, bw * m, bh * m);
  if (canFilter) f.filter = 'none';
}


// ——— il testo "fuori fuoco": ogni blocco preparato una volta, sfocato e nitido ———

type Sprite = { soft: HTMLCanvasElement; sharp: HTMLCanvasElement; x: number; y: number; w: number; h: number };
const sprites = new Map<string, Sprite[]>();

function spriteKey(L: NameLayout, m: number) {
  const fonts = document.fonts?.check?.(`700 20px ${DISPLAY}`) ? 1 : 0;
  return `${m.toFixed(3)}|${L.fs.toFixed(2)}|${L.words.map((w) => `${w.t}${w.x.toFixed(0)},${w.y.toFixed(0)}`).join(';')}|${fonts}`;
}

function getSprites(L: NameLayout, m: number) {
  const key = spriteKey(L, m);
  let list = sprites.get(key);
  if (list) return list;
  if (sprites.size > 3) sprites.clear();
  list = L.words.map((w) => {
    const b = bounds(L, w);
    const pad = L.fs * 0.3;
    const box = { x: b.x - pad, y: b.y - pad, w: b.w + pad * 2, h: b.h + pad * 2 };
    const make = (sharp: boolean) => {
      const c = document.createElement('canvas');
      c.width = Math.ceil(box.w * m);
      c.height = Math.ceil(box.h * m);
      const g = c.getContext('2d') as CanvasRenderingContext2D & { filter: string };
      // il blocco disegnato nel suo riquadro, l'asterisco dritto (gira quando lo si incolla)
      const glyph = (cc: CanvasRenderingContext2D, k: number) => {
        wordFont(cc, L.fs * k);
        cc.fillStyle = ACCENT;
        if (w.t === STAR) {
          cc.textAlign = 'center';
          put(cc, w.t, (box.w / 2) * k, (box.h / 2 + (CAP * L.fs) / 2) * k, L.fs * k);
        } else {
          cc.textAlign = w.align;
          put(cc, w.t, (w.x - box.x) * k, (w.y - box.y) * k, L.fs * k);
        }
      };
      // alone: piccolo, sfocato, riallargato sotto il testo
      const q = Math.min(0.5, m * 0.35);
      const hz = document.createElement('canvas');
      hz.width = Math.ceil(box.w * q);
      hz.height = Math.ceil(box.h * q);
      const hc = hz.getContext('2d') as CanvasRenderingContext2D & { filter: string };
      const r = L.fs * 0.045 * q;
      if (canFilter) {
        hc.filter = `blur(${r.toFixed(2)}px)`;
        glyph(hc, q);
        hc.filter = 'none';
      } else {
        glyph(hc, q);
        softenByScaling(hc, hz.width, hz.height, r);
      }
      g.globalAlpha = sharp ? 0.3 : 0.55;
      g.imageSmoothingEnabled = true;
      g.drawImage(hz, 0, 0, c.width, c.height);
      g.globalAlpha = 1;
      // nucleo: sfocato quanto basta per sembrare fuori fuoco, oppure nitido
      if (!sharp && canFilter) g.filter = `blur(${(L.fs * 0.009 * w.depth * m).toFixed(2)}px)`;
      glyph(g, m);
      if (canFilter) g.filter = 'none';
      return c;
    };
    return { soft: make(false), sharp: make(true), ...box };
  });
  sprites.set(key, list);
  return list;
}

function drawSprites(ctx: CanvasRenderingContext2D, L: NameLayout, cx: number, cy: number, m: number, alpha: number[], hover?: number[]) {
  if (!alpha.some((a) => a > 0)) return;
  const list = getSprites(L, m);
  ctx.imageSmoothingEnabled = true;
  L.words.forEach((w, i) => {
    const a = alpha[i];
    if (!a) return;
    const sp = list[i];
    const hv = hover?.[i] ?? 0;
    const blit = (img: HTMLCanvasElement, al: number) => {
      if (al <= 0.001) return;
      ctx.globalAlpha = al;
      if (w.t === STAR) {
        ctx.save();
        ctx.translate(cx + (sp.x + sp.w / 2) * m, cy + (sp.y + sp.h / 2) * m);
        ctx.rotate(spinOf(L, i));
        ctx.drawImage(img, (-sp.w / 2) * m, (-sp.h / 2) * m, sp.w * m, sp.h * m);
        ctx.restore();
      } else ctx.drawImage(img, cx + sp.x * m, cy + sp.y * m, sp.w * m, sp.h * m);
    };
    blit(sp.soft, a * (1 - hv));
    blit(sp.sharp, a * hv);
  });
  ctx.globalAlpha = 1;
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
