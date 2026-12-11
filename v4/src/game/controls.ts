// Scroll ↔ stato di gioco, e i comandi (joystick, pulsanti, tastiera, schermo).
import { SECTIONS } from '../content';
import { G, emit, newMemory } from './state';
import { sfx } from './audio';
import { cardAt, GRID } from './screens';
import { missionPress, missionTap } from './minigames';

export type Step = { section: number; page: number };

/** Blocchi di scroll: 0 = ingresso (la camera si avvicina), poi una pagina per blocco, poi l'uscita. */
export const STEPS: Step[] = [{ section: 0, page: 0 }];
SECTIONS.forEach((s, si) => s.pages.forEach((_, pi) => STEPS.push({ section: si, page: pi })));

let blocks: HTMLElement[] = [];
export const setBlocks = (els: HTMLElement[]) => (blocks = els);

export let stepIndex = 0;
const smooth = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));

export function readScroll() {
  if (!blocks.length) return;
  const y = window.scrollY;
  const vh = window.innerHeight;
  const top = (i: number) => blocks[i].offsetTop;
  G.intro = smooth(y / (top(1) || vh));
  const last = STEPS.length - 1;
  G.outro = smooth((y - top(last)) / vh);
  let i = 0;
  for (let k = 0; k <= last; k++) if (y + vh * 0.5 >= top(k)) i = k;
  if (i !== stepIndex) {
    const a = STEPS[stepIndex];
    const b = STEPS[i];
    stepIndex = i;
    const now = performance.now();
    if (a.section !== b.section) {
      G.switchAt = now;
      sfx.channel();
    } else if (a.page !== b.page) {
      G.pageAt = now;
      sfx.page();
    }
    G.section = b.section;
    G.page = b.page;
    emit();
  }
}

export function goToStep(i: number) {
  const n = blocks.length;
  const k = Math.max(0, Math.min(n - 1, i));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.scrollTo({ top: blocks[k].offsetTop, behavior: reduce ? 'auto' : 'smooth' });
}

export const goToSection = (s: number) => goToStep(STEPS.findIndex((st, i) => i > 0 && st.section === s));

function pressStick(dir: number) {
  G.press.stick = performance.now();
  G.press.stickDir = dir;
}

export function next() {
  pressStick(1);
  sfx.move();
  goToStep(stepIndex + 1);
}

export function prev() {
  pressStick(-1);
  sfx.move();
  if (G.outro > 0.5) return goToStep(STEPS.length - 1);
  goToStep(stepIndex - 1);
}

const inBonus = () => SECTIONS[G.section].id === 'bonus' && G.outro < 0.5;

export function moveCursor(d: number) {
  pressStick(d > 0 ? 1 : -1);
  sfx.move();
  G.cursor = (G.cursor + d + 8) % 8;
}

export function flip(i: number) {
  const m = G.memory;
  if (m.won) {
    G.memory = newMemory();
    G.cursor = 0;
    sfx.select();
    return emit();
  }
  const card = m.cards[i];
  if (m.lock || !card || card.open || card.done) return;
  G.cursor = i;
  card.open = true;
  sfx.flip();
  const open = m.cards.filter((c) => c.open && !c.done);
  if (open.length < 2) return emit();
  if (open[0].kind === open[1].kind) {
    open.forEach((c) => (c.done = true));
    m.last = { kind: open[0].kind, at: performance.now() };
    if (m.cards.every((c) => c.done)) {
      m.won = true;
      setTimeout(sfx.win, 200);
    } else sfx.match();
    emit();
  } else {
    m.lock = true;
    setTimeout(() => {
      open.forEach((c) => (c.open = false));
      m.lock = false;
      sfx.miss();
      emit();
    }, 750);
  }
}

/** Pulsante A: l'azione della schermata corrente. */
export function actionA() {
  G.press.a = performance.now();
  if (G.outro > 0.5) {
    sfx.coin();
    return goToStep(1);
  }
  const s = SECTIONS[G.section];
  if (s.id === 'bonus') return flip(G.cursor);
  if (s.id === 'progetti' && G.page > 0) {
    if (missionPress(G.page - 1) === 'next') next();
    return;
  }
  if (s.id === 'curriculum') {
    sfx.select();
    G.cv = true;
    return emit();
  }
  if (s.action?.href) {
    sfx.select();
    if (s.action.href.startsWith('mailto:')) window.location.href = s.action.href;
    else window.open(s.action.href, '_self');
    return;
  }
  if (s.id === 'start') sfx.coin();
  next();
}

/** Pulsante B: indietro. */
export function actionB() {
  G.press.b = performance.now();
  sfx.back();
  prev();
}

/** Tocco o clic sullo schermo, in coordinate logiche 320×240. */
export function tapScreen(lx: number, ly: number) {
  if (inBonus()) {
    const i = cardAt(lx, ly);
    if (i >= 0) return flip(i);
    if (G.memory.won) return flip(0);
    return;
  }
  if (SECTIONS[G.section].id === 'progetti' && G.page > 0 && G.outro < 0.5) {
    if (missionTap(G.page - 1, lx, ly) === 'next') next();
    return;
  }
  actionA();
}

export function onKey(e: KeyboardEvent) {
  if (e.target instanceof HTMLElement && e.target.closest('input,textarea,select')) return;
  if (e.metaKey || e.ctrlKey || e.altKey || G.cv) return;
  const bonus = inBonus();
  switch (e.key) {
    case 'ArrowRight':
      e.preventDefault();
      return bonus ? moveCursor(1) : next();
    case 'ArrowLeft':
      e.preventDefault();
      return bonus ? moveCursor(-1) : prev();
    case 'PageDown':
      e.preventDefault();
      return next();
    case 'PageUp':
      e.preventDefault();
      return prev();
    case 'ArrowDown':
      e.preventDefault();
      if (bonus) return G.cursor < GRID.cols ? moveCursor(GRID.cols) : undefined;
      return next();
    case 'ArrowUp':
      e.preventDefault();
      if (bonus) return G.cursor >= GRID.cols ? moveCursor(-GRID.cols) : undefined;
      return prev();
    case 'Enter':
    case 'a':
    case 'A':
      if (e.key === 'Enter' && e.target instanceof HTMLElement && e.target.closest('a,button')) return;
      e.preventDefault();
      return actionA();
    case 'Escape':
    case 'b':
    case 'B':
      return actionB();
  }
}
