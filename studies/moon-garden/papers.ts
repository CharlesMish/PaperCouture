import type { PaperDesign } from '../../src/papers/types';
import { rng, solid } from '../../src/papers/util';

// Original ink on the unfolded square. The line of gold at the foot of
// the persimmon sheet is the chima's hem only in the opening orientation.
type Brush = CanvasRenderingContext2D;
type Pattern = (c: Brush) => void;
const turn = Math.PI * 2;
const crimson = '#962535',
  midnight = '#1d3a55',
  mulberry = '#78375a';
const gold = '#efc36d',
  butter = '#ffe4a1',
  wine = '#80213a',
  evergreen = '#225652';

export const MOON_LOOKS: { name: string; jacket: string; skirt: string }[] = [
  { name: 'Persimmon moon', jacket: 'moon-ivory', skirt: 'moon-persimmon' },
  { name: 'Jade pond', jacket: 'moon-jade', skirt: 'moon-midnight' },
  { name: 'Peach blossom', jacket: 'moon-shell', skirt: 'moon-lilac' },
];

function path(c: Brush, d: string, color: string, weight = 0) {
  const p = new Path2D(d);
  if (weight) {
    c.strokeStyle = color;
    c.lineWidth = weight;
    c.stroke(p);
  } else {
    c.fillStyle = color;
    c.fill(p);
  }
}
function spot(c: Brush, x: number, y: number, r: number, color: string, weight = 0) {
  c.beginPath();
  c.arc(x, y, r, 0, turn);
  if (weight) {
    c.strokeStyle = color;
    c.lineWidth = weight;
    c.stroke();
  } else {
    c.fillStyle = color;
    c.fill();
  }
}
function around(c: Brush, count: number, draw: (n: number) => void) {
  c.save();
  for (let i = 0; i < count; i++) {
    draw(i);
    c.rotate(turn / count);
  }
  c.restore();
}

function blossom(c: Brush, x: number, y: number, r: number, petals: string, core: string) {
  c.save();
  c.translate(x, y);
  c.rotate(x + y);
  c.scale(r / 50, r / 50);
  around(c, 5, () => {
    path(c, 'M0 3 C-24 -8 -33 -51 -4 -51 L0 -46 4 -51 C30 -53 24 -10 0 3', petals);
    path(c, 'M0 -6 Q-12 -9 -11 -31 L-2 -15 0 -38 2 -16 12 -27 Q10 -13 0 -6', core + '37');
  });
  spot(c, 0, 0, 11, core);
  around(c, 10, (i) => {
    const y = i % 2 ? -20 : -15;
    c.fillStyle = gold;
    c.fillRect(-0.8, y, 1.6, -y);
    spot(c, 0, y, 2.6, butter);
  });
  spot(c, 0, 0, 5, gold);
  c.restore();
}

function roundel(c: Brush, x: number, y: number, r: number, dark: boolean) {
  c.save();
  c.translate(x, y);
  c.scale(r / 100, r / 100);
  spot(c, 0, 0, 99, dark ? '#9d2633' : '#ce4635');
  spot(c, 0, 0, 99, gold, 2.6);
  spot(c, 0, 0, 93, butter, 1);
  around(c, 8, () => {
    path(c, 'M0 -52 C-7 -60 -7 -74 0 -85 Q13 -73 0 -52', gold);
    path(c, 'M2 -57 Q12 -85 32 -78 C26 -63 19 -56 2 -57', dark ? '#e98b5f' : '#a72b34');
    path(c, 'M1 -55 Q17 -62 25 -74', butter, 1.4);
    spot(c, -10, -80, 3, butter);
    spot(c, 1, -90, 1.6, '#fffbe1');
    path(c, 'M-21 -48 Q-1 -63 20 -49', gold, 1.7);
  });
  blossom(c, 0, 0, 47, dark ? '#ffb587' : '#ffda95', wine);
  c.restore();
}

function roundels(c: Brush) {
  // Keep the large medallions clear of the two returning pleats. Tiny
  // buds on either side still travel with the turned corners.
  for (let y = 54; y < 944; y += 105) {
    for (let x = 28; x < 1000; x += 105) {
      spot(c, x, y, 3, '#efa876');
      spot(c, x + 52, y + 52, 8, '#ed8e59', 1.8);
      spot(c, x + 52, y + 52, 3, gold);
    }
  }
  roundel(c, 500, 233, 77, true);
  roundel(c, 500, 590, 131, true);
  for (const x of [161, 365, 635, 839]) roundel(c, x, 836, x < 200 || x > 800 ? 74 : 94, true);
  for (const x of [378, 622]) roundel(c, x, 390, 82, false);
  c.fillStyle = wine;
  c.fillRect(0, 950, 1000, 50);
  c.fillStyle = gold;
  for (const y of [947, 960, 989]) c.fillRect(0, y, 1000, y === 947 ? 5 : 2);
  for (let x = 0; x < 1000; x += 40) {
    path(c, `M${x} 975 l10 -7 10 7 -10 7 z`, gold);
    spot(c, x + 30, 975, 2.7, butter);
  }
}

