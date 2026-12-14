import { kit, stream, type Context } from '../atmosphere/cut';

// Light from the moon, the far house and the lantern falls in three separate
// paths. The middle distance stays light enough to frame a dark paper bun.
function evening(g: Context) {
  const { box, cut, disc, line, poly, place, fade, halo, shadow } = kit(g);
  const rand = stream(395);
  box(fade(0, 465, '#18304c', '#305472', '#7d989e', '#dcc3aa', '#ffe3bd'), 0, 0, 1200, 900);
  for (let i = 0; i < 54; i++) {
    const x = rand() * 1200,
      y = rand() * 278;
    if (Math.hypot(x - 778, y - 155) < 91) continue;
    if (i % 8 === 1) {
      halo('#ffdfa778', x, y, 12);
      poly(
        '#ffebc5',
        x,
        y - 5,
        x + 1,
        y - 1,
        x + 4,
        y,
        x + 1,
        y + 1,
        x,
        y + 5,
        x - 1,
        y + 1,
        x - 4,
        y,
        x - 1,
        y - 1,
      );
    } else disc('#fff7d6', x, y, 0.4 + rand() * 0.98);
  }
  halo('#f2c08538', 778, 155, 245);
  halo('#fff8bc55', 778, 155, 132);
  disc(fade(67, 240, '#fff9d9', '#ffe8a6'), 778, 155, 85);
  disc(fade(69, 239, '#fff9db', '#fff0ba'), 778, 153, 84, 83);
  poly('#e8d3bb75', 278, 131, 429, 116, 487, 118, 571, 132, 516, 130, 490, 135);
  poly('#f2d2aa95', 538, 201, 636, 196, 700, 185, 741, 188, 825, 198);
  poly('#f3debdad', 677, 217, 782, 206, 826, 200, 874, 201, 981, 218);
  poly('#fff3d759', 890, 112, 995, 99, 1134, 108, 1005, 107);
  for (const [x, y, s] of [
    [497, 169, 0.52],
    [462, 188, 0.37],
    [540, 159, 0.38],
  ]) {
    place(x, y, -0.22, s, () => cut('#293951', 'M-21 -8 Q-10 -10 0 -2 Q13 -14 24 -10 Q11 -8 0 4 Q-9 -5 -21 -8'));
  }
  // Indigo cut mountains and the receding edge of a lake.
  shadow(
    () =>
      poly(
        '#8b939b',
        0,
        303,
        180,
        234,
        305,
        315,
        348,
        298,
        446,
        369,
        519,
        352,
        667,
        406,
        772,
        352,
        802,
        354,
        864,
        305,
        904,
        293,
        946,
        251,
        1081,
        322,
        1147,
        308,
        1200,
        267,
        1200,
        601,
        0,
        601,
      ),
    2,
  );
  poly('#738397', 640, 422, 806, 357, 864, 305, 904, 293, 946, 251, 919, 311, 867, 332, 828, 380);
  poly(
    '#657b90',
    0,
    315,
    143,
    275,
    248,
    329,
    304,
    354,
    347,
    333,
    440,
    389,
    531,
    404,
    641,
    456,
    748,
    416,
    799,
    417,
    924,
    369,
    1007,
    298,
    1033,
    289,
    1200,
    373,
    1200,
    590,
    0,
    590,
  );
  poly(
    '#5a7083',
    110,
    408,
    239,
    378,
    288,
    392,
    316,
    390,
    397,
    432,
    455,
    422,
    604,
    470,
    648,
    470,
    723,
    481,
    962,
    401,
    1010,
    406,
    1200,
    309,
    1200,
    565,
    110,
    565,
  );
  box(fade(280, 505, '#f9e2c100', '#e2d3c25a', '#ffecceca'), 0, 280, 1200, 225);
  // Folds of mist along the valleys.
  poly('#ffe6cc55', 620, 408, 829, 377, 939, 375, 1037, 381, 823, 390);
  poly('#e5d9c755', 203, 361, 352, 352, 428, 373, 539, 396);
  for (let i = 0; i < 148; i++) {
    const x = i * 8.5,
      y = 490 + Math.sin(x / 85) * 9 + rand() * 8;
    disc(i % 3 === 1 ? '#919b98' : '#869799', x, y, 8 + rand() * 24, 10 + rand() * 15);
  }
  box('#879a9b', 0, 495, 1200, 200);
  // Tiled roofs along the water, curved gables above the cream paper windows.
  function hall(x: number, y: number, s: number, c: string, lit: boolean) {
    place(x, y, 0, s, () => {
      box(c, -123, 0, 246, 91);
      box('#edce9d', -123, 82, 246, 4);
      for (let i = -2; i <= 2; i++) {
        const a = i * 46;
        box(lit ? fade(15, 72, '#d39059', '#ffeea7') : '#dac8ac', a - 18, 12, 36, 64);
        for (let j = -1; j <= 1; j++) box(c, a + 9 * j - 1, 12, 2, 64);
        for (const h of [21, 57, 68]) box(c, a - 18, h, 36, 2);
        box('#6e4b3954', a + 19, 9, 6, 69);
        box('#cc995c', a + 22, 9, 2, 69);
        box('#9a6b4f', a - 22, 9, 44, 5);
        box('#c79867', a - 22, 4, 44, 3);
      }
      box('#788888', -143, 88, 286, 9);
      box('#bcc1ae', -154, 95, 308, 6);
      cut(c, 'M-164 -14 Q-109 -6 -71 -60 Q0 -51 71 -60 Q109 -6 164 -14 L150 0 Q0 26 -150 0 Z');
      cut(
        '#acc0b54f',
        'M-150 -13 Q-104 -6 -71 -58 L-55 -16 Q1 -15 55 -16 L71 -58 Q-16 -53 -71 -58 Q-89 -27 -150 -13',
      );
      for (let i = -13; i <= 13; i++) {
        const t = i / 13;
        line('#d6dcd334', 1.6, 74 * t, -56, 144 * t, 4 - 12 * t * t);
      }
      cut(c, 'M-90 -70 Q0 -59 90 -70 L85 -59 Q0 -49 -85 -59Z');
      cut('#b4c3bd', 'M-90 -70 Q0 -59 90 -70 L87 -67 Q0 -56 -87 -67Z');
      cut('#cedccf', 'M-167 -16 Q0 13 167 -16 L162 -11 Q0 19 -162 -11Z');
      if (lit) halo('#ffbd5670', 0, 45, 112);
    });
  }
  hall(485, 479, 0.45, '#6f7f87', false);
  hall(719, 479, 0.35, '#74828a', false);
  hall(921, 467, 0.53, '#5a727c', true);
  hall(1130, 474, 0.48, '#5a727c', false);
  box(fade(420, 551, '#fff5dc00', '#e9dfbfd6'), 0, 420, 1200, 132);
  hall(336, 465, 0.87, '#394e5c', true);
  hall(1185, 467, 0.89, '#394e5c', true);
  for (let i = 0; i < 90; i++) {
    const x = 15 * i;
    if (x > 236 && x < 427) continue;
    const y = 557 + Math.sin(x / 70) * 6 + rand() * 7;
    disc(i % 3 === 0 ? '#517677' : '#618181', x, y, 9 + rand() * 19, 8 + rand() * 22);
  }
  box('#567477', 0, 562, 1200, 90);
  box(fade(570, 719, '#8b9da1', '#68858e', '#335565'), 0, 571, 1200, 160);
  for (let i = 0; i < 205; i++) {
    const x = rand() * 1200,
      y = 572 + rand() * 140;
    box(i % 3 === 1 ? '#303c513d' : '#fef4d444', x, y, 3 + rand() * 73, 0.6 + rand() * 1.5);
  }
  for (const x of [336, 768, 1165]) {
    for (let i = 0; i < 42; i++) {
      const y = 572 + rand() * 112;
      box(i % 3 ? '#ffe8a187' : '#f5b8759e', x - 53 + rand() * 83, y, 4 + rand() * 43, 1 + rand() * 2.3);
    }
  }
  // Shore, folded rushes and lily pads.
  for (const [x, y] of [
    [250, 656],
    [368, 689],
    [823, 636],
    [1108, 663],
    [940, 602],
  ]) {
    for (let i = 0; i < 7; i++) {
      const a = x + rand() * 120 - 60,
        b = y + rand() * 16;
      disc('#173f4e77', a + 3, b + 4, 22, 5);
      disc(i % 2 ? '#30605e' : '#355452', a, b, 23, 5.5);
      line('#cfd596aa', 1.5, a - 18, b - 3, a - 6, b - 5, a + 6, b - 5);
    }
    for (let j = 0; j < 5; j++)
      disc(j % 2 ? '#ffc6af' : '#fff3dc', x + 4 * (j - 2), y + 2, 3.9, 8, (j - 2) * 0.58);
    disc('#ea9d55', x, y + 5, 4, 2.4);
  }
}

