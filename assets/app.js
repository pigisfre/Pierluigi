'use strict';
/* Pierluigi Sfregola — CV interattivo.
   Il contenuto è tutto nell'HTML: questo script aggiunge solo l'esplorazione
   a pannelli, le animazioni, gli interruttori degli hobby e il memory. */

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = matchMedia('(pointer: fine)');
const baseTitle = document.title;
const panels = new Map([...document.querySelectorAll('.panel')].map(p => [p.id, p]));
const aliases = { lavoro: 'progetti', sport: 'fuori-schermo', ascolti: 'fuori-schermo', memory: 'fuori-schermo' };
const background = [document.querySelector('.site-header'), document.querySelector('.hero'),
  document.querySelector('.section-nav'), document.querySelector('.site-footer')];
const scrim = document.querySelector('.scrim');
let current = null;
let lastFocus = null;

/* ---------- Pannelli ---------- */
for (const panel of panels.values()) panel.inert = true;

function openPanel(id, anchor) {
  const panel = panels.get(id);
  if (!panel) return;
  if (current && current !== panel) { current.classList.remove('is-open'); current.inert = true; }
  if (!current) lastFocus = document.activeElement;
  current = panel;
  panel.inert = false;
  panel.classList.add('is-open');
  scrim.hidden = false;
  requestAnimationFrame(() => scrim.classList.add('is-visible'));
  document.body.classList.add('has-panel');
  for (const el of background) if (el) el.inert = true;
  closeMenu();
  document.title = `${panel.dataset.label} — Pierluigi Sfregola`;
  const target = anchor && panel.querySelector('#' + anchor);
  if (target) target.scrollIntoView({ block: 'start' });
  else panel.scrollTop = 0;
  panel.querySelector('h2')?.focus({ preventScroll: true });
}

function closePanel() {
  if (!current) return;
  current.classList.remove('is-open');
  current.inert = true;
  current = null;
  scrim.classList.remove('is-visible');
  setTimeout(() => { if (!current) scrim.hidden = true; }, 300);
  document.body.classList.remove('has-panel');
  for (const el of background) if (el) el.inert = false;
  document.title = baseTitle;
  if (lastFocus?.isConnected) lastFocus.focus({ preventScroll: true });
}

function route() {
  const requested = decodeURIComponent(location.hash.slice(1));
  const id = aliases[requested] || requested;
  if (panels.has(id)) openPanel(id, requested !== id ? requested : null);
  else closePanel();
}

function goHome() {
  history.pushState(null, '', location.pathname + location.search);
  closePanel();
}

document.addEventListener('click', event => {
  const closer = event.target.closest('[data-close]');
  if (closer) { event.preventDefault(); goHome(); }
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    if (current) goHome();
    else closeMenu();
  }
});
window.addEventListener('hashchange', route);
window.addEventListener('popstate', route);

/* ---------- Menu mobile ---------- */
const menuToggle = document.querySelector('.menu-toggle');
const siteNav = document.querySelector('#site-nav');
function closeMenu() {
  siteNav.classList.remove('is-open');
  menuToggle.setAttribute('aria-expanded', 'false');
  menuToggle.textContent = 'Menu';
}
menuToggle.addEventListener('click', () => {
  const open = !siteNav.classList.contains('is-open');
  siteNav.classList.toggle('is-open', open);
  menuToggle.setAttribute('aria-expanded', String(open));
  menuToggle.textContent = open ? 'Chiudi' : 'Menu';
});

/* ---------- Scena: disegno a inchiostro e parallasse ---------- */
const scene = document.querySelector('.scene-art');
if (scene && !reducedMotion.matches) {
  scene.querySelectorAll('.obj, .decor').forEach((group, g) => {
    group.querySelectorAll('.draw').forEach((shape, i) => {
      shape.setAttribute('pathLength', '1');
      shape.style.setProperty('--d', String(g * 180 + i * 70));
    });
    group.querySelectorAll('.fill-paper, .fill-ink').forEach(shape => shape.style.setProperty('--d', String(g * 180)));
  });
  scene.classList.add('drawing');
  setTimeout(() => {
    scene.classList.remove('drawing');
    scene.querySelectorAll('.draw').forEach(shape => shape.removeAttribute('pathLength'));
  }, 3200);

  let frame = 0;
  const objects = [...scene.querySelectorAll('.obj')];
  scene.addEventListener('pointermove', event => {
    if (!finePointer.matches || frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      const r = scene.getBoundingClientRect();
      const x = (event.clientX - r.left) / r.width - 0.5;
      const y = (event.clientY - r.top) / r.height - 0.5;
      for (const obj of objects) {
        const depth = Number(obj.dataset.depth) || 10;
        obj.style.setProperty('--px', `${(x * depth).toFixed(1)}px`);
        obj.style.setProperty('--py', `${(y * depth * 0.7).toFixed(1)}px`);
      }
    });
  });
  scene.addEventListener('pointerleave', () => {
    for (const obj of objects) { obj.style.setProperty('--px', '0px'); obj.style.setProperty('--py', '0px'); }
  });
}

