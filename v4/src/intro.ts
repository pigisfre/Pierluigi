// Lo schermo del dispositivo in apertura. Lo stesso disegno esiste due volte: dipinto
// sullo schermo 3D (canvas) e come primo blocco della pagina (HTML). Quando la camera
// arriva a schermo intero i due coincidono, così il sito "esce" dallo schermo.

export type Device = 'laptop' | 'tablet';

/** proporzioni (larghezza / altezza) dello schermo di ciascun dispositivo */
export const ASPECT: Record<Device, number> = { laptop: 16 / 10, tablet: 3 / 4 };

/** schermo stretto (telefono in verticale): tablet in piedi; altrimenti un portatile */
export const deviceFor = (vw: number, vh: number): Device => (vw / vh < 1.15 ? 'tablet' : 'laptop');

export const INTRO_BG = '#151412';
const ACCENT = '#ff6a4a';
const INK = '#f3efe6';
const MUTED = '#a39a8c';

export type IntroItem = { text: string; size: number; y: number; color: string; bold?: boolean };
export type IntroLayout = { items: IntroItem[]; line: { y: number; w: number } };

/** posizioni in px CSS, con l'origine al centro della finestra */
export function introLayout(vw: number, vh: number): IntroLayout {
  const t = Math.round(Math.min(96, Math.max(30, vw * 0.075, Math.min(vh * 0.1, vw * 0.11))));
  const game = Math.round(t * 0.42);
  const hint = Math.max(12, Math.round(t * 0.17));
  const total = t + t * 0.3 + game + t * 0.55 + t * 0.55 + hint;
  let y = -total / 2;
  const items: IntroItem[] = [];
  items.push({ text: 'FULL STACK', size: t, y: y + t / 2, color: ACCENT, bold: true });
  y += t + t * 0.3;
  items.push({ text: 'GAME', size: game, y: y + game / 2, color: INK, bold: true });
  y += game + t * 0.55;
  const line = { y, w: Math.min(vw * 0.6, t * 3) };
  y += t * 0.55;
  items.push({ text: 'SCORRI PER GIOCARE', size: hint, y: y + hint / 2, color: MUTED });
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
    ctx.font = `${it.bold ? 700 : 400} ${it.size * m}px Silkscreen`;
    ctx.fillStyle = it.color;
    // Silkscreen in CSS (line-height 1) sta un filo più in basso del "middle" del canvas
    ctx.fillText(it.text, cx, cy + (it.y + it.size * 0.085) * m);
  }
  ctx.fillStyle = 'rgba(243, 239, 230, 0.18)';
  ctx.fillRect(cx - (line.w / 2) * m, cy + line.y * m, line.w * m, Math.max(1, m));
}