// A magpie and persimmon branch above the clothes stand.
function bough(g: Context) {
  const { poly, line, cut, disc, place, leaf, shadow } = kit(g);
  const rand = stream(371);
  const twig = '#342f35';
  poly(
    twig,
    1210,
    6,
    1160,
    40,
    1114,
    121,
    1030,
    160,
    973,
    155,
    897,
    184,
    971,
    167,
    1032,
    174,
    1120,
    136,
    1204,
    90,
  );
  poly(twig, 1179, 76, 1085, 55, 1021, 73, 936, 68, 881, 51, 933, 62, 1022, 65, 1079, 43, 1192, 51);
  line(twig, 4, 1160, 107, 1173, 180, 1145, 226, 1124, 237);
  line(twig, 3, 1173, 183, 1085, 232, 1019, 236, 996, 248);
  line(twig, 3, 1095, 135, 1038, 123, 979, 135);
  line(twig, 4, 1158, 58, 1095, 11, 1020, -6);
  for (const [x, y] of [
    [1160, 172],
    [1145, 224],
    [1087, 232],
    [1022, 235],
    [1080, 47],
    [1113, 70],
    [958, 63],
    [931, 61],
    [1070, 137],
    [1155, 27],
    [1096, 12],
    [1035, 126],
    [939, 176],
    [1040, 163],
  ]) {
    for (let i = 0; i < 5; i++) {
      leaf(
        ['#192f36', '#345559', '#466660', '#2c4e4c', '#be743d'][i],
        x,
        y,
        1.28 * i + rand(),
        0.8 + rand() * 1.18,
      );
    }
  }
  for (const [x, y, s] of [
    [1125, 247, 1.04],
    [1070, 249, 0.8],
    [1154, 257, 0.78],
    [1050, 157, 0.9],
    [945, 183, 0.61],
    [928, 76, 0.68],
    [1003, 81, 0.78],
    [1179, 189, 0.9],
  ]) {
    place(x, y, 0, s, () => {
      line(twig, 2.5, 0, -15, 0, 11);
      disc('#b84726', 0, 17, 16, 15);
      disc('#ef7b31', -1.5, 14.5, 14.5, 13);
      disc('#ffbe66', -9, 11, 2.5, 4, 0.6);
      poly('#463c36', 0, 1, 11, 1, 6, 5, 1, 6, 0, 9, -3, 5, -11, 5, -7, 2);
    });
  }
  shadow(
    () =>
      place(986, 150, -0.07, 1.22, () => {
        poly('#17273a', 12, -13, 42, -35, 109, -59, 69, -34, 29, -15);
        poly('#365779', 30, -19, 73, -31, 110, -53, 45, -31);
        line('#172739', 3, 0, -13, 4, 10, -1, 12);
        line('#172739', 3, 11, -13, 15, 8, 10, 12);
        cut('#101f32', 'M-22 -40 Q-11 -38 6 -28 L47 -33 L24 -12 Q7 4 -9 -3 Q-23 -11 -22 -40Z');
        cut('#f0ebd6', 'M-18 -17 Q-11 -12 -1 -22 L22 -11 Q-6 10 -18 -17');
        cut('#2d5269', 'M-13 -30 Q-1 -40 36 -24 L6 -12 Q-2 -21 -13 -30');
        poly('#f7efda', -11, -28, -6, -32, 8, -30, 11, -26, 0, -23);
        disc('#101f32', -17, -37, 12, 12);
        poly('#101f32', -26, -41, -44, -38, -25, -35);
        disc('#f2bd66', -22, -39, 1.5);
      }),
    2,
  );
}

