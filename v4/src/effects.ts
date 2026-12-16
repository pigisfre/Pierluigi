// Effetti della pagina principale: scorrimento morbido, titoli che salgono, schemi che si
// costruiscono mentre il progetto resta fermo, "cambio canale" tra le sezioni.
// Con "riduci movimento" non parte niente: la pagina resta tutta visibile e ferma.
import Lenis from 'lenis';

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
  '.sec-label',
  '.statement',
  '.facts > div',
  '.tl-title',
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
  const list = tl?.querySelector<HTMLElement>('.tl-list');
  if (!tl || !list) return () => {};
  const items = [...list.querySelectorAll<HTMLElement>('.tl-item')];
  const dots = items.map((it) => it.querySelector<HTMLElement>('.tl-dot')!);
  let a = 0;
  let len = 0;
  const measure = () => {
    const top = list.getBoundingClientRect().top;
    const c = dots.map((d) => {
      const r = d.getBoundingClientRect();
      return r.top + r.height / 2 - top;
    });
    a = c[0];
    len = c[c.length - 1] - a;
    list.style.setProperty('--tl-a', `${a}px`);
    list.style.setProperty('--tl-len', `${len}px`);
  };
  measure();
  if (!live) {
    addEventListener('resize', measure);
    return () => removeEventListener('resize', measure);
  }
  tl.classList.add('live');
  const upd = () => {
    const line = innerHeight * 0.62;
    const top = list.getBoundingClientRect().top + a;
    list.style.setProperty('--tl', clamp((line - top) / Math.max(1, len)).toFixed(4));
    items.forEach((it, i) => {
      const r = dots[i].getBoundingClientRect();
      const on = r.top + r.height / 2 < line + 1;
      if (on && !it.classList.contains('on')) {
        it.classList.add('on');
        scramble(it.querySelector<HTMLElement>('.tl-art')!);
      } else if (!on && it.classList.contains('on')) it.classList.remove('on');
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
  if (reduced()) return initTimeline(root, false);
  if (matchMedia('(pointer: fine)').matches) {
    lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 0.9, smoothWheel: true, autoRaf: true });
  }
  const offs = [initReveal(root), initProjects(root), initSections(root), initTimeline(root, true)];
  return () => {
    offs.forEach((f) => f());
    lenis?.destroy();
    lenis = null;
  };
}
