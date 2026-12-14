import { kit, stream, type Context } from './cut';

/** Lantern lane. The existing paving slab, doorway and planter still belong
 * to the room and are laid down on this back sheet by the normal renderer. */
export function alley(g: Context) {
  const { box, cut, disc, poly, line, fade, halo, leaf, place, shadow, grain } = kit(g);
  const rand = stream(553),
    beam = '#424c4a',
    ink = '#283d41';
  box(fade(0, 587, '#648299', '#b9c7c5', '#ffe0b5'), 0, 0, 1200, 900);
  halo('#ffe5bfac', 707, 384, 308);
  // Distant roofs dissolve into the warm street mist.
  for (const [x, y, w] of [
    [441, 468, 214],
    [603, 451, 260],
    [793, 454, 211],
    [994, 405, 208],
  ]) {
    box('#acb8b4', x, y, w, 270);
    poly('#849e9e', x - 25, y + 1, x + 29, y - 40, x + w - 24, y - 40, x + w + 27, y + 5);
    box('#c4c5b5', x, y + 5, w, 8);
    for (let i = 11; i < w - 18; i += 29) box(i % 3 ? '#f6d9ae' : '#a2b5b0', x + i, y + 23, 19, 39);
  }
  box(fade(309, 650, '#f8dec400', '#fce4c499', '#d0c4ae'), 450, 309, 750, 341);
  box(fade(610, 900, '#b0b7af', '#7f989a', '#506e7b'), 0, 610, 1200, 300);
  for (let i = 0; i < 245; i++) {
    const x = rand() * 1200,
      y = 620 + rand() * 285;
    box(i % 3 ? '#f8ecda44' : '#48596044', x, y, 4 + rand() * 52, 1 + rand() * 1.6);
  }
  function eaves(x: number, y: number, w: number, h: number) {
    shadow(() => {
      box(ink, x + 13, y - 3, w - 26, 22);
      for (let j = 13; j < w - 31; j += 35) box('#7f7966', x + j, y, 16, 25);
      poly('#3c555c', x, y, x + 52, y - h, x + w - 57, y - h, x + w, y, x + w - 13, y + 11, x + 14, y + 11);
      for (let j = 0; j < w - 17; j += 24) {
        const d = x + j,
          u = d + 51 - (104 * j) / w;
        poly('#536f74', d, y, u, y - h, u + 10, y - h, d + 13, y);
        line('#8c9d9c', 2, d, y, u, y - h);
        disc('#30484d', d + 10, y, 11, 8);
        disc('#94a49b', d + 10, y - 2, 8, 5);
        disc('#40565b', d + 10, y, 7, 5);
      }
    }, 5);
  }
  // The close and distant façades overlap the skyline, leaving the centre open.
  box('#647476', 902, 340, 313, 317);
  for (let x = 930; x < 1200; x += 64) {
    box('#364d53', x, 354, 12, 281);
    box(fade(394, 519, '#e0996e', '#ffe3a1'), x + 16, 394, 45, 126);
    box('#7c7969', x + 36, 394, 4, 126);
  }
  for (const y of [368, 443, 515, 568, 625]) box('#3e5759', 902, y, 299, 9);
  eaves(869, 343, 448, 77);
  box('#999785', 0, 0, 482, 708);
  box(fade(97, 490, '#555c52', '#999785'), 0, 92, 220, 591);
  box('#556968', 0, 538, 223, 169);
  for (let i = 0; i < 224; i += 22) box('#435654', i, 523, 8, 185);
  for (const y of [517, 655, 686]) box(beam, 0, y, 224, 16);
  box(ink, 0, 181, 178, 319);
  box(fade(183, 488, '#d49363', '#ffda89', '#fad69d'), 0, 196, 163, 291);
  for (let i = 0; i < 160; i += 27) box(beam, i, 191, i % 3 === 0 ? 7 : 4, 302);
  for (const y of [244, 305, 365, 426]) box(beam, 0, y, 167, 6);
  box(beam, 0, 495, 190, 15);
  box(beam, 186, 62, 17, 642);
  box('#677876', 479, 93, 26, 563);
  eaves(-74, 74, 618, 105);

  function lantern(x: number, y: number, s: number) {
    place(x, y, 0, s, () => {
      halo('#ffab488c', 0, 0, 148);
      shadow(() => {
        cut(
          fade(-53, 55, '#cf4d39', '#ff9950', '#ffd674', '#e6613b'),
          'M-23 -55 Q-56 -26 -43 25 L-25 52 H25 L43 25 Q56 -26 23 -55Z',
        );
        for (let i = -44; i < 50; i += 10) {
          const w = 46 - i * i * 0.007;
          line('#a046343e', 2, -w, i, 0, i + 4, w, i);
        }
        line('#ffedb08c', 4, -16, -50, -23, -19, -23, 23, -14, 49);
        for (const j of [-61, 51]) box(ink, -26, j, 52, 11);
        line('#903e32', 5, 0, 62, 0, 106);
        disc('#ffc367', 0, 73, 6);
        poly('#b64435', -4, 83, 4, 83, 10, 113, -7, 113);
      });
    });
  }
  line(ink, 4, 103, 77, 103, 171);
  lantern(103, 221, 1.13);
  // A fine cord runs away from the eaves to the neighbouring shop.
  line(ink, 3, 477, 66, 563, 96, 659, 115, 772, 123, 904, 113, 1015, 88, 1210, 34);
  for (const [x, y, s] of [
    [561, 96, 0.6],
    [658, 115, 0.45],
    [751, 122, 0.32],
    [889, 114, 0.26],
    [992, 94, 0.23],
  ]) {
    line(ink, 2, x, y, x, y + 32);
    lantern(x, y + 27 + s * 61, s);
  }
  for (let i = 0; i < 47; i++)
    box('#ffcf8080', 54 + rand() * 68, 714 + rand() * 186, 3 + rand() * 48, 1 + rand() * 2);

  // Branches and bright camellias picked out against the window and the rain.
  function sprig(x: number, y: number, angle: number, size: number) {
    place(x, y, angle, size, () => {
      line('#45584c', 3, 0, 0, 4, -39, -6, -94);
      for (let j = 0; j < 9; j++) {
        const n = rand();
        leaf(
          ['#264d48', '#387165', '#668974', '#91a375'][Math.floor(n * 4)],
          j < 5 ? 3 : -2,
          -12 - j * 9,
          j % 2 ? -0.24 - rand() : 3.85 + rand(),
          0.9 + n * 0.75,
        );
      }
    });
  }
  function flower(x: number, y: number, s: number) {
    place(x, y, rand() * 3, s, () => {
      for (let i = 0; i < 7; i++) {
        const t = i * 0.898;
        disc(i % 2 ? '#e38071' : '#c95658', Math.cos(t) * 10, Math.sin(t) * 10, 12, 10, t);
      }
      disc('#f6ad86', 0, 0, 9, 10);
      disc('#ffc965', 0, 0, 6);
      disc('#fff0ba', 2, -2, 3);
    });
  }
  shadow(() => {
    cut(ink, 'M1200 28L1068 121L1010 231L1085 131L1200 69Z');
    for (let i = 0; i < 18; i++) sprig(1220 - 10 * i, 32 + 8 * i, -1.4 + rand() * 3.1, 1.38);
    for (let i = 0; i < 13; i++) sprig(1191 + rand() * 29, 38 + 21 * i, -1.7, 1.27);
    for (const [x, y, s] of [
      [1080, 107, 0.75],
      [1112, 151, 1],
      [1145, 236, 0.62],
      [1166, 213, 0.83],
    ])
      flower(x, y, s);
  });
  function plants(x: number, y: number, s: number) {
    place(x, y, 0, s, () => {
      disc('#25383a58', 0, 4, 92, 14);
      poly('#ad7052', -62, -92, 62, -92, 48, 0, -48, 0);
      box('#844e42', -65, -96, 130, 18);
      box('#dc966d', -66, -100, 132, 11);
      for (let j = 0; j < 21; j++) sprig(rand() * 87 - 46, -93, rand() * 2.25 - 1.125, 0.67 + rand() * 0.81);
      for (const [u, v, a] of [
        [-41, -157, 0.77],
        [11, -177, 0.93],
        [42, -150, 0.71],
        [-22, -113, 0.64],
      ])
        flower(u, v, a);
    });
  }
  shadow(() => {
    plants(67, 733, 0.88);
    plants(1146, 791, 1.13);
    for (let i = 0; i < 23; i++)
      sprig(i % 2 ? rand() * 140 : 1065 + rand() * 137, 953, rand() * 2.5 - 1.25, 1.2 + rand() * 0.8);
  });
  grain();
}

export function drizzle(g: Context, seconds: number) {
  const rand = stream(906),
    { line } = kit(g);
  g.save();
  for (let i = 0; i < 196; i++) {
    const depth = rand(),
      y = ((rand() * 930 + seconds * (130 + depth * 205)) % 930) - 21;
    const x = rand() * 1350 - 0.12 * y,
      length = 7 + 12 * depth;
    g.globalAlpha = 0.1 + 0.26 * depth;
    line('#fffff4', 0.72 + depth * 0.74, x, y, x - 0.12 * length, y + length);
  }
  for (let i = 0; i < 11; i++) {
    const age = (rand() + seconds * (0.58 + rand() * 0.4)) % 1,
      r = 3 + age * 22;
    g.globalAlpha = 0.65 * (1 - age);
    g.strokeStyle = '#fff7dc';
    g.lineWidth = 1.5;
    g.beginPath();
    g.ellipse(145 + rand() * 908, 846 + rand() * 54, r, 0.15 * r, 0, 0, 2 * Math.PI);
    g.stroke();
  }
  g.restore();
}
