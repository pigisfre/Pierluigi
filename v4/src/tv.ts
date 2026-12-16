// L'accensione della TV: la manopola (o il primo scroll) la accende; lo schermo fa
// l'effetto dei vecchi tubi catodici e poi, se si è girata la manopola, si entra nello schermo.
import { G } from './state';
import { scrollToY } from './nav';
import { knob, powerUp, unlock } from './sound';

/** fin dove si scorre: lo schermo copre esattamente la finestra (fine dell'apertura) */
function zoomIn(duration = 2.8) {
  const hero = document.getElementById('top');
  if (hero) scrollToY(Math.max(0, hero.offsetHeight - innerHeight), duration);
}

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const subs = new Set<() => void>();
let started = false;

/** chi deve ridipingere mentre la TV si accende */
export function onPower(cb: () => void) {
  subs.add(cb);
  return () => void subs.delete(cb);
}

export const isOn = () => started;

/** quando le macchie iniziano a diventare scritta, e quanto ci mettono */
// abbastanza lunga da vedersi ancora mentre lo schermo arriva a tutta finestra
const MELT = 3400;
let meltAt = Infinity;
/** 0 = macchie liquide, 1 = nome solido */
export const melt = (now = performance.now()) => Math.min(1, Math.max(0, (now - meltAt) / MELT));

export function powerOn(thenEnter: boolean) {
  // con la manopola si sente lo scatto; con lo scroll solo il tubo, se l'audio è già sbloccato
  if (thenEnter) {
    unlock();
    knob();
  }
  if (started) {
    if (thenEnter && scrollY < 4) zoomIn();
    return;
  }
  started = true;
  powerUp();
  document.documentElement.classList.add('tv-starting');
  const done = () => {
    G.power = 1;
    subs.forEach((f) => f());
    document.documentElement.classList.add('tv-on');
  };
  if (reduced()) {
    meltAt = -Infinity;
    done();
    if (thenEnter) zoomIn(0);
    return;
  }
  const t0 = performance.now();
  const DUR = 1300;
  // il nome compare liquido col lampo e si solidifica mentre lo statico si dirada
  meltAt = t0 + DUR * 0.5;
  let finished = false;
  const step = (now: number) => {
    G.power = Math.min(1, (now - t0) / DUR);
    if (G.power >= 1 && !finished) {
      finished = true;
      done();
    } else subs.forEach((f) => f());
    if (G.power < 1 || melt(now) < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
  // si entra quando l'immagine si è stabilizzata
  if (thenEnter) setTimeout(() => scrollY < 4 && zoomIn(), DUR * 0.8);
}
