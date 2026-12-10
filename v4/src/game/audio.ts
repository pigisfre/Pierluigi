// Suoni sintetizzati al volo (WebAudio): nessun file audio, spenti finché l'utente non li accende.
let ctx: AudioContext | null = null;
let on = false;

export const soundOn = () => on;
export function setSound(v: boolean) {
  on = v;
  if (v && !ctx) ctx = new AudioContext();
  if (v) ctx?.resume();
  try { localStorage.setItem('v4-sound', v ? '1' : '0'); } catch { /* storage non disponibile */ }
}

function tone(freq: number, dur: number, type: OscillatorType = 'square', vol = 0.05, slide = 0, delay = 0) {
  if (!on || !ctx) return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(ctx.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function noise(dur: number, vol = 0.04) {
  if (!on || !ctx) return;
  const n = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, n, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = ctx.createBufferSource();
  const g = ctx.createGain();
  g.gain.value = vol;
  s.buffer = buf;
  s.connect(g).connect(ctx.destination);
  s.start();
}

export const sfx = {
  move: () => tone(660, 0.06),
  page: () => tone(440, 0.05, 'square', 0.04, 220),
  channel: () => { noise(0.22, 0.05); tone(180, 0.18, 'sawtooth', 0.03, 400); },
  select: () => { tone(523, 0.07); tone(784, 0.1, 'square', 0.05, 0, 0.07); },
  back: () => tone(392, 0.09, 'square', 0.05, -180),
  flip: () => tone(880, 0.04, 'triangle', 0.08),
  match: () => { tone(659, 0.08); tone(880, 0.08, 'square', 0.05, 0, 0.08); tone(1175, 0.14, 'square', 0.05, 0, 0.16); },
  miss: () => tone(196, 0.16, 'square', 0.05, -60),
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.12, 'square', 0.05, 0, i * 0.1)),
  coin: () => { tone(988, 0.06); tone(1319, 0.22, 'square', 0.05, 0, 0.06); },
  off: () => tone(900, 0.5, 'sine', 0.05, -860),
};
