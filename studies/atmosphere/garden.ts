import { kit, stream, type Context } from './cut';

/** Several receding cut ridges, a pool, and branches framing the pavilion.
 * The old mossy patch, path, twig, posts and roof still sit on top. */
export function garden(g: Context) {
  const { box, cut, disc, poly, line, place, shadow, leaf, fade, halo, grain } = kit(g);
  const r = stream(152),
    bark = '#513f3b',
    bronze = '#955043';
  box(fade(0, 492, '#c9c8bf', '#f7e1c4', '#ffeac5'), 0, 0, 1200, 900);
  halo('#fff3ceac', 1016, 150, 200);
  disc('#df815f', 1016, 150, 68);
  // Slivers of paper across the sun and two tiny swallows.
  poly('#fbe9cdcf', 840, 175, 936, 162, 1081, 160, 1089, 167, 1199, 173, 1047, 180);
  poly('#f1dcc48a', 280, 89, 486, 70, 634, 76, 720, 87);
  poly('#fff0d5b3', 1021, 140, 1200, 124, 1200, 137);
  for (const [x, y, size] of [
    [839, 113, 1.05],
    [883, 88, 0.72],
  ]) {
    place(x, y, -0.14, size, () => cut('#665349', 'M-22 -9 Q-8 -9 0 -1 Q10 -12 25 -10 Q9 -6 0 4 Q-9 -5 -22 -9'));
  }
  shadow(
    () =>
      poly(
        '#c2c4b5',
        0,
        298,
        113,
        269,
        255,
        310,
        422,
        283,
        660,
        316,
        798,
        262,
        849,
        253,
        958,
        290,
        1023,
        254,
        1149,
        216,
        1200,
        221,
        1200,
        531,
        0,
        531,
      ),
    2,
  );
  poly('#b2bdae', 0, 381, 146, 336, 290, 303, 520, 411, 898, 337, 1047, 390, 1200, 322, 1200, 548, 0, 548);
  poly('#a1afa0', 0, 400, 155, 387, 431, 440, 634, 420, 809, 451, 955, 408, 1200, 381, 1200, 549, 0, 549);
  box(fade(284, 526, '#f4ebce00', '#faf0dbba'), 0, 284, 1200, 260);
  // Tree line along the opposite bank.
  for (let i = 0; i < 42; i++) {
    const x = i * 31,
      h = (1.5 + Math.cos(i * 0.15)) * (20 + r() * 30);
    disc(i % 3 === 1 ? '#92a596' : '#9cae9f', x, 552, 24 + r() * 57, h);
  }
  box(fade(463, 543, '#fbebcc00', '#e9debf9c'), 0, 463, 1200, 80);
  box(fade(543, 770, '#cad3bb', '#8faea2', '#547c74'), 0, 543, 1200, 357);
  for (let i = 0; i < 113; i++) {
    const x = r() * 1200,
      y = 547 + 170 * r();
    box(i % 2 ? '#fef3cd6d' : '#5b82792f', x, y, 6 + r() * 81, r() * 2 + 0.55);
  }
  for (let i = 0; i < 24; i++) {
    box('#ffe0a679', 957 + r() * 91, 549 + r() * 150, 15 + r() * 46, 0.5 + 1.7 * r());
  }
  // Garden banks and a stone lantern.
  poly('#657d68', 0, 589, 110, 630, 268, 626, 622, 695, 916, 716, 1200, 649, 1200, 900, 0, 900);
  poly('#8d9d79', 0, 689, 251, 710, 773, 757, 912, 763, 1160, 699, 1200, 703, 1200, 900, 0, 900);
  poly('#93a68b', 0, 817, 694, 833, 992, 801, 1200, 769, 1200, 900, 0, 900);
  place(1057, 715, 0, 0.81, () => {
    disc('#4f6156', 3, 0, 74, 10);
    shadow(() => {
      poly('#778478', -66, 0, -55, -16, -27, -22, -21, -37, 23, -37, 28, -22, 56, -17, 67, 0);
      box('#919c88', -21, -118, 42, 92);
      box('#69766b', 8, -118, 13, 92);
      poly('#576860', -63, -127, 62, -127, 48, -105, 25, -97, -29, -97, -53, -105);
      box('#95a08a', -40, -185, 80, 62);
      box('#617066', 20, -185, 20, 62);
      box('#fbd295', -27, -179, 38, 48);
      box('#f3bd82', 24, -179, 11, 48);
      box('#7c7b62', -10, -179, 4, 48);
      box('#7c7b62', -27, -157, 38, 4);
      poly('#485d56', -86, -186, -47, -201, -20, -216, 21, -216, 53, -198, 86, -186, 62, -179, -64, -179);
      poly('#718777', -86, -186, -20, -216, 4, -216, 16, -189, -64, -179);
      box('#50685c', -19, -222, 38, 7);
      disc('#637768', 0, -234, 14);
    });
    halo('#ffcf6c70', -3, -156, 52);
  });
  // Plum flowers on a dark, angular bough. Each petal has a tiny fold line.
  function flower(x: number, y: number, s: number, tint: number) {
    const name = ['#efb1a9', '#faeae0', '#d97482', '#eca2a6'][tint];
    place(x, y, r() * 2, s, () => {
      shadow(() => {
        for (let j = 0; j < 5; j++) {
          g.rotate(Math.PI * 0.4);
          cut(name, 'M0 0Q-15 -4 -12 -16 Q-8 -25 0 -25 Q11 -25 13 -16 Q14 -5 0 0Z');
          line('#fff7df7a', 1.5, 0, -4, -2, -19);
        }
      }, 1.1);
      disc('#ac4e51', 0, 0, 6);
      for (let k = 0; k < 8; k++) {
        g.rotate(Math.PI / 4);
        line('#984441', 0.95, 0, -1, 1, -11);
        disc('#edbc66', 1, -11, 1.75);
      }
    });
  }
  const twigs = [
    [-15, 98, 117, 70, 206, 86, 310, 60, 356, 22],
    [112, 66, 169, 28, 211, 9, 252, -8],
    [218, 82, 325, 101, 400, 94],
    [85, 81, 147, 148, 211, 138, 259, 116],
    [-12, 153, 106, 201, 148, 251, 154, 313],
    [113, 206, 189, 192, 208, 169],
    [1221, 22, 1154, 48, 1100, 37, 1061, 39],
    [1166, 42, 1150, 113, 1117, 164],
    [1234, 331, 1198, 306, 1152, 251, 1144, 209],
  ];
  shadow(() => {
    poly(bark, 0, 75, 111, 66, 213, 79, 305, 60, 213, 93, 106, 79, 0, 109);
    poly(bark, 0, 135, 112, 199, 148, 252, 108, 209, 0, 161);
    poly(bark, 1200, 20, 1155, 45, 1100, 37, 1154, 56, 1200, 43);
    for (const pts of twigs) {
      for (let i = 2; i < pts.length; i += 2)
        line(bark, (pts.length - i) * 0.93, pts[i - 2], pts[i - 1], pts[i], pts[i + 1]);
    }
  });
  for (const pts of twigs) {
    for (let k = 2; k < pts.length; k += 2) {
      const x = pts[k],
        y = pts[k + 1],
        s = r() * 0.32 + 0.44;
      line(bronze, 1.5, x, y, x - 9, y - 17);
      disc(bronze, x - 9, y - 17, 4, 7, -0.4);
      leaf('#737f56', x + 5, y, 0.4 + r() * 2, 0.66);
      flower(x + 15, y + 9, s * 0.75, 0);
      flower(x, y - 1, s, Math.floor(r() * 4));
    }
  }
  // Sprays at the feet of the garden beyond the existing paving.
  for (let j = 0; j < 24; j++) {
    const x = j < 9 ? j * 20 - 26 : 1200 - (j - 9) * 23;
    const y = 930 - Math.abs(x - 594) * 0.13 + r() * 34;
    const t = (x > 600 ? -1.8 : -1.14) + r() * 1.35 - 0.7;
    place(x, y, t, 0.8 + r(), () => {
      line('#355750', 2, 0, 0, 65, 0);
      for (let i = 0; i < 5; i++) {
        leaf('#466655', i * 13, 0, -0.32, 1.16);
        leaf('#78916a', i * 13, 0, 1.1, 1.21);
      }
      leaf('#bec077', 59, 0, 0.4, 1.2);
    });
  }
  for (let n = 0; n < 39; n++) disc(n % 2 ? '#e8a699' : '#faddbf', r() * 1200, 734 + r() * 159, 5, 2.35, r() - 0.5);
  grain();
}
