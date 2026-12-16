// Effetti della pagina principale: scorrimento morbido, titoli che salgono, schemi che si
// costruiscono mentre il progetto resta fermo, "cambio canale" tra le sezioni.
// Con "riduci movimento" non parte niente: la pagina resta tutta visibile e ferma.
import Lenis from 'lenis';
import { staticBurst } from './sound';

let lenis: Lenis | null = null;
export const getLenis = () => lenis;

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const NAV_OFFSET = 72;

// ——— cambio canale: un lampo di statico, come quando si gira la manopola ———

let staticEl: HTMLCanvasElement | null = null;
let staticRaf = 0;
let quietUntil = 0;

function staticLayer() {
  if (staticEl) return staticEl;
  staticEl = document.createElement('canvas');
  staticEl.className = 'static';
  staticEl.setAttribute('aria-hidden', 'true');
  document.body.appendChild(staticEl);
  return staticEl;
}

/** statico per `ms` millisecondi, con intensità massima `peak` (0..1) */
export function channel(ms = 380, peak = 0.9) {
  if (peak > 0.5) staticBurst(ms / 1000, 0.14 * peak);
  if (reduced()) return;
  const cv = staticLayer();
  // risoluzione bassa: la grana grossa di un televisore
  const w = (cv.width = Math.ceil(innerWidth / 3));
  const h = (cv.height = Math.ceil(innerHeight / 3));
  const ctx = cv.getContext('2d')!;
  const img = ctx.createImageData(w, h);
  const t0 = performance.now();
  cancelAnimationFrame(staticRaf);
  const tick = (now: number) => {
    const k = (now - t0) / ms;
    if (k >= 1) {
      cv.style.opacity = '0';
      return;
    }
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const v = (Math.random() * 255) | 0;
      d[i] = v;
      d[i + 1] = v * 0.96;
      d[i + 2] = v * 0.9;
      d[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    // qualche riga strappata e più chiara
    for (let r = 0; r < 3; r++) {
      const y = Math.random() * h;
      ctx.fillStyle = `rgba(255, 240, 225, ${0.25 + Math.random() * 0.3})`;
      ctx.fillRect(0, y, w, 1 + Math.random() * 3);
    }
    // sale in fretta, scende più piano
    const env = k < 0.3 ? k / 0.3 : 1 - (k - 0.3) / 0.7;
    cv.style.opacity = String(peak * env);
    staticRaf = requestAnimationFrame(tick);
  };
  staticRaf = requestAnimationFrame(tick);
}

/** dal menu: statico, salto alla sezione a metà lampo */
export function tune(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  quietUntil = performance.now() + 900;
  if (reduced()) {
    scrollTo({ top: el.getBoundingClientRect().top + scrollY - NAV_OFFSET });
    return;
  }
  channel(420, 0.92);
  setTimeout(() => {
    if (lenis) lenis.scrollTo(el, { offset: -NAV_OFFSET, immediate: true, force: true });
    else scrollTo({ top: el.getBoundingClientRect().top + scrollY - NAV_OFFSET });
  }, 150);
}

// ——— titoli e blocchi che salgono ———

const REVEAL = [
  '.statement',
  '.facts > div',
  '.tl-title',
  '.shelf-label',
  '.shelf-items > li',
  '.project-text > *',
  '.cv-head',
  '.cv > h4',
  '.cv-item',
  '.cv-grid > div',
  '.cv-line',
  '#contatti .lead',
  '.mail',
  '.cta',
  '.sec-main > .btn',
].join(',');
const MASK = '.statement, .project-text h3';

function initReveal(root: HTMLElement) {
  const els = [...root.querySelectorAll<HTMLElement>(REVEAL)];
  for (const el of els) {
    el.classList.add('rv');
    if (el.matches(MASK)) el.classList.add('rv-mask');
    // sfalsati tra fratelli
    const sibs = [...(el.parentElement?.children ?? [])].filter((c) => c.matches(REVEAL));
    el.style.setProperty('--rv-d', `${Math.min(5, sibs.indexOf(el)) * 70}ms`);
  }
  // "Lavoriamo insieme?" parola per parola
  for (const w of root.querySelectorAll<HTMLElement>('.big .w')) w.classList.add('rv', 'rv-mask');
  // un elemento ritagliato del tutto non risulta mai visibile: per quelli si osserva il genitore
  const watch = new Map<Element, HTMLElement[]>();
  for (const el of root.querySelectorAll<HTMLElement>('.rv')) {
    const t = el.classList.contains('rv-mask') ? el.parentElement! : el;
    watch.set(t, [...(watch.get(t) ?? []), el]);
  }
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        for (const el of watch.get(e.target) ?? []) el.classList.add('in');
        io.unobserve(e.target);
      }
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0 },
  );
  for (const t of watch.keys()) io.observe(t);
  return () => io.disconnect();
}

