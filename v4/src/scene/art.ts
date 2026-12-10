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

export type Palette = { trim: string; a: string; b: string; c: string };

export const PALETTES: Palette[] = [
  { trim: '#ff3fa4', a: '#ffc247', b: '#ff3fa4', c: '#7a3dff' },
  { trim: '#2de2ff', a: '#2de2ff', b: '#3b6bff', c: '#7a3dff' },
  { trim: '#ffc247', a: '#ffc247', b: '#ff7a3d', c: '#c8326e' },
];

/** Fianco: righe al tramonto in diagonale su viola notte, con griglia e stelle. */
export function sideArt(p: Palette) {
  return canvas(512, 1024, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 1024);
    g.addColorStop(0, '#120a2e');
    g.addColorStop(1, '#07060d');
    c.fillStyle = g;
    c.fillRect(0, 0, 512, 1024);
    // stelle
    for (let i = 0; i < 90; i++) {
      c.fillStyle = i % 5 ? 'rgba(255,255,255,.35)' : 'rgba(255,255,255,.8)';
      c.fillRect((i * 173) % 512, (i * 97) % 560, 2, 2);
    }
    // fasce diagonali
    const cols = [p.a, p.b, p.c];
    c.save();
    c.translate(256, 640);
    c.rotate(-0.55);
    cols.forEach((col, i) => {
      c.fillStyle = col;
      c.fillRect(-700, i * 46, 1400, 30);
      c.fillRect(-700, i * 46 + 34, 1400, 4);
    });
    c.restore();
    // griglia in basso
    c.strokeStyle = p.c;
    c.globalAlpha = 0.5;
    c.lineWidth = 2;
    for (let y = 860; y < 1024; y += 24) {
      c.beginPath();
      c.moveTo(0, y);
      c.lineTo(512, y);
      c.stroke();
    }
    for (let x = -256; x < 768; x += 48) {
      c.beginPath();
      c.moveTo(256 + (x - 256) * 0.3, 860);
      c.lineTo(x, 1024);
      c.stroke();
    }
    c.globalAlpha = 1;
  });
}

/** Insegna in alto, retroilluminata. */
export function marquee(p: Palette, title = 'FULL STACK') {
  return canvas(1024, 384, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 384);
    g.addColorStop(0, '#1a0b3a');
    g.addColorStop(0.6, '#3b0f4f');
    g.addColorStop(1, '#0b0718');
    c.fillStyle = g;
    c.fillRect(0, 0, 1024, 384);
    // raggi
    c.save();
    c.translate(512, 420);
    for (let i = 0; i < 18; i++) {
      c.rotate(Math.PI / 18);
      c.fillStyle = i % 2 ? 'rgba(255,255,255,.04)' : 'rgba(255,63,164,.08)';
      c.fillRect(0, -8, 900, 16);
    }
    c.restore();
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `700 104px ${PIXEL}`;
    const tg = c.createLinearGradient(0, 140, 0, 245);
    tg.addColorStop(0, '#fff6d8');
    tg.addColorStop(0.45, p.a);
    tg.addColorStop(0.55, p.b);
    tg.addColorStop(1, p.c);
    c.fillStyle = '#07060d';
    c.fillText(title, 512 + 8, 192 + 8);
    c.fillStyle = tg;
    c.fillText(title, 512, 192);
    c.strokeStyle = p.trim;
    c.lineWidth = 6;
    c.strokeRect(14, 14, 996, 356);
  });
}

/** Piano comandi: etichette dei pulsanti. */
export function deckArt(p: Palette) {
  return canvas(1024, 384, (c) => {
    c.fillStyle = '#100c1f';
    c.fillRect(0, 0, 1024, 384);
    c.strokeStyle = p.c;
    c.lineWidth = 3;
    for (let i = 0; i < 6; i++) {
      c.globalAlpha = 0.25;
      c.beginPath();
      c.moveTo(0, 40 + i * 64);
      c.lineTo(1024, 10 + i * 64);
      c.stroke();
    }
    c.globalAlpha = 1;
    c.fillStyle = '#a9a3c9';
    c.font = `700 22px ${SMALL}`;
    c.textAlign = 'center';
    c.fillText('MUOVI', 312, 350);
    c.fillText('A', 594, 350);
    c.fillText('B', 728, 350);
    c.fillText('VIA', 880, 350);
    c.strokeStyle = p.trim;
    c.lineWidth = 4;
    c.strokeRect(8, 8, 1008, 368);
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
    c.fillStyle = '#06050a';
    c.fillRect(0, 0, 1024, 1024);
    c.strokeStyle = p.trim;
    c.globalAlpha = 0.55;
    c.lineWidth = 4;
    c.strokeRect(30, 30, 964, 964);
    c.globalAlpha = 1;
    c.font = `700 22px ${SMALL}`;
    c.textAlign = 'center';
    c.fillStyle = p.a;
    c.fillText('GIOCATORE 1', 512, 76);
    c.fillStyle = '#6b62a3';
    c.fillText('JOYSTICK  ·  A  ·  B', 512, 966);
  });
}

/** Insegna al neon sulla parete. */
export function neonSign() {
  // solo forme al neon, nessuna scritta: un sole al tramonto sull'orizzonte
  return canvas(1024, 512, (c) => {
    c.clearRect(0, 0, 1024, 512);
    c.lineJoin = c.lineCap = 'round';
    const tube = (draw: () => void, col: string) => {
      c.shadowColor = col;
      for (const [w, blur, a] of [[18, 40, 0.35], [10, 18, 0.6], [5, 6, 1]] as const) {
        c.globalAlpha = a;
        c.shadowBlur = blur;
        c.strokeStyle = col;
        c.lineWidth = w;
        c.beginPath();
        draw();
        c.stroke();
      }
      c.globalAlpha = 1;
      c.shadowBlur = 0;
      c.strokeStyle = '#ffffff';
      c.lineWidth = 2.5;
      c.beginPath();
      draw();
      c.stroke();
    };
    tube(() => c.arc(512, 330, 170, Math.PI, 0), '#ff3fa4');
    [290, 250, 210].forEach((y, i) => {
      const half = Math.sqrt(170 * 170 - (330 - y) ** 2) - 18 - i * 4;
      tube(() => {
        c.moveTo(512 - half, y);
        c.lineTo(512 + half, y);
      }, '#ffc247');
    });
    tube(() => {
      c.moveTo(150, 330);
      c.lineTo(874, 330);
    }, '#2de2ff');
    tube(() => {
      c.moveTo(300, 400);
      c.lineTo(724, 400);
    }, '#2de2ff');
  }, true);
}

/** Schermo "demo" dei cabinati sullo sfondo. */
export function attract(p: Palette, label: string) {
  return canvas(320, 240, (c) => {
    c.fillStyle = '#05040b';
    c.fillRect(0, 0, 320, 240);
    for (let i = 0; i < 50; i++) {
      c.fillStyle = '#6b62a3';
      c.fillRect((i * 97) % 320, (i * 53) % 240, 2, 2);
    }
    c.textAlign = 'center';
    c.font = `600 16px ${PIXEL}`;
    c.fillStyle = p.a;
    c.fillText(label, 160, 100);
    c.font = `700 8px ${SMALL}`;
    c.fillStyle = '#ffffff';
    c.fillText('GETTONE?', 160, 150);
  });
}