function veranda(g: Context) {
  const { box, cut, disc, poly, line, place, fade, halo, shadow } = kit(g);
  const rand = stream(943);
  // Pine boards. Project the lit paper door and its muntins onto the floor.
  box('#493126', 0, 701, 1200, 199);
  const deck = fade(700, 900, '#d7bb8f', '#ead2a8', '#bf976a');
  for (let i = 0; i < 6; i++) {
    const a = 700 + 21 * i + 3 * i * i,
      b = 700 + 21 * (i + 1) + 3 * (i + 1) ** 2;
    box(deck, 0, a, 1200, b - a);
    box(i % 2 ? '#41272214' : '#fff3bc22', 0, a, 1200, b - a);
    box('#815b4299', 0, a, 1200, 1.6);
    box('#fff4d380', 0, a + 1.6, 1200, 1.4);
    for (let j = 0; j < 85; j++)
      box(
        rand() > 0.4 ? '#71473323' : '#fff1cd8a',
        rand() * 1200,
        a + 3 + rand() * (b - a - 4),
        12 + rand() * 106,
        rand() * 0.9 + 0.3,
      );
    for (let j = 0; j < 3; j++) {
      const x = i % 2 ? j * 550 + 38 : j * 550 + 363,
        x2 = x + (x - 600) * 0.08;
      line('#80583f8c', 1.6, x, a, x2, b);
      for (const dx of [-10, 10]) disc('#7d5e4991', (x + x2) / 2 + dx, (a + b) / 2, 1.5);
    }
  }
  poly('#452b3931', 0, 703, 1200, 703, 1200, 711, 460, 706, 730, 900, 0, 900);
  for (let i = 0; i < 7; i++)
    poly('#fff3bd73', i * 26, 703, i * 26 + 22, 703, i * 26 + 394, 900, i * 26 + 354, 900);
  // Backlit geometric lattice. A diamond marks every crossing.
  const frame = '#4f3028',
    sheen = '#926244',
    ink = '#342630';
  box(ink, 0, 0, 247, 711);
  box(sheen, 0, 195, 212, 504);
  for (const x of [-24, 92]) {
    box(frame, x, 212, 114, 471);
    box(fade(214, 594, '#ae6746', '#ffba63', '#ffe59b', '#ffc274'), x + 8, 241, 98, 358);
    g.save();
    g.beginPath();
    g.rect(x + 8, 241, 98, 358);
    g.clip();
    const bar = '#643f30';
    for (let y = 241; y < 622; y += 50)
      for (let a = x + 8; a < x + 104; a += 50) {
        line(
          bar,
          3,
          a + 15,
          y,
          a + 35,
          y,
          a + 50,
          y + 15,
          a + 50,
          y + 35,
          a + 35,
          y + 50,
          a + 15,
          y + 50,
          a,
          y + 35,
          a,
          y + 15,
          a + 15,
          y,
        );
        line('#7c4531', 2, a + 15, y, a + 15, y + 50);
        line('#7c4531', 2, a + 35, y, a + 35, y + 50);
        line('#7c4531', 2, a, y + 35, a + 50, y + 35);
        line('#7c4531', 2, a, y + 15, a + 50, y + 15);
      }
    g.restore();
    for (const y of [246, 443, 592]) box(frame, x + 5, y, 104, 8);
    box(sheen, x + 10, 614, 94, 61);
    box('#6e3b2a', x + 14, 617, 88, 54);
    for (let j = 0; j < 8; j++) box('#3e292748', x + 18 + j * 11, 617, 0.8, 54);
  }
  disc(ink, 91, 454, 13, 18);
  g.strokeStyle = '#daa755';
  g.lineWidth = 3;
  g.beginPath();
  g.ellipse(91, 466, 10, 12, 0, 0, 2 * Math.PI);
  g.stroke();
  disc('#f1c36b', 91, 453, 4);
  box('#342729', 0, 686, 242, 21);
  box('#aa7051', 0, 688, 238, 6);
  shadow(() => {
    box(fade(18, 720, '#342429', '#774232', '#452b26'), 207, 0, 47, 703);
    box('#b57545', 249, 0, 6, 702);
    box('#462832', 205, 0, 7, 711);
    for (let i = 0; i < 10; i++) box('#dd814a33', 215 + rand() * 31, 201 + rand() * 221, 1, 120 + rand() * 152);
    box('#59504a', 198, 654, 67, 52);
    box('#81746b', 201, 658, 60, 43);
    box('#bcb19a', 251, 659, 10, 43);
    box('#d0b88c', 199, 655, 67, 6);
  }, 5);
  // Painted brackets under the tiled eave.
  const jade = '#234946',
    cream = '#f5c281',
    red = '#9a4030';
  box('#372328', 0, 84, 252, 136);
  poly(jade, 186, 100, 367, 100, 352, 144, 330, 156, 305, 156, 272, 197, 197, 197);
  poly(sheen, 240, 180, 300, 121, 319, 143, 272, 196);
  for (const [x, y, w] of [
    [173, 186, 106],
    [149, 162, 148],
    [127, 136, 191],
    [98, 108, 237],
  ]) {
    box(ink, x, y, w, 21);
    box(red, x + 3, y, w - 5, 15);
    box(cream, x + 3, y + 1, w - 5, 3);
    box('#33918a', x + 4, y + 6, w - 6, 6);
  }
  box('#245153', 0, 133, 225, 60);
  for (const x of [0, 56, 112, 168, 224])
    place(x, 163, 0, 1, () => {
      poly('#142f39', -26, 0, 0, -25, 26, 0, 0, 25);
      for (let j = 0; j < 8; j++)
        place(0, 0, j * 0.785, 1, () => {
          disc(j % 2 ? '#d9784a' : '#ebc18b', 0, 11, 4.5, 8);
          disc(red, 0, 10, 2, 6);
        });
      disc('#628b6f', 0, 0, 7.5);
      disc('#fad386', 0, 0, 4);
    });
  for (const y of [133, 191]) box('#edb460', 0, y, 229, 3);
  // Receding tile courses, hand-shaped end discs and the upturned eave.
  shadow(() => {
    cut('#19343a', 'M0 -8H261 Q342 70 446 47 Q394 100 285 126 L0 141Z');
    cut('#49847a', 'M0 118 Q333 126 440 53 Q334 137 0 135Z');
    cut('#f2bf72', 'M0 116 Q316 121 445 49 Q329 125 0 121Z');
    cut('#263442', 'M0 0H273 Q362 56 452 36 Q329 123 0 110Z');
    for (let i = 0; i < 19; i++) {
      const t = i / 18,
        x = t * 414,
        y = 104 - 51 * t ** 4;
      const a = x * 0.61;
      cut(
        '#42565b',
        `M${a} -8 Q${x - 49 * t} ${y - 25} ${x - 9} ${y} L${x + 10} ${y} Q${x - 23 * t} ${y - 21} ${a + 11} -8Z`,
      );
      disc('#8c9690', x, y, 10, 9);
      disc('#273d4a', x, y, 9, 8);
      for (let j = 0; j < 6; j++) disc('#798781', x + 4 * Math.cos(j * 1.047), y + 4 * Math.sin(j * 1.047), 1.7);
      disc('#acaa92', x, y, 1.7);
    }
  }, 5);
  // A hanging lantern with translucent panels and silk tassels.
  place(349, 237, 0, 1, () => {
    line('#2c2531', 4, 0, -127, 0, -42);
    halo('#ffa22b80', 0, 13, 138);
    halo('#ffca5880', 0, 5, 92);
    for (let j = -4; j <= 4; j++) line(j % 2 ? '#b8402b' : '#dc622e', 2.6, j * 0.8, 64, j * 2.2, 105 + (j % 3));
    disc('#772e2d', 0, 62, 6, 11);
    disc(cream, 0, 60, 4);
    poly(
      fade(-53, 59, '#bd3c22', '#ff9134', '#fff2a0', '#e75025'),
      -25,
      -49,
      25,
      -49,
      35,
      -31,
      35,
      33,
      25,
      50,
      -25,
      50,
      -35,
      33,
      -35,
      -31,
    );
    poly('#ffed9170', -13, -48, 13, -48, 18, -31, 18, 32, 13, 50, -13, 50, -18, 32, -18, -31);
    poly('#84332454', -25, -49, -13, -49, -17, -33, -17, 32, -13, 49, -25, 49, -35, 33, -35, -31);
    for (let i = -6; i <= 6; i++) line('#c943294a', 0.9, -35, i * 5, 35, i * 5);
    box(ink, -26, -55, 52, 10);
    box(ink, -24, 45, 48, 10);
    for (const y of [-54, 46]) box('#b78440', -23, y, 46, 2);
    disc('#382421', 0, -59, 5);
    halo('#fff4b05c', 1, 0, 48);
  });
}

