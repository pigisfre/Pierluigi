// Stato dello scroll condiviso tra la pagina HTML e la scena 3D.
// La pagina è fatta di capitoli alti più schermi con un contenuto "sticky":
// per ciascuno calcoliamo ingresso, avanzamento e uscita (0..1).

type Rect = { top: number; height: number; steps: number; el: HTMLElement };

export const S = {
  y: 0,
  vh: 1,
  chapters: new Map<string, Rect>(),
  /** 0 luce fredda da studio (giostra, finale), 1 tramonto (capitoli) */
  heat: 0,
};

export type ChapterState = { enter: number; p: number; leave: number; step: number; n: number };

const clamp = (x: number) => Math.min(1, Math.max(0, x));

export function chapter(id: string): ChapterState {
  const r = S.chapters.get(id);
  if (!r) return { enter: 0, p: 0, leave: 0, step: 0, n: 1 };
  const pinStart = r.top;
  const pinEnd = r.top + r.height - S.vh;
  const enter = clamp((S.y - (pinStart - S.vh)) / S.vh);
  const p = clamp((S.y - pinStart) / Math.max(1, pinEnd - pinStart));
  const leave = clamp((S.y - pinEnd) / S.vh);
  const step = Math.min(r.steps - 1, Math.floor(p * r.steps));
  return { enter, p, leave, step, n: r.steps };
}

/** 0 in cima alla pagina, 1 quando l'apertura è uscita dallo schermo */
export const introOut = () => clamp(S.y / S.vh);

function measure() {
  S.vh = window.innerHeight;
  S.chapters.clear();
  document.querySelectorAll<HTMLElement>('[data-chapter]').forEach((el) => {
    const b = el.getBoundingClientRect();
    S.chapters.set(el.dataset.chapter!, {
      top: b.top + window.scrollY,
      height: b.height,
      steps: Number(el.dataset.steps ?? 1),
      el,
    });
  });
}

function update() {
  S.y = window.scrollY;
  let heat = 0;
  let mani = 0;
  const root = document.documentElement;
  for (const [id, r] of S.chapters) {
    const c = chapter(id);
    if (r.el.dataset.step !== String(c.step)) r.el.dataset.step = String(c.step);
    if (id === 'finale') continue;
    const active = c.enter * (1 - c.leave);
    heat = Math.max(heat, active);
    // ultimo passo = manifesto: scritta gigante dietro l'oggetto
    const t = Math.min(1, Math.max(0, (c.p * c.n - (c.n - 1)) / 0.6));
    const m = t * t * (3 - 2 * t) * (1 - c.leave);
    mani = Math.max(mani, m);
    const el = document.querySelector<HTMLElement>(`[data-manifesto="${id}"]`);
    if (el) {
      el.style.opacity = m.toFixed(3);
      el.style.transform = `translate(-50%, -50%) scale(${(0.9 + 0.1 * m + 0.04 * c.leave).toFixed(4)})`;
    }
  }
  S.heat = heat;
  root.style.setProperty('--heat', heat.toFixed(3));
  root.style.setProperty('--mani', mani.toFixed(3));
  root.style.setProperty('--fin', chapter('finale').enter.toFixed(3));
  root.style.setProperty('--intro', introOut().toFixed(3));
  root.toggleAttribute('data-past-intro', introOut() > 0.34);
}

export function initScroll() {
  const onResize = () => {
    measure();
    update();
  };
  onResize();
  // i font cambiano le altezze: rimisura quando sono pronti
  document.fonts?.ready.then(onResize);
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', onResize);
  return () => {
    window.removeEventListener('scroll', update);
    window.removeEventListener('resize', onResize);
  };
}

export function goTo(id: string) {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.getElementById(id)?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
}
