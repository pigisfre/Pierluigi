// Lo schermo del dispositivo in apertura. Lo stesso disegno esiste due volte: dipinto
// sullo schermo 3D (canvas) e come primo blocco della pagina (HTML). Quando la camera
// arriva a schermo intero i due coincidono, così il sito "esce" dallo schermo.
import { PROFILE } from './content';
import type { AsciiBox, AsciiFrame } from './ascii';

export type Device = 'laptop' | 'tablet';

/** proporzioni (larghezza / altezza) dello schermo di ciascun dispositivo */
export const ASPECT: Record<Device, number> = { laptop: 16 / 10, tablet: 3 / 4 };

/** schermo stretto (telefono in verticale): tablet in piedi; altrimenti un portatile */
export const deviceFor = (vw: number, vh: number): Device => (vw / vh < 1.15 ? 'tablet' : 'laptop');

export const INTRO_BG = '#151412';
const ACCENT = '#ff7a5c';
const INK = '#f3efe6';
const MUTED = '#a8a092';

export type IntroItem = { text: string; size: number; y: number; color: string; weight: number; italic?: boolean; track?: number };
export type IntroLayout = {
  /** riquadro del nome e del ruolo in ASCII: misure in px CSS, `top` dal centro della finestra */
  ascii: AsciiBox & { top: number };
  items: IntroItem[];
  line: { y: number; w: number };
};

export const MONO = '"JetBrains Mono", ui-monospace, monospace';
export const ASCII_INK = INK;
export const ASCII_ACCENT = ACCENT;

/** avanzamento del carattere monospazio, in px per px di corpo */
let advance = 0;
export function monoAdvance() {
  if (advance) return advance;
  const c = document.createElement('canvas').getContext('2d')!;
  c.font = `500 100px ${MONO}`;
  const w = c.measureText('M').width / 100;
  if (document.fonts.check(`500 16px ${MONO}`)) advance = w;
  return w || 0.6;
}

/** posizioni in px CSS, con l'origine al centro della finestra */
export function introLayout(vw: number, vh: number): IntroLayout {
  const narrow = vw < 640;
  const t = Math.round(Math.min(112, Math.max(40, narrow ? vw * 0.13 : Math.min(vw * 0.075, vh * 0.13))));
  const stack = Math.max(13, Math.round(t * 0.15));
  // il riquadro ASCII: largo quasi quanto la finestra, alto quanto serve al testo
  const res = narrow ? 0.4 : vw < 1100 ? 0.3 : 0.26;
  const w = Math.round(Math.min(vw * 0.94, 1500));
  const h = Math.round(Math.min(narrow ? w * 0.8 : w * 0.24, vh * 0.58));
  const total = h + t * 0.35 + t * 0.5 + stack;
  let y = -total / 2;
  const ascii = { w, h, res, narrow, top: y };
  y += h + t * 0.35;
  const line = { y, w: Math.min(vw * 0.5, t * 2.4) };
  y += t * 0.5;
  const items: IntroItem[] = [{ text: PROFILE.stack, size: stack, y: y + stack / 2, color: MUTED, weight: 500, track: 0.02 }];
  return { ascii, items, line };
}

/**
 * dipinge lo schermo del dispositivo. Il contenuto è centrato e misurato in modo che,
 * con lo schermo che copre la finestra, ogni scritta abbia le stesse misure dell'HTML.
 */
export function drawIntro(cv: HTMLCanvasElement, vw: number, vh: number, device: Device, dpr: number, frame?: AsciiFrame | null) {
  const s = ASPECT[device];
  const a = vw / vh;
  // lato dello schermo che combacia con la finestra quando la copre
  const ch = Math.round(Math.min(2400, (a < s ? vh : vw / s) * dpr));
  const cw = Math.round(ch * s);
  if (cv.width !== cw || cv.height !== ch) {
    cv.width = cw;
    cv.height = ch;
  }
  const m = a < s ? ch / vh : cw / vw; // px del canvas per px CSS
  const ctx = cv.getContext('2d')!;
  ctx.fillStyle = INTRO_BG;
  ctx.fillRect(0, 0, cw, ch);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const cx = cw / 2;
  const cy = ch / 2;
  const { ascii, items, line } = introLayout(vw, vh);
  for (const it of items) {
    ctx.font = `${it.italic ? 'italic ' : ''}${it.weight} ${it.size * m}px Archivo`;
    (ctx as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = `${(it.track ?? 0) * it.size * m}px`;
    ctx.fillStyle = it.color;
    // in CSS (line-height 1) il testo sta un filo più in basso del "middle" del canvas
    ctx.fillText(it.text, cx, cy + (it.y + it.size * 0.04) * m);
  }
  ctx.fillStyle = 'rgba(243, 239, 230, 0.2)';
  ctx.fillRect(cx - (line.w / 2) * m, cy + line.y * m, line.w * m, Math.max(1, m));
  if (!frame || !frame.lines.length) return;
  // il nome e il ruolo in ASCII, cella per cella come nell'HTML
  (ctx as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = '0px';
  const fs = frame.cw / monoAdvance();
  ctx.font = `500 ${fs * m}px ${MONO}`;
  ctx.textAlign = 'left';
  const cols = frame.lines[0].length;
  const x0 = cx - (cols * frame.cw * m) / 2;
  const top = cy + ascii.top * m;
  frame.lines.forEach((l, r) => {
    ctx.fillStyle = r < frame.split ? INK : ACCENT;
    ctx.fillText(l, x0, top + (r + 0.5) * frame.rh * m + fs * 0.04 * m);
  });
}
