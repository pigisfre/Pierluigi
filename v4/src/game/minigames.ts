// I tre giochini delle missioni. Si giocano tutti con un solo comando (A o un tocco),
// così funzionano uguale con tastiera, joystick del cabinato e telefono.
import { sfx } from './audio';
import { emit } from './state';

export const now = () => performance.now() / 1000;
export const GOAL = 5;
const SW = 320;

type Flash = { at: number; ok: boolean; msg: string };
const flash = (): Flash => ({ at: -9, ok: true, msg: '' });

export const MINI = {
  kiosk: { started: false, hits: 0, done: false, doneAt: 0, target: 2, f: flash() },
  deploy: { started: false, hits: 0, done: false, doneAt: 0, zone: 0.6, width: 0.24, f: flash() },
  stack: { started: false, done: false, doneAt: 0, layers: [{ x: 100, w: 120 }], t0: now(), f: flash() },
};
const list = () => [MINI.kiosk, MINI.deploy, MINI.stack];

/** nome del progetto, nome del giochino e obiettivo, per la scheda iniziale di ogni missione */
export const MISSION_INFO = [
  { name: 'KIOSK', game: 'IL TOTEM DEGLI ORDINI', goal: 'PRENDI 5 ORDINI DAL TOTEM' },
  { name: 'ENTERPRISE', game: 'RILASCIA I MICROSERVIZI', goal: 'METTI ONLINE 5 SERVIZI' },
  { name: 'STRUMENTI', game: 'IMPILA LO STACK', goal: 'COSTRUISCI LO STACK COMPLETO' },
];
export const started = (i: number) => list()[i].started;

/** etichetta del pulsante A nella didascalia, secondo lo stato della missione */
export function missionLabel(i: number) {
  const m = list()[i];
  if (m.done) return i < 2 ? 'Prossima missione' : 'Vai ai record';
  return m.started ? 'Gioca' : 'Inizia';
}
export const done = () => [MINI.kiosk.done, MINI.deploy.done, MINI.stack.done];

/** pausa dopo "missione compiuta": chi preme A a raffica non salta la missione successiva */
const LOCK = 0.9;

function hit(f: Flash, ok: boolean, msg = ok ? 'OK!' : 'RIPROVA!') {
  f.at = now();
  f.ok = ok;
  f.msg = msg;
  (ok ? sfx.match : sfx.miss)();
}

// ——— Missione 1 · Kiosk: tocca il pulsante acceso del totem ———
export const KIOSK = { cols: 3, x: 118, y: 52, w: 24, h: 28, gap: 6 };
export const kioskCursor = () => Math.floor(now() / 0.45) % 6;
export function kioskTile(lx: number, ly: number) {
  const { cols, x, y, w, h, gap } = KIOSK;
  const cx = Math.floor((lx - x) / (w + gap));
  const cy = Math.floor((ly - y) / (h + gap));
  if (cx < 0 || cx >= cols || cy < 0 || cy > 1) return -1;
  return cy * cols + cx;
}
function kioskPress(i: number) {
  const k = MINI.kiosk;
  if (i === k.target) {
    k.hits++;
    let n = k.target;
    while (n === k.target) n = Math.floor(Math.random() * 6);
    k.target = n;
    if (k.hits >= GOAL) {
      k.done = true;
      k.doneAt = now();
      setTimeout(sfx.win, 150);
    }
    hit(k.f, true);
  } else {
    k.hits = Math.max(0, k.hits - 1);
    hit(k.f, false, 'PULSANTE SBAGLIATO');
  }
}

// ——— Missione 2 · Enterprise: rilascia il servizio quando l'indicatore è nella zona verde ———
export const deployMarker = () => {
  const p = (now() % 1.5) / 1.5;
  return p < 0.5 ? p * 2 : 2 - p * 2;
};
function deployPress() {
  const d = MINI.deploy;
  if (Math.abs(deployMarker() - d.zone) < d.width / 2) {
    d.hits++;
    d.zone = 0.15 + Math.random() * 0.7;
    d.width = Math.max(0.12, d.width * 0.88);
    if (d.hits >= GOAL) {
      d.done = true;
      d.doneAt = now();
      setTimeout(sfx.win, 150);
    }
    hit(d.f, true);
  } else {
    d.hits = Math.max(0, d.hits - 1);
    hit(d.f, false, deployMarker() < d.zone ? 'TROPPO PRESTO' : 'TROPPO TARDI');
  }
}

// ——— Missione 3 · Strumenti: impila gli strati dello stack ———
export const LAYERS = ['DATI', 'BACKEND', 'API', 'FRONTEND', 'DEPLOY'];
export const stackMove = () => {
  const s = MINI.stack;
  const top = s.layers[s.layers.length - 1];
  const span = SW - 40 - top.w;
  const speed = 0.7 + s.layers.length * 0.18;
  const p = ((now() - s.t0) * speed) % 2;
  return 20 + (p < 1 ? p : 2 - p) * span;
};
function stackPress() {
  const s = MINI.stack;
  const top = s.layers[s.layers.length - 1];
  const x = stackMove();
  const a = Math.max(x, top.x);
  const b = Math.min(x + top.w, top.x + top.w);
  if (b - a < 6) {
    if (s.layers.length > 1) s.layers.pop();
    hit(s.f, false, 'FUORI BORDO');
  } else {
    s.layers.push({ x: a, w: b - a });
    if (s.layers.length >= LAYERS.length) {
      s.done = true;
      s.doneAt = now();
      setTimeout(sfx.win, 150);
    }
    hit(s.f, true);
  }
  s.t0 = now();
}

/** pulsante A durante una missione: inizia, gioca, oppure (a missione compiuta) chiede di andare avanti */
export function missionPress(i: number): 'next' | void {
  const m = list()[i];
  if (m.done) return now() - m.doneAt < LOCK ? undefined : 'next';
  if (!m.started) {
    m.started = true;
    MINI.stack.t0 = now();
    sfx.coin();
    emit();
    return;
  }
  if (i === 0) kioskPress(kioskCursor());
  else if (i === 1) deployPress();
  else stackPress();
  emit();
}

/** tocco sullo schermo durante una missione: nel Kiosk conta il pulsante toccato */
export function missionTap(i: number, lx: number, ly: number): 'next' | void {
  if (i === 0 && MINI.kiosk.started && !MINI.kiosk.done) {
    const t = kioskTile(lx, ly);
    if (t >= 0) {
      kioskPress(t);
      return emit();
    }
  }
  return missionPress(i);
}