// ——— progetti: lo schema si costruisce mentre il progetto resta fermo ———

function initProjects(root: HTMLElement) {
  const wide = matchMedia('(min-width: 901px) and (min-aspect-ratio: 23/20)');
  const items = [...root.querySelectorAll<HTMLElement>('.project')].map((art) => {
    const pin = art.querySelector<HTMLElement>('.project-pin')!;
    const fig = art.querySelector<HTMLElement>('.flow')!;
    const steps: HTMLElement[] = [...fig.querySelectorAll<HTMLElement>('.flow-row > li'), ...fig.querySelectorAll<HTMLElement>('.flow-note, figcaption')];
    steps.forEach((s, i) => {
      s.classList.add('fs');
      s.querySelectorAll<HTMLElement>('.flow-node').forEach((n, j) => n.style.setProperty('--fs-d', `${j * 90}ms`));
      s.dataset.s = String(i);
    });
    return { art, pin, fig, steps };
  });
  const size = () => {
    for (const it of items) {
      it.art.classList.toggle('pinned', wide.matches);
      // tanto scroll in più quanto serve per costruire lo schema
      it.art.style.height = wide.matches ? `${it.pin.offsetHeight + innerHeight * 0.75}px` : '';
      // fermo al centro della finestra, sotto la barra in alto
      it.pin.style.top = wide.matches ? `${Math.max(80, (innerHeight - it.pin.offsetHeight) / 2 + 24)}px` : '';
    }
  };
  const upd = () => {
    for (const it of items) {
      let p: number;
      if (wide.matches) {
        const r = it.art.getBoundingClientRect();
        const top = parseFloat(getComputedStyle(it.pin).top) || 0;
        p = clamp((top - r.top) / Math.max(1, r.height - it.pin.offsetHeight));
      } else {
        const r = it.fig.getBoundingClientRect();
        p = clamp((innerHeight * 0.92 - r.top) / (r.height + innerHeight * 0.25));
      }
      const n = it.steps.length;
      it.steps.forEach((s, i) => s.classList.toggle('on', p * (n + 0.6) > i + 0.3));
    }
  };
  size();
  upd();
  const onResize = () => (size(), upd());
  addEventListener('scroll', upd, { passive: true });
  addEventListener('resize', onResize);
  wide.addEventListener('change', onResize);
  return () => {
    removeEventListener('scroll', upd);
    removeEventListener('resize', onResize);
    wide.removeEventListener('change', onResize);
    for (const it of items) (it.art.classList.remove('pinned'), (it.art.style.height = ''), (it.pin.style.top = ''));
  };
}

// ——— un filo di statico quando si passa da una sezione all'altra; il titolo finale cresce ———

function initSections(root: HTMLElement) {
  const secs = [...root.querySelectorAll<HTMLElement>('.sec')];
  const big = root.querySelector<HTMLElement>('.big');
  const contact = root.querySelector<HTMLElement>('#contatti');
  let cur = '';
  const upd = () => {
    const line = innerHeight * 0.45;
    let id = '';
    for (const s of secs) if (s.getBoundingClientRect().top < line) id = s.id;
    if (id !== cur) {
      if (cur && id && performance.now() > quietUntil) channel(170, 0.22);
      cur = id;
    }
    if (big && contact) {
      const t = contact.getBoundingClientRect().top;
      const g = clamp((innerHeight - t) / (innerHeight * 0.7));
      big.style.setProperty('--grow', (0.84 + 0.16 * (1 - Math.pow(1 - g, 3))).toFixed(4));
    }
  };
  upd();
  addEventListener('scroll', upd, { passive: true });
  return () => removeEventListener('scroll', upd);
}

