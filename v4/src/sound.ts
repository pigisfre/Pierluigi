// I suoni della TV, generati al momento con la Web Audio API: nessun file, niente di registrato.
// Il browser li lascia partire solo dopo un gesto (clic, tocco, tasto): fino ad allora restano muti.
// Si possono spegnere dal pulsante in alto; la scelta resta salvata nel browser.

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let noise: AudioBuffer | null = null;
const KEY = 'v4-sound';
const subs = new Set<(on: boolean) => void>();

function readOn() {
  try {
    return localStorage.getItem(KEY) !== 'off';
  } catch {
    return true;
  }
}
let on = readOn();
let gesture = 0;

export const soundOn = () => on;
export function onSound(cb: (on: boolean) => void) {
  subs.add(cb);
  return () => void subs.delete(cb);
}
export function setSound(v: boolean) {
  on = v;
  try {
    localStorage.setItem(KEY, v ? 'on' : 'off');
  } catch {
    /* storage non disponibile */
  }
  if (master && ctx) master.gain.setTargetAtTime(v ? 1 : 0, ctx.currentTime, 0.05);
  if (v) unlock();
  subs.forEach((f) => f(v));
}

/** crea (o riprende) l'audio: va chiamato dentro un gesto dell'utente */
export function unlock() {
  try {
    if (!ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = on ? 1 : 0;
      master.connect(ctx.destination);
      // un secondo di rumore bianco, riusato da tutti i suoni
      noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    gesture = performance.now();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

// al primo gesto qualsiasi l'audio è pronto, così anche il menu può fare il suo statico
for (const ev of ['pointerdown', 'keydown', 'touchstart'] as const) addEventListener(ev, () => unlock(), { once: true, passive: true });

// subito dopo un gesto il contesto si sta ancora riprendendo: i suoni partono appena è pronto.
// Senza un gesto recente invece si tace, per non far arrivare suoni in ritardo.
const ready = () =>
  ctx && master && on && (ctx.state === 'running' || (ctx.state === 'suspended' && performance.now() - gesture < 1000)) ? ctx : null;

function env(g: GainNode, t: number, peak: number, attack: number, release: number) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + release);
}

function noiseSrc(c: AudioContext, t: number, dur: number) {
  const s = c.createBufferSource();
  s.buffer = noise;
  s.loop = true;
  s.loopStart = Math.random() * 0.5;
  s.start(t, Math.random() * 0.5);
  s.stop(t + dur + 0.05);
  return s;
}

/** lo scatto della manopola: un clic secco con un colpo sordo sotto */
export function knob() {
  const c = ready();
  if (!c) return;
  const t = c.currentTime;
  const n = noiseSrc(c, t, 0.05);
  const bp = c.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = 2400;
  bp.Q.value = 1.4;
  const g = c.createGain();
  env(g, t, 0.5, 0.002, 0.035);
  n.connect(bp).connect(g).connect(master!);
  const o = c.createOscillator();
  o.frequency.setValueAtTime(180, t);
  o.frequency.exponentialRampToValueAtTime(70, t + 0.06);
  const og = c.createGain();
  env(og, t, 0.35, 0.002, 0.07);
  o.connect(og).connect(master!);
  o.start(t);
  o.stop(t + 0.1);
}

/** il tubo che si accende: un colpo basso, il ronzio che sale, il fischio sottile, lo statico che si dirada */
export function powerUp() {
  const c = ready();
  if (!c) return;
  const t = c.currentTime;
  // colpo
  const o = c.createOscillator();
  o.frequency.setValueAtTime(62, t);
  o.frequency.exponentialRampToValueAtTime(34, t + 0.45);
  const og = c.createGain();
  env(og, t, 0.55, 0.01, 0.5);
  o.connect(og).connect(master!);
  o.start(t);
  o.stop(t + 0.6);
  // ronzio di rete
  const h = c.createOscillator();
  h.type = 'sawtooth';
  h.frequency.value = 50;
  const lp = c.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 220;
  const hg = c.createGain();
  hg.gain.setValueAtTime(0.0001, t);
  hg.gain.exponentialRampToValueAtTime(0.09, t + 0.25);
  hg.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
  h.connect(lp).connect(hg).connect(master!);
  h.start(t);
  h.stop(t + 1.7);
  // il fischio del tubo, appena percettibile
  const w = c.createOscillator();
  w.frequency.value = 7600;
  const wg = c.createGain();
  wg.gain.setValueAtTime(0.0001, t);
  wg.gain.exponentialRampToValueAtTime(0.012, t + 0.4);
  wg.gain.exponentialRampToValueAtTime(0.0001, t + 2.6);
  w.connect(wg).connect(master!);
  w.start(t);
  w.stop(t + 2.7);
  // statico, insieme al lampo e ai puntini sullo schermo
  staticBurst(0.8, 0.22, 0.55);
}

/** un fruscio di statico, come quando si gira la manopola dei canali */
export function staticBurst(dur = 0.25, level = 0.16, delay = 0) {
  const c = ready();
  if (!c) return;
  const t = c.currentTime + delay;
  const n = noiseSrc(c, t, dur);
  const hp = c.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 900;
  const lp = c.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 7000;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(level, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  n.connect(hp).connect(lp).connect(g).connect(master!);
}