// A red crown in profile. The long trailing legs echo the ripples below.
function crane(c: Brush, x: number, y: number, scale: number) {
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);
  c.rotate(-0.25);
  const light = '#fff2d3',
    dark = '#12212c';
  path(c, 'M-14 7 L-169 35 M-14 13 L-164 45', '#daa260', 3);
  path(c, 'M-7 7 C28 -22 23 -72 52 -125 L49 -85 68 -106 62 -80 79 -98 C63 -36 59 21 -7 7', '#8bbaba');
  path(c, 'M-7 13 C-27 12 -53 16 -80 27 L-65 15 -98 12 -80 3 Q-51 -12 -7 13', dark);
  path(c, 'M-69 6 C-38 -35 22 -1 80 -6 Q103 -8 122 -21 L132 -12 Q98 0 85 2 C35 5 25 38 -69 6', light);
  path(c, 'M120 -21 L179 -22 131 -12', gold);
  path(c, 'M48 3 C92 1 83 8 118 -11 Q127 -8 134 -17 L131 -22 112 -19 Q100 -3 48 3', dark);
  path(c, 'M112 -19 Q120 -29 130 -22 L124 -18', '#fa5935');
  spot(c, 126, -18, 1.7, gold);
  path(c, 'M-20 9 Q-78 -22 -103 -107 Q-25 -59 26 -1 L-20 9', dark);
  path(
    c,
    'M27 4 C5 -75 -92 -77 -141 -150 L-128 -106 -154 -126 -137 -95 -163 -107 -133 -79 -158 -86 Q-120 -57 -73 -51 C-53 -35 -38 3 27 4',
    light,
  );
  path(c, 'M-119 -111 Q-97 -85 -54 -66 M-135 -96 Q-89 -71 -58 -62 M-52 -46 Q-17 -19 8 -12', '#cfb886', 2.2);
  c.restore();
}
function pond(c: Brush) {
  const rnd = rng(234);
  for (let i = 0; i < 110; i++) spot(c, 1000 * rnd(), 930 * rnd(), 1 + rnd() * 2, '#efd080b0');
  spot(c, 562, 448, 125, '#f7d183');
  spot(c, 562, 448, 117, butter, 2);
  c.lineCap = 'round';
  for (const [x, y, w] of [
    [450, 398, 235],
    [674, 520, 196],
    [342, 608, 240],
    [764, 708, 328],
    [100, 751, 232],
  ]) {
    c.save();
    c.translate(x, y);
    path(c, `M${-w / 2} 0 h${w} m-25 11 h-77 a6 6 0 0 0 0 12 h18`, '#89bfc2', 2.6);
    c.restore();
  }
  crane(c, 523, 570, 1.12);
  crane(c, 667, 722, 0.74);
  for (let j = 0; j < 6; j++) {
    const y = 842 + j * 29;
    for (let x = 0; x < 1250; x += 286) {
      c.save();
      c.translate(x - 86 * (j % 3), y);
      const d = 'M0 0 C118 0 133 -78 216 -22 Q240 -3 286 0';
      path(c, d + 'v85 h-286 z', j % 2 ? '#165968' : '#26777a');
      path(c, d, j % 2 ? '#84bcb1' : gold, 3.4);
      path(c, 'M98 -20 Q157 -46 199 -21 T306 9', '#a1d6bf', 1.4);
      c.restore();
    }
  }
}

