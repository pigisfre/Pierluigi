// Collega un componente ai fotogrammi ASCII del nome, caricando three.js solo quando serve.
import { useEffect, useRef } from 'react';
import type { AsciiBox, AsciiFrame } from './ascii';
import { MONO } from './intro';

let mod: Promise<typeof import('./ascii')> | null = null;
export const loadAscii = () => (mod ??= import('./ascii'));

export function useAsciiFrames(box: AsciiBox, cb: (f: AsciiFrame) => void) {
  const ref = useRef(cb);
  ref.current = cb;
  useEffect(() => {
    let off = () => {};
    let live = true;
    const font = document.fonts.load(`500 16px ${MONO}`).catch(() => null);
    Promise.all([loadAscii(), font]).then(([m]) => {
      if (live) off = m.subscribeAscii(box, (f) => ref.current(f));
    });
    return () => {
      live = false;
      off();
    };
  }, [box.w, box.h, box.res, box.narrow]);
}
