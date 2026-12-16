// Navigazione della pagina: dalla TV in apertura alle sezioni del sito.
import { getLenis } from './effects';

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function goTo(id: string, duration = 1.6) {
  const el = document.getElementById(id);
  if (!el) return;
  scrollToY(el.getBoundingClientRect().top + window.scrollY - 72, duration);
}

export function scrollToY(top: number, duration = 1.6) {
  const l = getLenis();
  if (l) l.scrollTo(top, { duration });
  else if (reduced()) window.scrollTo({ top });
  else glide(top, duration);
}

/** senza Lenis (schermi touch): uno scorrimento lento e morbido, uguale per tutti i browser */
function glide(to: number, duration: number) {
  const from = scrollY;
  const t0 = performance.now();
  const ms = duration * 1000;
  const stop = () => (cancelled = true);
  let cancelled = false;
  addEventListener('touchstart', stop, { once: true, passive: true });
  addEventListener('wheel', stop, { once: true, passive: true });
  const step = (now: number) => {
    if (cancelled) return;
    const k = Math.min(1, (now - t0) / ms);
    const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
    window.scrollTo(0, from + (to - from) * e);
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/** dallo schermo si entra nel sito */
export const enter = () => goTo('profilo');
export const toTop = () => {
  const l = getLenis();
  if (l) l.scrollTo(0, { duration: 1.6 });
  else window.scrollTo({ top: 0, behavior: reduced() ? 'auto' : 'smooth' });
};