function orchard(c: Brush) {
  const rnd = rng(351);
  for (let i = 0; i < 80; i++) {
    c.save();
    c.translate(1000 * rnd(), 1000 * rnd());
    c.rotate(turn * rnd());
    path(c, 'M0 0 C-15 -18 -2 -27 5 -19 Q10 -12 0 0', i % 2 ? '#f5c2bbaa' : '#fff2d8b0');
    c.restore();
  }
  path(c, 'M84 1000 L255 824 401 756 517 639 698 605 813 466 718 609 537 651 414 775 287 838 157 1000', '#532b47');
  path(
    c,
    'M301 804 L268 651 338 512 281 639 316 796 M391 773 L473 744 534 775 723 714 532 788 460 759 398 788 M482 691 L454 619 490 510 470 611 498 676 M603 627 L599 541 528 444 610 538 615 627',
    '#532b47',
  );
  path(c, 'M89 1000 L261 829 408 759 519 639 626 618 M279 659 L352 592 379 491 M704 600 L722 534', gold, 4);
  for (const [x, y, a] of [
    [309, 761, 0.8],
    [284, 704, -1.4],
    [481, 682, -1.4],
    [586, 627, 0.8],
    [570, 763, 1.8],
    [635, 740, -0.66],
    [606, 530, 0.5],
    [458, 602, -0.88],
  ]) {
    c.save();
    c.translate(x, y);
    c.rotate(a);
    path(c, 'M0 0 Q-36 -86 18 -97 Q54 -56 0 0', evergreen);
    path(c, 'M0 -4 Q17 -38 18 -89', gold, 2.5);
    c.restore();
  }
  const ink = ['#f5a09e', '#ffe3c0', '#e55468'];
  for (const [x, y, r, i] of [
    [286, 679, 54, 2],
    [363, 574, 35, 0],
    [369, 520, 17, 1],
    [460, 593, 61, 1],
    [471, 508, 21, 0],
    [491, 705, 39, 0],
    [674, 597, 56, 2],
    [713, 531, 19, 1],
    [602, 540, 26, 0],
    [281, 819, 40, 0],
    [400, 769, 69, 2],
    [648, 749, 30, 1],
    [590, 798, 60, 1],
    [706, 715, 18, 0],
    [189, 906, 72, 1],
    [546, 468, 27, 1],
  ])
    blossom(c, x, y, r, ink[i], wine);
}

function brocade(c: Brush, motif: 'petal' | 'wave' | 'sprig', trim: string) {
  for (let row = 0; row < 11; row++)
    for (let col = 0; col < 11; col++) {
      c.save();
      c.translate(col * 100 + (row % 2) * 50, row * 100);
      if (motif === 'sprig') {
        c.rotate(row * 2 + col);
        path(c, 'M0 0 Q10 -28 28 -24 Q30 -4 0 0', '#8f585a88');
        blossom(c, -4, 3, row % 2 ? 15 : 21, '#fff6db', '#ca5865');
      } else {
        if (motif === 'wave') {
          for (const y of [0, 9, 18]) path(c, `M-50 ${y} Q0 ${y - 80} 50 ${y}`, '#f5edc641', 2);
          c.translate(0, 25);
        } else {
          path(c, 'M0 -75 L38 0 0 75 -38 0Z', '#dda34550', 1.5);
        }
        around(c, 4, () => path(c, 'M0 -3 Q-9 -8 0 -17 Q9 -8 0 -3', motif === 'wave' ? butter : '#d29c40a0'));
        spot(c, 0, 0, 3, motif === 'wave' ? '#0d5767' : '#c58339');
      }
      c.restore();
    }
  // Two short strips of ink along the opening body crease become cuffs.
  // These move with the rest of the print when turned or repositioned.
  for (const x of [0, 875]) {
    c.fillStyle = trim;
    c.fillRect(x, 475, 125, 42);
    c.fillStyle = gold;
    c.fillRect(x, 481, 125, 3);
    c.fillRect(x, 508, 125, 2);
    for (let i = 0; i < 5; i++) spot(c, x + 12 + 25 * i, 496, 3.8, butter);
  }
}

function sheet(id: string, name: string, note: string, ground: string, reverse: string, pattern: Pattern): PaperDesign {
  function front(c: Brush, n: number) {
    c.save();
    c.scale(n / 1000, n / 1000);
    const area = new Path2D();
    area.rect(0, 0, 1000, 1000);
    c.clip(area);
    pattern(c);
    c.restore();
  }
  return {
    id: 'moon-' + id,
    name,
    note,
    reverse,
    curation: 'experimental',
    placement: { kind: 'slide', limit: 0.25, frontGround: ground, backGround: reverse, front },
    drawFront(c, n) {
      solid(c, n, ground);
      front(c, n);
    },
    drawBack(c, n) {
      solid(c, n, reverse);
    },
  };
}

export const MOON_PAPERS: PaperDesign[] = [
  sheet('ivory', 'Winter silk', 'Gold quatrefoils on cream with a crimson lining', '#fff0cd', crimson, (c) =>
    brocade(c, 'petal', crimson),
  ),
  sheet(
    'persimmon',
    'Persimmon moon',
    'Gilt flower roundels and a narrow woven border',
    '#bb372a',
    '#712030',
    roundels,
  ),
  sheet('jade', 'Jade ripple', 'Shallow ripples on jade with a dark blue reverse', '#70c2ac', midnight, (c) =>
    brocade(c, 'wave', midnight),
  ),
  sheet('midnight', 'Two cranes', 'Ivory cranes passing the moon over a jade pond', '#21385a', '#207677', pond),
  sheet('shell', 'Peach pearl', 'Small cream flowers lined with mulberry', '#f7bcb5', mulberry, (c) =>
    brocade(c, 'sprig', mulberry),
  ),
  sheet('lilac', 'Evening orchard', 'A flowering bough across lilac paper', '#ae90b0', '#6e4767', orchard),
];
