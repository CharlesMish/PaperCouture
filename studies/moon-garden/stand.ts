import { kit, type Context } from '../atmosphere/cut';

// Both rails are part of the same wooden frame, fixed in stage coordinates.
type Hanging = { chima: boolean; jeogori: boolean };
const mid = 1010;
const jacket = 300;
const skirt = 428;
const bronze = '#6b3925',
  gold = '#d69a49',
  light = '#ffdb84',
  wood = '#764031',
  dark = '#45262b',
  red = '#9f5331',
  cream = '#e69757';

function corner(g: Context) {
  const { cut, disc } = kit(g);
  cut(dark, 'M0 0H54L48 8Q30 7 25 24Q9 27 9 45L0 53Z');
  cut(wood, 'M0 0H47L45 4Q27 4 22 20Q5 21 6 41L0 45Z');
  cut(gold, 'M0 0H31Q18 7 17 15Q6 16 0 30Z');
  disc(bronze, 6, 6, 3);
  disc(light, 5, 5, 1.6);
}

function tassel(g: Context) {
  const { disc, line, poly, place, box } = kit(g);
  line(bronze, 2.5, 0, 0, -5, 20, 0, 33, 5, 20, 0, 0);
  for (let i = -5; i <= 5; i++) {
    line(i % 2 ? '#8e2932' : '#c3432b', 2, -0.78 * i, 51, -i * 1.72, 94 - Math.abs(i) * 0.6);
  }
  disc('#bd482f', 0, 48, 5.6, 8.8);
  box(gold, -5, 47, 10, 3);
  for (let i = 0; i < 4; i++)
    place(0, 33, ((i + 0.5) * Math.PI) / 2, 1, () => {
      poly('#8f2a35', -4, 0, -4, 9, 0, 14, 4, 9, 4, 0);
      poly('#db652c', -3, 3, -3, 8, 0, 12, 3, 8, 3, 3);
      poly(dark, -1.3, 3, -1.3, 9, 1.3, 9, 1.3, 3);
    });
  disc('#25635a', 0, 33, 6);
  disc('#e6b75e', 0, 33, 3);
  disc('#ffd591', -1, 32, 1.5);
}

/** A low, two-tier stand. When it is bare a knot and tassel hang from
 * one end. The raised tips and inlaid feet echo the eave at the left. */
export function drawStand(g: Context, hanging: Hanging) {
  const { box, disc, line, poly, place, shadow } = kit(g);
  g.save();
  g.translate(mid, 0);
  poly('#6f45552e', -165, 777, 162, 777, 206, 795, -120, 798);
  disc('#4f293839', 6, 787, 167, 8);
  shadow(() => {
    box(dark, -135, 744, 270, 13);
    box(wood, -131, 746, 263, 8);
    box(cream, -131, 745, 262, 2);
    for (const side of [-1, 1]) {
      g.save();
      g.scale(side, 1);
      box(dark, -141, 286, 16, 492);
      box(wood, -139, 286, 11, 475);
      box(red, -139, 286, 5, 475);
      box('#daa766', -139, 311, 1.5, 430);
      for (const y of [311, 413, 734]) {
        box(bronze, -142, y, 18, 10);
        box(gold, -141, y, 15, 7);
        box(light, -141, y, 6, 7);
      }
      place(-125, 286, 0, 1, () => corner(g));
      place(-125, 744, -Math.PI / 2, 0.67, () => corner(g));
      poly(dark, -161, 772, -151, 770, -140, 754, -125, 754, -108, 772, -94, 772, -94, 784, -161, 784);
      poly(red, -155, 773, -133, 757, -113, 773);
      box(wood, -159, 774, 63, 6);
      box(gold, -159, 774, 62, 2);
      box(dark, -156, 783, 17, 4);
      box(dark, -113, 783, 15, 4);
      disc(dark, -133, 767, 6);
      disc(gold, -133, 767, 4);
      disc(light, -134, 766, 1.7);
      g.translate(0, 6);
      // Curved tips and brass sleeves at each end of the upper rail.
      poly(dark, -159, 258, -150, 261, -142, 272, -122, 272, -122, 288, -145, 288, -154, 280);
      poly(red, -156, 263, -150, 266, -144, 275, -134, 275, -134, 284, -144, 284, -151, 277);
      poly(gold, -160, 258, -148, 261, -146, 267, -157, 266);
      line(light, 2, -159, 259, -149, 262);
      g.restore();
    }
    for (const [y, w] of [
      [278, 144],
      [400, 140],
    ]) {
      box(dark, -w, y, 2 * w, 16);
      box(wood, -w, y + 2, 2 * w, 10);
      box(red, -w, y + 1, 2 * w, 6);
      box(cream, -w, y + 1, 2 * w, 1.4);
      for (const x of [-133, 133]) {
        box(bronze, x - 8, y - 1, 16, 17);
        box(gold, x - 7, y, 14, 14);
        box(light, x - 7, y, 14, 3);
        disc(dark, x, y + 7, 3.3);
        disc(light, x - 0.6, y + 6.3, 1.4);
      }
    }
    if (!hanging.jeogori && !hanging.chima) place(-70, 293, 0, 1, () => tassel(g));
    for (const [height, offset] of pieces(hanging)) {
      for (const x of [-offset, offset]) {
        box(bronze, x - 2, height - 18, 4, 17);
        box(gold, x - 2, height - 19, 2, 17);
      }
    }
  }, 3);
  g.restore();
}

// The jacket hangs in front when both garments share the stand. The
// skirt jaws tuck behind it, out of the visual and touch order.
function pieces(hanging: Hanging): number[][] {
  // At 8 cm the two half-widths are 19.7 and 24.5 pixels.
  if (hanging.jeogori) return [[jacket, 13]];
  if (hanging.chima) return [[skirt, 18]];
  return [];
}

export function drawClips(g: Context, hanging: Hanging) {
  const { box, disc, poly } = kit(g);
  g.save();
  for (const [height, offset] of pieces(hanging)) {
    for (const x of [mid - offset, mid + offset]) {
      g.save();
      g.translate(x, height);
      g.scale(0.75, 1);
      box('#3e161950', -6, -4, 17, 18);
      box(bronze, -8, -8, 16, 19);
      box(gold, -7, -7, 14, 15);
      box(light, -7, -7, 14, 3);
      poly('#92502e', -6, -4, 0, 2, 6, -4, 6, 7, -6, 7);
      disc('#e7b96a', 0, 2, 3.6);
      disc('#ffedb8', -0.5, 1, 1.6);
      g.restore();
    }
  }
  g.restore();
}

export function clipAt(x: number, y: number, hanging: Hanging) {
  return pieces(hanging).some(
    ([height, offset]) => y >= height - 8 && y < height + 11 && Math.abs(Math.abs(x - mid) - offset) < 6,
  );
}
