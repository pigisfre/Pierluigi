// Navigazione della pagina: dal portatile in apertura alle sezioni del sito.
const smooth = () => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth') as ScrollBehavior;

export function goTo(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 72, behavior: smooth() });
}

/** dallo schermo si entra nel sito */
export const enter = () => goTo('profilo');
export const toTop = () => window.scrollTo({ top: 0, behavior: smooth() });