// ——— il percorso: la linea si riempie scendendo, ogni tappa si accende e il disegnino si "sintonizza" ———

const NOISE = '#%@*+=-:.';

function scramble(el: HTMLElement) {
  const final = el.dataset.art ?? el.textContent ?? '';
  el.dataset.art = final;
  const t0 = performance.now();
  const step = (now: number) => {
    const k = Math.min(1, (now - t0) / 650);
    let out = '';
    for (let i = 0; i < final.length; i++) {
      const c = final[i];
      out += c === ' ' || c === '\n' || Math.random() < k * 1.15 ? c : NOISE[(Math.random() * NOISE.length) | 0];
    }
    el.textContent = k < 1 ? out : final;
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function initTimeline(root: HTMLElement, live: boolean) {
  const tl = root.querySelector<HTMLElement>('.tl');
  const view = tl?.querySelector<HTMLElement>('.tl-view');
  const track = tl?.querySelector<HTMLElement>('.tl-track');
  if (!tl || !view || !track) return () => {};
  const items = [...track.querySelectorAll<HTMLElement>('.tl-item')];
  const dots = items.map((it) => it.querySelector<HTMLElement>('.tl-dot')!);
  let dist = 0;
  let run = 0;
  let xs: number[] = [];
  const pin = tl.querySelector<HTMLElement>('.tl-pin')!;
  let pinTop = 0;
  const measure = () => {
    xs = dots.map((d, i) => items[i].offsetLeft + d.offsetLeft + d.offsetWidth / 2);
    track.style.setProperty('--tl-len', `${xs[xs.length - 1]}px`);
    const cs = getComputedStyle(view);
    const inner = view.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    dist = Math.max(0, track.scrollWidth - inner);
    // anche se la striscia sta quasi tutta in vista, resta ferma per un tratto mentre la linea si riempie
    run = Math.max(dist, innerHeight * 0.9);
    if (!live) return;
    pinTop = Math.max(NAV_OFFSET, (innerHeight - pin.offsetHeight) / 2);
    pin.style.top = `${pinTop}px`;
    tl.style.height = `${pin.offsetHeight + run}px`;
  };
  if (!live) {
    measure();
    addEventListener('resize', measure);
    return () => removeEventListener('resize', measure);
  }
  tl.classList.add('live');
  measure();
  const upd = () => {
    const p = clamp((pinTop - tl.getBoundingClientRect().top) / run);
    track.style.transform = `translate3d(${-(p * dist).toFixed(1)}px,0,0)`;
    track.style.setProperty('--tl', p.toFixed(4));
    const end = xs[xs.length - 1];
    items.forEach((it, i) => {
      const on = p >= xs[i] / end - 0.03;
      if (on && !it.classList.contains('on')) {
        it.classList.add('on');
        scramble(it.querySelector<HTMLElement>('.tl-art')!);
      } else if (!on) it.classList.remove('on');
    });
  };
  const onResize = () => (measure(), upd());
  upd();
  addEventListener('scroll', upd, { passive: true });
  addEventListener('resize', onResize);
  return () => {
    removeEventListener('scroll', upd);
    removeEventListener('resize', onResize);
    tl.classList.remove('live');
    tl.style.height = '';
    pin.style.top = '';
    track.style.transform = '';
  };
}

// ——— i nomi delle sezioni: parole giganti sul lato, misurate per riempire l'altezza; liquide all'arrivo ———

const narrowQ = matchMedia('(max-width: 900px), (max-aspect-ratio: 23/20)');

function initSideWords(root: HTMLElement, live: boolean) {
  const secs = [...root.querySelectorAll<HTMLElement>('.sec')]
    .map((sec) => ({ sec, word: sec.querySelector<HTMLElement>('.side-word'), blur: sec.querySelector('.liq-defs feGaussianBlur') }))
    .filter((x): x is { sec: HTMLElement; word: HTMLElement; blur: SVGFEGaussianBlurElement } => !!x.word && !!x.blur);
  const measure = () => {
    const narrow = narrowQ.matches;
    for (const { sec, word } of secs) {
      word.style.setProperty('--sw-fs', '100px');
      const r = word.getBoundingClientRect();
      if (narrow) {
        const w = sec.querySelector<HTMLElement>('.sec-main')?.clientWidth ?? sec.clientWidth;
        word.style.setProperty('--sw-fs', `${Math.min(140, (100 * w) / r.width).toFixed(1)}px`);
        continue;
      }
      const col = word.parentElement!.clientWidth;
      // non più lunga della sua colonna, così in fondo alla pagina non finisce sotto la barra in alto
      const col0 = word.parentElement!;
      let target = Math.min(innerHeight * 0.74, col0.clientHeight * 0.96);
      // l'ultima sezione: a fine pagina la colonna sale, la parola deve starci sotto la barra
      const below = document.documentElement.scrollHeight - (col0.getBoundingClientRect().bottom + scrollY);
      if (below < innerHeight) target = Math.min(target, innerHeight - below - NAV_OFFSET - 16);
      const fs = Math.min((100 * target) / r.height, (100 * col) / Math.max(1, r.width));
      word.style.setProperty('--sw-fs', `${fs.toFixed(1)}px`);
      const h = (r.height * fs) / 100;
      word.style.setProperty('--sw-top', `${Math.max(NAV_OFFSET + 8, (innerHeight - h) / 2).toFixed(0)}px`);
    }
  };
  measure();
  const onResize = () => (measure(), live && upd());
  addEventListener('resize', onResize);
  narrowQ.addEventListener('change', onResize);
  const big = root.querySelector<HTMLElement>('.big');
  // l'effetto segue quanta parte della parola si vede davvero: arriva sciolta, si solidifica
  // solo quando è tutta in vista (più un piccolo tratto), e si scioglie di nuovo tornando su
  const melt = (el: HTMLElement, sec: HTMLElement, blur: SVGFEGaussianBlurElement, disp: SVGFEDisplacementMapElement | null) => {
    const r = el.getBoundingClientRect();
    const h = Math.min(r.height, innerHeight);
    const e = clamp((innerHeight - r.top - h * 0.15) / (h * 0.75 + innerHeight * 0.25));
    const k = Math.pow(1 - e, 1.3);
    const on = k > 0.01;
    if (on) {
      const fs = parseFloat(getComputedStyle(el).fontSize) || 120;
      blur.setAttribute('stdDeviation', (fs * 0.13 * k).toFixed(2));
      disp?.setAttribute('scale', (fs * 0.55 * k).toFixed(1));
    }
    sec.classList.toggle('liq', on);
  };
  const upd = () => {
    for (const { sec, word, blur } of secs) {
      const target = sec.id === 'contatti' && big ? big : word;
      melt(target, sec, blur, sec.querySelector('.liq-defs feDisplacementMap'));
    }
  };
  if (live) {
    for (const { sec } of secs) sec.style.setProperty('--liq', `url(#liq-${sec.id})`);
    if (big) big.classList.add('big-liq');
    upd();
    addEventListener('scroll', upd, { passive: true });
  }
  return () => {
    removeEventListener('resize', onResize);
    narrowQ.removeEventListener('change', onResize);
    removeEventListener('scroll', upd);
    for (const { sec } of secs) sec.classList.remove('liq');
  };
}

/** la grana della TV: una piastrella di rumore, generata una volta */
function initGrain() {
  const c = document.createElement('canvas');
  c.width = c.height = 180;
  const x = c.getContext('2d')!;
  const img = x.createImageData(180, 180);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = (Math.random() * 255) | 0;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  document.documentElement.style.setProperty('--noise', `url(${c.toDataURL()})`);
}

export function initEffects(root: HTMLElement) {
  initGrain();
  if (reduced()) {
    const offs = [initTimeline(root, false), initSideWords(root, false)];
    return () => offs.forEach((f) => f());
  }
  if (matchMedia('(pointer: fine)').matches) {
    lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 0.9, smoothWheel: true, autoRaf: true });
  }
  const offs = [initTimeline(root, true), initSideWords(root, true), initReveal(root), initProjects(root), initSections(root)];
  return () => {
    offs.forEach((f) => f());
    lenis?.destroy();
    lenis = null;
  };
}
