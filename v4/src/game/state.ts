// Stato condiviso (fuori da React, letto ogni frame da 3D e schermo).
import { SECTIONS } from '../content';

export type Card = { kind: number; open: boolean; done: boolean };

export const G = {
  /** avanzamento dell'ingresso (0 = sala, 1 = davanti allo schermo) */
  intro: 0,
  /** uscita finale (0..1): la camera si allontana e lo schermo si spegne */
  outro: 0,
  section: 0,
  page: 0,
  /** istante (performance.now) dell'ultimo cambio di sezione, per il disturbo CRT */
  switchAt: -1e9,
  pageAt: -1e9,
  /** impulsi dei comandi: istante in cui sono stati premuti */
  press: { stick: -1e9, stickDir: 0, a: -1e9, b: -1e9 },
  mobile: false,
  quick: false,
  memory: newMemory(),
  cursor: 0,
  /** il CV completo è aperto */
  cv: false,
};

export function shuffle<T>(a: T[]): T[] {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function newMemory() {
  return {
    cards: shuffle([0, 0, 1, 1, 2, 2, 3, 3]).map((kind): Card => ({ kind, open: false, done: false })),
    lock: false,
    won: false,
    last: { kind: -1, at: -1e9 },
  };
}

export const SECTION_COUNT = SECTIONS.length;

type Listener = () => void;
const listeners = new Set<Listener>();
export const onChange = (f: Listener) => (listeners.add(f), () => listeners.delete(f));
export const emit = () => listeners.forEach((f) => f());
