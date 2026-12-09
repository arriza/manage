import type { Avatar, WorkerColor } from '@pixelops/shared';

/**
 * 16×16 pixel-art bust drawn from layers of character maps.
 * Legend: S skin · E eye · M mouth · N neck/collar (skin) · C clothes · H hair · G glasses · A accessory
 * An ink outline is added automatically around every filled pixel.
 */
const SIZE = 16;

export const BASE = [
  '................',
  '................',
  '................',
  '....SSSSSSSS....',
  '....SSSSSSSS....',
  '....SSSSSSSS....',
  '....SSSSSSSS....',
  '...SSESSSSESS...',
  '....SSSSSSSS....',
  '....SSSMMSSS....',
  '.....SSSSSS.....',
  '......NNNN......',
  '...CCCCNNCCCC...',
  '..CCCCCCCCCCCC..',
  '..CCCCCCCCCCCC..',
  '..CCCCCCCCCCCC..',
];

export const HAIR: Record<Avatar['hair'], string[]> = {
  short: [
    '................',
    '................',
    '.....HHHHHH.....',
    '....HHHHHHHH....',
    '....HHHHHHHH....',
    '....H......H....',
  ],
  long: [
    '................',
    '................',
    '.....HHHHHH.....',
    '....HHHHHHHH....',
    '...HHHHHHHHHH...',
    '...HH......HH...',
    '...H........H...',
    '...H........H...',
    '...H........H...',
    '...H........H...',
    '...HH......HH...',
    '...HH......HH...',
    '...HH......HH...',
  ],
  curly: [
    '................',
    '....H.HH.HH.H...',
    '...HHHHHHHHHH...',
    '...HHHHHHHHHH...',
    '...HHHHHHHHHH...',
    '...HH......HH...',
    '...H........H...',
  ],
  bun: [
    '......HHHH......',
    '......HHHH......',
    '.....HHHHHH.....',
    '....HHHHHHHH....',
    '....HHHHHHHH....',
    '....H......H....',
  ],
  buzz: ['................', '................', '.....HHHHHH.....', '....HHHHHHHH....'],
  fringe: [
    '................',
    '................',
    '.....HHHHHH.....',
    '....HHHHHHHH....',
    '....HHHHHHHH....',
    '....HHHHH..H....',
    '....HHH.........',
  ],
  bald: [],
};

export const ACCESSORY: Record<Avatar['accessory'], string[]> = {
  none: [],
  glasses: [
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '....GGG..GGG....',
    '....GEGGGGEG....',
    '....GGG..GGG....',
  ],
  beard: [
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '....H......H....',
    '....HHHMMHHH....',
    '.....HHHHHH.....',
    '......HHHH......',
  ],
  headphones: [
    '................',
    '.....AAAAAA.....',
    '....A......A....',
    '...A........A...',
    '...A........A...',
    '...A........A...',
    '..AA........AA..',
    '..AA........AA..',
    '..AA........AA..',
  ],
  cap: ['................', '.....AAAAAA.....', '....AAAAAAAA....', '....AAAAAAAAAAA.'],
};

export const SKIN_TONES = ['#ffe0c2', '#f2c094', '#d9955f', '#a8663a', '#6e3f24'];
export const HAIR_COLORS = [
  '#2b2125', // negro
  '#6b3e26', // castaño
  'var(--c-gold)', // rubio
  'var(--c-orange)', // pelirrojo
  'var(--c-mist)', // canoso
  'var(--c-plum)', // ciruela
];

function compose(avatar: Avatar): string[][] {
  const grid = BASE.map((row) => row.split(''));
  const layer = (rows: string[]) =>
    rows.forEach((row, y) =>
      row.split('').forEach((ch, x) => {
        if (ch !== '.') grid[y]![x] = ch;
      }),
    );
  layer(HAIR[avatar.hair]);
  layer(ACCESSORY[avatar.accessory]);
  return grid;
}

export function PixelAvatar({
  avatar,
  color,
  size = 48,
  title,
}: {
  avatar: Avatar;
  color: WorkerColor;
  size?: number;
  title?: string;
}) {
  const grid = compose(avatar);
  const fill: Record<string, string> = {
    S: SKIN_TONES[avatar.skin]!,
    N: SKIN_TONES[avatar.skin]!,
    E: 'var(--c-ink)',
    M: 'var(--c-red)',
    C: `var(--c-${color})`,
    H: HAIR_COLORS[avatar.hairColor]!,
    G: 'var(--c-paper)',
    A: avatar.accessory === 'cap' ? 'var(--c-deep)' : 'var(--c-red)',
  };
  const filled = (x: number, y: number) => grid[y]?.[x] !== undefined && grid[y]![x] !== '.';

  const pixels: { x: number; y: number; c: string }[] = [];
  for (let y = -1; y <= SIZE; y++) {
    for (let x = -1; x <= SIZE; x++) {
      if (filled(x, y)) {
        pixels.push({ x, y, c: fill[grid[y]![x]!]! });
      } else if (filled(x - 1, y) || filled(x + 1, y) || filled(x, y - 1) || filled(x, y + 1)) {
        pixels.push({ x, y, c: 'var(--c-ink)' });
      }
    }
  }
  // Shade: bottom rows of the clothes a bit darker for volume.
  const shade = pixels.filter((p) => p.y >= 14 && grid[p.y]?.[p.x] === 'C');

  return (
    <svg
      width={size}
      height={size}
      viewBox="-1 -1 18 18"
      shapeRendering="crispEdges"
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      style={{ flex: 'none', display: 'block' }}
    >
      {title && <title>{title}</title>}
      {pixels.map((p) => (
        <rect key={`${p.x},${p.y}`} x={p.x} y={p.y} width={1} height={1} style={{ fill: p.c }} />
      ))}
      {shade.map((p) => (
        <rect
          key={`s${p.x},${p.y}`}
          x={p.x}
          y={p.y}
          width={1}
          height={1}
          fill="rgb(0 0 0 / 0.18)"
        />
      ))}
    </svg>
  );
}
