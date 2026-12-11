// Grafiche del cabinato e della sala, disegnate in codice (originali, nessuna immagine esterna).
import * as THREE from 'three';

const PIXEL = 'Silkscreen, ui-monospace, monospace';
const SMALL = 'Silkscreen, ui-monospace, monospace';

function canvas(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, srgb = true) {
  const el = document.createElement('canvas');
  el.width = w;
  el.height = h;
  draw(el.getContext('2d')!);
  const t = new THREE.CanvasTexture(el);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export type Palette = { body: string; trim: string; a: string; b: string; c: string };

/** cabinati color crema e grafite, un solo accento rosso arancio */
export const PALETTES: Palette[] = [
  { body: '#ece5d6', trim: '#d23c22', a: '#d23c22', b: '#1d1a16', c: '#b8ad99' },
  { body: '#d9d3c7', trim: '#1d1a16', a: '#1d1a16', b: '#d23c22', c: '#a69d8e' },
  { body: '#e4ddcf', trim: '#8a8174', a: '#d23c22', b: '#8a8174', c: '#cfc6b5' },
];

/** Fianco: tre fasce piatte in diagonale su fondo crema. */
export function sideArt(p: Palette) {
  return canvas(512, 1024, (c) => {
    c.fillStyle = p.body;
    c.fillRect(0, 0, 512, 1024);
    c.save();
    c.translate(256, 700);
    c.rotate(-0.55);
    [p.a, p.b, p.c].forEach((col, i) => {
      c.fillStyle = col;
      c.fillRect(-700, i * 40, 1400, 24);
    });
    c.restore();
  });
}

/** Insegna in alto: titolo in inchiostro su crema, una riga d'accento. */
export function marquee(p: Palette, title = 'FULL STACK') {
  return canvas(1024, 384, (c) => {
    c.fillStyle = '#f7f3ea';
    c.fillRect(0, 0, 1024, 384);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `700 104px ${PIXEL}`;
    c.fillStyle = '#1d1a16';
    c.fillText(title, 512, 176);
    c.fillStyle = p.a;
    c.fillRect(312, 268, 400, 12);
    c.strokeStyle = '#1d1a16';
    c.lineWidth = 4;
    c.strokeRect(10, 10, 1004, 364);
  });
}

/** Piano comandi: etichette dei pulsanti su grafite. */
export function deckArt(_p: Palette) {
  return canvas(1024, 384, (c) => {
    c.fillStyle = '#2a2622';
    c.fillRect(0, 0, 1024, 384);
    c.fillStyle = '#d9d1c2';
    c.font = `700 22px ${SMALL}`;
    c.textAlign = 'center';
    c.fillText('MUOVI', 312, 350);
    c.fillText('A', 594, 350);
    c.fillText('B', 728, 350);
    c.fillText('VIA', 880, 350);
  });
}

/** Sportello delle monete: due feritoie luminose. */
export function coinDoor() {
  return canvas(512, 384, (c) => {
    const g = c.createLinearGradient(0, 0, 512, 384);
    g.addColorStop(0, '#3a3a44');
    g.addColorStop(0.5, '#1d1d24');
    g.addColorStop(1, '#2c2c34');
    c.fillStyle = g;
    c.fillRect(0, 0, 512, 384);
    c.strokeStyle = '#55556a';
    c.lineWidth = 6;
    c.strokeRect(10, 10, 492, 364);
    c.font = `700 20px ${SMALL}`;
    c.textAlign = 'center';
    c.fillStyle = '#c9c4e8';
    c.fillText('GETTONE', 256, 70);
  });
}

/** Cornice dello schermo. */
export function bezel(p: Palette) {
  return canvas(1024, 1024, (c) => {
    c.fillStyle = '#1a1816';
    c.fillRect(0, 0, 1024, 1024);
    c.font = `700 22px ${SMALL}`;
    c.textAlign = 'center';
    c.fillStyle = p.trim === '#1d1a16' ? '#d9d1c2' : p.a === '#1d1a16' ? '#d9d1c2' : '#ff6a4a';
    c.fillText('GIOCATORE 1', 512, 76);
    c.fillStyle = '#8a8174';
    c.fillText('JOYSTICK  ·  A  ·  B', 512, 966);
  });
}

/** Schermo "demo" dei cabinati sullo sfondo. */
export function attract(_p: Palette, label: string) {
  return canvas(320, 240, (c) => {
    c.fillStyle = '#151412';
    c.fillRect(0, 0, 320, 240);
    c.textAlign = 'center';
    c.font = `600 16px ${PIXEL}`;
    c.fillStyle = '#ff6a4a';
    c.fillText(label, 160, 100);
    c.font = `700 8px ${SMALL}`;
    c.fillStyle = '#f2ede3';
    c.fillText('GETTONE?', 160, 150);
  });
}