export function backdrop(g: Context) {
  g.save();
  evening(g);
  bough(g);
  veranda(g);
  kit(g).grain();
  g.restore();
}

// A single foreground cutout for drawing and picking. The
// anchoring shadow does not block the dress.
const width = 343,
  top = 480;
let mask: Uint8ClampedArray | undefined;
export function covers(x: number, y: number) {
  if (!mask || x < 0 || x >= width || y < top || y >= 900) return false;
  return mask[((Math.floor(y) - top) * width + Math.floor(x)) * 4 + 3] >= 128;
}
export function foreground(target: Context) {
  const tile = document.createElement('canvas');
  tile.width = width;
  tile.height = 900 - top;
  const g = tile.getContext('2d')!;
  g.translate(0, -top);
  const { disc, box, cut, place, poly, line, leaf, fade, shadow } = kit(g);
  const rand = stream(37);
  g.save();
  disc('#36223748', 134, 830, 151, 19);
  disc('#36223777', 113, 825, 71, 11);
  shadow(() => {
    const ink = '#1b4e54';
    for (const [x, y] of [
      [24, 536],
      [72, 596],
      [143, 527],
      [201, 550],
      [273, 604],
      [218, 642],
      [-9, 623],
    ]) {
      line(ink, 4, 117, 694, x * 0.8 + 28, y + 32, x, y);
      for (let i = 0; i < 11; i++) {
        const t = 0.05 + rand() * 0.64;
        const a = 117 * t + (1 - t) * x,
          b = 694 * t + (1 - t) * y;
        leaf(
          ['#2c5950', '#3e7869', '#124251', '#849358'][i % 4],
          a,
          b,
          i % 2 === 0 ? rand() * 0.8 - 1.2 : rand() * 0.8 - 3,
          1.2 + rand() * 0.7,
        );
      }
    }
    for (const [x, y, size] of [
      [-4, 611, 0.9],
      [39, 536, 1.0],
      [139, 522, 0.68],
      [74, 599, 1.15],
      [197, 572, 0.95],
      [266, 607, 0.72],
      [180, 639, 0.66],
    ]) {
      place(x, y, rand(), size, () => {
        for (let k = 0; k < 2; k++) {
          for (let j = 0; j < 11; j++)
            place(0, 0, (j * Math.PI * 2) / 11 + k * 0.26, 1 - k * 0.34, () => {
              cut(
                ['#f4a562', '#f8c670', '#ffe095', '#ffd885'][Math.floor(rand() * 4)],
                'M0 1Q-11 -18 -6 -29 L-1 -34 L3 -32 L6 -30 Q12 -14 0 1',
              );
              line('#d4563789', 1, 0, -4, 0, -21);
            });
        }
        disc('#bd572d', 0, 0, 10);
        for (let j = 0; j < 18; j++) {
          const t = rand() * 6.28,
            r = rand() * 9;
          disc(j % 2 ? '#f8b84f' : '#e37a33', Math.sin(t) * r, Math.cos(t) * r, 1.5);
        }
      });
    }
    // The pale moon jar carries a single indigo sprig.
    cut(
      fade(653, 829, '#b7cabc', '#fff7d7', '#e6e6ce', '#a6bbb9'),
      'M66 648H161V665 C234 687 217 784 163 814V827H65V816 C-12 776 5 688 66 666Z',
    );
    cut('#55727737', 'M66 648H161V662Q125 669 81 676C24 719 67 818 163 814V827H65V816 C-12 776 5 688 66 666Z');
    box('#e2ded0', 59, 644, 108, 14);
    box('#fef7db', 60, 644, 107, 4);
    box('#80978b', 63, 657, 101, 2);
    box('#88a49e', 63, 818, 103, 6);
    poly('#77888565', 65, 816, 132, 820, 166, 814, 166, 817, 64, 820);
    g.save();
    g.shadowColor = 'transparent';
    cut('#375d71', 'M62 786Q81 742 146 705 Q87 744 62 786');
    for (const [x, y, r] of [
      [81, 755, -1.87],
      [107, 735, -1.22],
      [118, 727, 0.63],
      [132, 714, -0.12],
      [89, 750, 0.55],
      [74, 765, -2.05],
    ]) {
      leaf('#375d71', x, y, r, 0.66);
    }
    for (const [x, y] of [
      [146, 706],
      [131, 714],
      [154, 719],
    ]) {
      for (let i = 0; i < 5; i++) disc('#466687', x + Math.sin(i * 1.256) * 4, y + Math.cos(i * 1.256) * 4, 3.1);
      disc('#f7dba7', x, y, 1.8);
    }
    g.restore();
  }, 3);
  for (const [x, y, a] of [
    [218, 849, 0.1],
    [248, 804, -0.6],
    [312, 860, 0.4],
    [87, 879, -0.4],
    [296, 820, 0.7],
  ]) {
    disc('#91463351', x + 2, y + 3, 10, 4, a);
    disc('#dfa159', x, y, 10, 4, a);
  }
  g.restore();
  const ink = g.getImageData(0, 0, tile.width, tile.height);
  mask = ink.data;
  for (let i = 0; i < mask.length; i += 4) {
    if (mask[i + 3] === 0) continue;
    const fibre = (rand() + rand() - 1) * 13;
    for (let channel = 0; channel < 3; channel++) mask[i + channel] += fibre;
  }
  g.putImageData(ink, 0, 0);
  target.drawImage(tile, 0, top);
}
