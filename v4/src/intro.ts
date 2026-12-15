// Lo schermo del dispositivo in apertura. Lo stesso disegno esiste due volte: dipinto
// sullo schermo 3D (canvas) e come primo blocco della pagina (HTML). Quando la camera
// arriva a schermo intero i due coincidono, così il sito "esce" dallo schermo.
import { PROFILE } from './content';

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
export type IntroLayout = { items: IntroItem[]; line: { y: number; w: number } };

/** posizioni in px CSS, con l'origine al centro della finestra */
export function introLayout(vw: number, vh: number): IntroLayout {
  const narrow = vw < 640;
  const t = Math.round(Math.min(112, Math.max(40, narrow ? vw * 0.13 : Math.min(vw * 0.075, vh * 0.13))));
  const role = Math.round(t * 0.34);
  const stack = Math.max(13, Math.round(t * 0.15));
  const name = narrow ? PROFILE.name.split(' ') : [PROFILE.name];
  const lh = t * 0.98;
  const total = lh * name.length + t * 0.32 + role + t * 0.5 + t * 0.5 + stack;
  let y = -total / 2;
  const items: IntroItem[] = [];
  for (const n of name) {
    items.push({ text: n, size: t, y: y + lh / 2, color: INK, weight: 800, track: -0.03 });
    y += lh;
  }
  y += t * 0.32;
  items.push({ text: PROFILE.role, size: role, y: y + role / 2, color: ACCENT, weight: 700, italic: true });
  y += role + t * 0.5;
  const line = { y, w: Math.min(vw * 0.5, t * 2.4) };
  y += t * 0.5;
  items.push({ text: PROFILE.stack, size: stack, y: y + stack / 2, color: MUTED, weight: 500, track: 0.02 });
  return { items, line };
}

/**
 * dipinge lo schermo del dispositivo. Il contenuto è centrato e misurato in modo che,
 * con lo schermo che copre la finestra, ogni scritta abbia le stesse misure dell'HTML.
 */
export function drawIntro(cv: HTMLCanvasElement, vw: number, vh: number, device: Device, dpr: number) {
  const s = ASPECT[device];
  const a = vw / vh;
  // lato dello schermo che combacia con la finestra quando la copre
  const ch = Math.round(Math.min(2400, (a < s ? vh : vw / s) * dpr));
  const cw = Math.round(ch * s);
  cv.width = cw;
  cv.height = ch;
  const m = a < s ? ch / vh : cw / vw; // px del canvas per px CSS
  const ctx = cv.getContext('2d')!;
  ctx.fillStyle = INTRO_BG;
  ctx.fillRect(0, 0, cw, ch);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const cx = cw / 2;
  const cy = ch / 2;
  const { items, line } = introLayout(vw, vh);
  for (const it of items) {
    ctx.font = `${it.italic ? 'italic ' : ''}${it.weight} ${it.size * m}px Archivo`;
    (ctx as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = `${(it.track ?? 0) * it.size * m}px`;
    ctx.fillStyle = it.color;
    // in CSS (line-height 1) il testo sta un filo più in basso del "middle" del canvas
    ctx.fillText(it.text, cx, cy + (it.y + it.size * 0.04) * m);
  }
  ctx.fillStyle = 'rgba(243, 239, 230, 0.2)';
  ctx.fillRect(cx - (line.w / 2) * m, cy + line.y * m, line.w * m, Math.max(1, m));
}