/* ---------- Fuori schermo: interruttori ---------- */
const hobbyModes = {
  music: {
    headphones: { caption: 'R&B americano e rap.', tags: ['Drake', 'The Weeknd', 'Sade', 'A$AP Rocky'] },
    dance: { caption: 'Il cardio che prenoto volentieri.', tags: ['Tech house', 'ANOTR', 'PAWSA'] }
  },
  sport: {
    gym: { caption: 'La costanza c’è. La corsa, meno.', tags: ['Funzionale', 'Sala attrezzi'] },
    court: { caption: 'Cambio campo. La voglia di giocare resta.', tags: ['Padel', 'Beach volley'] },
    run: { caption: 'C’è anche la corsa. Ma non roviniamo il momento.', tags: ['Ogni tanto', 'Poco entusiasmo'] }
  },
  screen: {
    cinema: { caption: 'Colpi di scena: sì. Spiegazioni: dopo.', tags: ['Guy Ritchie', 'Christopher Nolan', 'Marvel'] },
    series: { caption: 'Un altro episodio. Con un certo stile.', tags: ['Suits', 'White Collar'] }
  }
};
document.addEventListener('click', event => {
  const button = event.target.closest('[data-choice]');
  if (!button) return;
  const [kind, mode] = button.dataset.choice.split(':');
  const choice = hobbyModes[kind]?.[mode];
  const out = document.getElementById(kind + '-out');
  if (!choice || !out) return;
  for (const b of button.parentElement.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b === button));
  const p = document.createElement('p');
  p.textContent = choice.caption;
  const ul = document.createElement('ul');
  ul.className = 'tags tags--soft';
  for (const t of choice.tags) { const li = document.createElement('li'); li.textContent = t; ul.append(li); }
  out.replaceChildren(p, ul);
});

/* ---------- Memory ---------- */
function createMemoryGame(deck) {
  const state = { deck: [...deck], open: [], matched: new Set(), moves: 0 };
  return {
    state,
    select(i) {
      if (state.open.length === 2 || state.open.includes(i) || state.matched.has(i)) return 'ignored';
      state.open.push(i);
      if (state.open.length === 1) return 'open';
      state.moves++;
      const [a, b] = state.open;
      if (state.deck[a] === state.deck[b]) {
        state.matched.add(a); state.matched.add(b); state.open = [];
        return state.matched.size === state.deck.length ? 'complete' : 'match';
      }
      return 'mismatch';
    },
    closeMismatch() { state.open = []; }
  };
}
const memoryCatalog = {
  music: { label: 'Musica', copy: 'Drake, The Weeknd, Sade e A$AP Rocky. Poi si va a ballare.' },
  anime: { label: 'Anime', copy: 'Jujutsu Kaisen, Bleach e Attack on Titan: la top 3.' },
  sport: { label: 'Sport', copy: 'Palestra, padel e beach volley. La corsa? Ne parliamo.' },
  screen: { label: 'Cinema', copy: 'Guy Ritchie, Nolan e Marvel. Poi Suits e White Collar.' }
};
(function setupMemory() {
  const root = document.querySelector('.memory');
  if (!root) return;
  const board = root.querySelector('.memory-board');
  const status = root.querySelector('.memory-status');
  const feedback = root.querySelector('.memory-feedback');
  let game, timer = 0;

  function paint() {
    const s = game.state;
    for (const card of board.children) {
      const i = Number(card.dataset.i);
      const up = s.open.includes(i) || s.matched.has(i);
      const matched = s.matched.has(i);
      card.classList.toggle('is-up', up);
      card.classList.toggle('is-matched', matched);
      card.setAttribute('aria-label', up ? memoryCatalog[s.deck[i]].label + (matched ? ', coppia trovata' : ', scoperta') : 'Carta coperta ' + (i + 1));
      card.setAttribute('aria-pressed', String(up));
    }
    status.textContent = `${s.matched.size / 2} / 4 coppie · ${s.moves} mosse`;
  }

  function newGame() {
    clearTimeout(timer);
    const deck = Object.keys(memoryCatalog).flatMap(k => [k, k]);
    for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
    game = createMemoryGame(deck);
    board.replaceChildren(...deck.map((key, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'card';
      b.dataset.i = String(i);
      b.innerHTML = `<span class="card-turn" aria-hidden="true"><span class="card-face card-back">PS</span><span class="card-face card-front"><svg viewBox="0 0 64 64"><use href="#i-${key}"/></svg><span>${memoryCatalog[key].label}</span></span></span>`;
      return b;
    }));
    feedback.textContent = 'Otto carte, quattro passioni. Gira due carte alla volta. Nessun timer.';
    paint();
  }

  board.addEventListener('click', event => {
    const card = event.target.closest('.card');
    if (!card) return;
    const i = Number(card.dataset.i);
    const result = game.select(i);
    if (result === 'ignored') return;
    paint();
    if (result === 'match') feedback.textContent = memoryCatalog[game.state.deck[i]].copy;
    if (result === 'complete') feedback.textContent = 'Quattro coppie. Zero bluff. Un’altra mano?';
    if (result === 'mismatch') timer = setTimeout(() => { game.closeMismatch(); paint(); }, reducedMotion.matches ? 700 : 1000);
  });
  root.querySelector('.memory-replay').addEventListener('click', newGame);
  newGame();
})();

/* ---------- Curriculum: stampa e link ---------- */
const toastEl = document.querySelector('.toast');
let toastTimer = 0;
function toast(message) {
  toastEl.textContent = message;
  toastEl.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('is-visible'), 2600);
}
document.querySelector('[data-print]')?.addEventListener('click', () => window.print());
document.querySelector('[data-copy]')?.addEventListener('click', async () => {
  const canonical = document.querySelector('link[rel="canonical"]')?.href || location.origin + location.pathname;
  try { await navigator.clipboard.writeText(canonical + '#curriculum'); toast('Link del curriculum copiato.'); }
  catch { toast('Copia il link dalla barra degli indirizzi.'); }
});

route();
