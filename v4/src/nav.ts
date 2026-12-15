// Navigazione della pagina: dal portatile in apertura alle sezioni del sito.
import { getLenis } from './effects';

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function goTo(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  const top = el.getBoundingClientRect().top + window.scrollY - 72;
  const l = getLenis();
  if (l) l.scrollTo(top, { duration: 1.6 });
  else window.scrollTo({ top, behavior: reduced() ? 'auto' : 'smooth' });
}

/** dallo schermo si entra nel sito */
export const enter = () => goTo('profilo');
export const toTop = () => {
  const l = getLenis();
  if (l) l.scrollTo(0, { duration: 1.6 });
  else window.scrollTo({ top: 0, behavior: reduced() ? 'auto' : 'smooth' });
};
