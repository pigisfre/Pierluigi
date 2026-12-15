// Apertura fotorealistica: una sequenza di fotogrammi resi in Blender (portatile generico su
// una scrivania vera) che scorre con lo scroll. Sopra lo schermo reso c'è il canvas vivo
// dell'intro, deformato con un'omografia sugli angoli dello schermo di ogni fotogramma
// (gli angoli li salva lo script di Blender).
// Nell'ultimo tratto la scena ingrandisce lo schermo fino a coprire la finestra: lì il
// canvas coincide con il primo blocco HTML della pagina.
import { useEffect, useRef, useState } from 'react';
import { G } from './state';
import { enter } from './nav';
import { drawIntro } from './intro';

type Pt = [number, number];
type Seq = { w: number; h: number; frames: Pt[][] };

const N = 64;
/** quota dello scroll d'apertura dedicata ai fotogrammi; il resto è l'ingresso nello schermo */
const P1 = 0.78;
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const clamp = (v: number) => Math.min(1, Math.max(0, v));

/** matrice CSS che porta il rettangolo (0,0)-(w,h) sui quattro punti dati (alto-sx, alto-dx, basso-dx, basso-sx) */
function homography(w: number, h: number, q: Pt[]) {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q;
  // quadrato unitario → quadrilatero (Heckbert)
  const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3;
  const dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3;
  const den = dx1 * dy2 - dx2 * dy1;
  const g = (dx3 * dy2 - dx2 * dy3) / den;
  const hh = (dx1 * dy3 - dx3 * dy1) / den;
  const a = x1 - x0 + g * x1, b = x3 - x0 + hh * x3, c = x0;
  const d = y1 - y0 + g * y1, e = y3 - y0 + hh * y3, f = y0;
  // prima il rettangolo diventa il quadrato unitario
  const A = a / w, B = b / h, D = d / w, E = e / h, Gx = g / w, H = hh / h;
  return `matrix3d(${A},${D},0,${Gx},${B},${E},0,${H},0,0,1,0,${c},${f},0,1)`;
}

const url = (p: string) => `${import.meta.env.BASE_URL}frames/${p}`;

/** ordine di caricamento: prima pochi fotogrammi sparsi, poi si riempiono i buchi */
function loadOrder(save: boolean) {
  const out: number[] = [];
  const seen = new Set<number>();
  for (const step of save ? [16, 8, 4] : [16, 8, 4, 2, 1]) {
    for (let i = 0; i < N; i += step) if (!seen.has(i)) (seen.add(i), out.push(i));
  }
  if (!seen.has(N - 1)) out.push(N - 1);
  return out;
}

