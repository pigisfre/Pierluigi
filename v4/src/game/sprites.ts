// Icone pixel disegnate a mano per la V4 (12×12). "X" = pieno.
export const SPRITES: string[][] = [
  // 0 musica: nota doppia
  [
    '....XXXXXXX.',
    '....XXXXXXX.',
    '....X.....X.',
    '....X.....X.',
    '....X.....X.',
    '....X.....X.',
    '....X.....X.',
    '..XXX...XXX.',
    '.XXXX..XXXX.',
    '.XXXX..XXXX.',
    '..XX....XX..',
    '............',
  ],
  // 1 anime: stella
  [
    '.....XX.....',
    '.....XX.....',
    '....XXXX....',
    'XXXXXXXXXXXX',
    '.XXXXXXXXXX.',
    '..XXXXXXXX..',
    '...XXXXXX...',
    '..XXXXXXXX..',
    '..XXX..XXX..',
    '.XXX....XXX.',
    '.XX......XX.',
    '............',
  ],
  // 2 sport: pallone
  [
    '....XXXX....',
    '..XX.XX.XX..',
    '.X..XXXX..X.',
    '.X...XX...X.',
    'X.X......X.X',
    'XXX......XXX',
    'XXX......XXX',
    'X.X......X.X',
    '.X...XX...X.',
    '.X..XXXX..X.',
    '..XX.XX.XX..',
    '....XXXX....',
  ],
  // 3 cinema e serie: ciak con "play"
  [
    'XX..XX..XX..',
    '.XX..XX..XX.',
    'XXXXXXXXXXXX',
    '............',
    'XXXXXXXXXXXX',
    'X..........X',
    'X...XX.....X',
    'X...XXXX...X',
    'X...XXXXX..X',
    'X...XXXX...X',
    'X...XX.....X',
    'XXXXXXXXXXXX',
  ],
  // 4 joystick (per la schermata iniziale)
  [
    '....XXXX....',
    '...XXXXXX...',
    '...XXXXXX...',
    '....XXXX....',
    '.....XX.....',
    '.....XX.....',
    '.....XX.....',
    '.XXXXXXXXXX.',
    'XXXXXXXXXXXX',
    'XX.X....X.XX',
    'XXXXXXXXXXXX',
    '............',
  ],
  // 5 floppy (salvataggio)
  [
    'XXXXXXXXXXX.',
    'X.XXXXXX.XXX',
    'X.XXXX.X.X.X',
    'X.XXXXXX.X.X',
    'X........X.X',
    'XXXXXXXXXXXX',
    'X.XXXXXXXX.X',
    'X.X......X.X',
    'X.XXXXXXXX.X',
    'X.X......X.X',
    'X.XXXXXXXX.X',
    'XXXXXXXXXXXX',
  ],
  // 6 cuore (contatti)
  [
    '............',
    '.XXX....XXX.',
    'XXXXX..XXXXX',
    'XXXXXXXXXXXX',
    'XXXXXXXXXXXX',
    'XXXXXXXXXXXX',
    '.XXXXXXXXXX.',
    '..XXXXXXXX..',
    '...XXXXXX...',
    '....XXXX....',
    '.....XX.....',
    '............',
  ],
];

export const CARD_NAMES = ['MUSICA', 'ANIME', 'SPORT', 'CINEMA'];
export const CARD_COLORS = ['#ff6a4a', '#e8c26a', '#8fd19e', '#86b4e0'];

export function drawSprite(c: CanvasRenderingContext2D, i: number, x: number, y: number, px: number, color: string) {
  const s = SPRITES[i];
  c.fillStyle = color;
  for (let r = 0; r < s.length; r++)
    for (let k = 0; k < s[r].length; k++) if (s[r][k] === 'X') c.fillRect(x + k * px, y + r * px, px, px);
}