export default function RenderStage({ vp, onFail }: { vp: { w: number; h: number }; onFail: () => void }) {
  const orient = vp.w / vp.h >= 0.9 ? 'land' : 'port';
  const [seq, setSeq] = useState<Seq | null>(null);
  const world = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLCanvasElement>(null);
  const screen = useRef<HTMLCanvasElement>(null);
  const imgs = useRef<(HTMLImageElement | null)[]>([]);
  const repaint = useRef<() => void>(() => {});

  // dati della sequenza e fotogrammi
  useEffect(() => {
    let live = true;
    setSeq(null);
    imgs.current = new Array(N).fill(null);
    fetch(url(`${orient}/corners.json`))
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((d: Seq) => {
        if (!live) return;
        setSeq(d);
        const save = !!(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
        const order = loadOrder(save);
        let k = 0;
        let fails = 0;
        // due richieste alla volta, nell'ordine scelto
        const next = () => {
          if (!live || k >= order.length) return;
          const i = order[k++];
          const im = new Image();
          im.decoding = 'async';
          im.onload = () => {
            if (!live) return;
            imgs.current[i] = im;
            repaint.current();
            next();
          };
          im.onerror = () => {
            if (++fails > 4 && imgs.current.every((x) => !x)) onFail();
            else next();
          };
          im.src = url(`${orient}/${String(i).padStart(3, '0')}.webp`);
        };
        next();
        next();
      })
      .catch(() => live && onFail());
    return () => {
      live = false;
    };
  }, [orient]);

  // canvas vivo sullo schermo
  useEffect(() => {
    let live = true;
    const draw = () => live && screen.current && drawIntro(screen.current, vp.w, vp.h, 'laptop', Math.min(2, devicePixelRatio || 1));
    draw();
    Promise.all([document.fonts.load('800 32px Archivo'), document.fonts.load('italic 700 32px Archivo'), document.fonts.load('500 16px Archivo')]).then(draw, draw);
    return () => {
      live = false;
    };
  }, [vp.w, vp.h, seq]);

  // scroll → fotogramma, omografia, ingrandimento finale
  useEffect(() => {
    if (!seq) return;
    const fc = frame.current!;
    const wl = world.current!;
    const sc = screen.current!;
    fc.width = seq.w;
    fc.height = seq.h;
    const ctx = fc.getContext('2d')!;
    const s = Math.max(vp.w / seq.w, vp.h / seq.h);
    const ww = seq.w * s;
    const wh = seq.h * s;
    const ox = (vp.w - ww) / 2;
    const oy = (vp.h - wh) / 2;
    wl.style.width = `${ww}px`;
    wl.style.height = `${wh}px`;
    wl.style.left = `${ox}px`;
    wl.style.top = `${oy}px`;
    wl.style.transformOrigin = `${vp.w / 2 - ox}px ${vp.h / 2 - oy}px`;
    // misure dello schermo a tutto campo (come in drawIntro)
    const a = vp.w / vp.h;
    const W0 = a < 1.6 ? vp.h * 1.6 : vp.w;
    const H0 = W0 / 1.6;
    sc.style.width = `${W0}px`;
    sc.style.height = `${H0}px`;
    const last = seq.frames[N - 1];
    const kEnd = Math.max(vp.w / ((last[1][0] - last[0][0]) * ww), vp.h / ((last[3][1] - last[0][1]) * wh));
    let drawn = '';
    let raf = 0;

    const nearest = (i: number, dir: 1 | -1) => {
      for (let j = i; j >= 0 && j < N; j += dir) if (imgs.current[j]) return j;
      return -1;
    };
    const paint = () => {
      raf = 0;
      const hero = document.querySelector<HTMLElement>('.hero-wrap');
      const span = Math.max(1, (hero?.offsetHeight ?? innerHeight * 2.7) - innerHeight);
      const x = clamp(scrollY / span);
      const t = clamp(x / P1) * (N - 1);
      let i0 = nearest(Math.floor(t), -1);
      let i1 = nearest(Math.ceil(t), 1);
      if (i0 < 0) i0 = i1;
      if (i1 < 0) i1 = i0;
      // senza fotogrammi si usa la posizione teorica; altrimenti gli angoli seguono ciò che si vede
      let f0 = Math.floor(t);
      let f1 = Math.min(N - 1, f0 + 1);
      let m = t - f0;
      if (i0 >= 0) {
        const mix = i1 > i0 ? clamp((t - i0) / (i1 - i0)) : 0;
        const key = `${i0}:${i1}:${mix.toFixed(2)}`;
        if (key !== drawn) {
          drawn = key;
          ctx.globalAlpha = 1;
          ctx.drawImage(imgs.current[i0]!, 0, 0);
          if (mix > 0.01) {
            ctx.globalAlpha = mix;
            ctx.drawImage(imgs.current[i1]!, 0, 0);
          }
        }
        if (i1 - i0 > 1 || i0 !== Math.floor(t)) [f0, f1, m] = [i0, i1, mix];
      }
      const q = seq.frames[f0].map((p, k) => [
        (p[0] + (seq.frames[f1][k][0] - p[0]) * m) * ww,
        (p[1] + (seq.frames[f1][k][1] - p[1]) * m) * wh,
      ]) as Pt[];
      sc.style.transform = homography(W0, H0, q);
      const e2 = ease(clamp((x - P1) / (1 - P1)));
      wl.style.transform = e2 > 0 ? `scale(${Math.pow(kEnd, e2)})` : '';
      // da lontano il vetro lascia trasparire un filo di riflesso; a tutto campo lo schermo è pieno
      sc.style.opacity = String(0.9 + 0.1 * e2);
      G.intro = x * x * (3 - 2 * x);
    };
    const req = () => {
      if (!raf) raf = requestAnimationFrame(paint);
    };
    repaint.current = () => {
      drawn = '';
      req();
    };
    paint();
    addEventListener('scroll', req, { passive: true });
    return () => {
      removeEventListener('scroll', req);
      cancelAnimationFrame(raf);
      repaint.current = () => {};
    };
  }, [seq, vp.w, vp.h]);

  return (
    <div className="rs">
      <div className="rs-world" ref={world}>
        <canvas className="rs-frame" ref={frame} />
        <canvas className="rs-screen" ref={screen} onClick={enter} />
      </div>
    </div>
  );
}
