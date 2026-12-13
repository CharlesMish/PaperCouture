import { kit, stream, type Context } from './cut';

/** The curtain, wallpaper, city and light are overlays on the waiting nook.
 * Transparent openings leave the original Diorama Lab window frame, mullion,
 * wall and rail visible. The ticket, clip and bench retain their own layers. */
export function theatre(g: Context) {
  const { box, disc, poly, line, place, shadow, cut, fade, halo, grain } = kit(g);
  const r = stream(478);
  // The existing 1:12 window on the lab's 335.3667 mm canvas.
  const X = (x: number) => 600 + (x - 335.3667 / 2) * 3.425142857;
  const Y = (y: number) => 860 + (y - 218.5) * 3.425142857;
  const left = X(102.0917),
    right = X(162.925),
    top = Y(37.25),
    bottom = Y(154.75);
  const wallEnd = X(329.3667);
  box(fade(0, 863, '#805543ac', '#d69d6970', '#dfad7768', '#bd764b8c'), 0, 0, wallEnd, 862);
  // Narrow satin stripes and small foil lozenges on the wallpaper
  for (let x = 35; x < 1180; x += 40) {
    box('#fbe7c025', x, 82, 7, 572);
    for (let y = 139 + (x % 80); y < 625; y += 80) {
      poly('#90654235', x, y - 8, x + 3, y, x, y + 8, x - 3, y);
      disc('#fff2be48', x - 7, y, 1.8);
      disc('#fff2be48', x + 7, y, 1.8);
    }
  }
  // Oak panelling and polished parquet.
  box('#7b4735', 0, 674, wallEnd, 187);
  for (let i = 0; i < 8; i++) {
    const x = 19 + i * 137;
    box('#5b392f', x, 689, 120, 153);
    box('#995c40', x + 5, 694, 114, 149);
    box('#b47a51', x + 9, 698, 106, 137);
    box('#8d543e', x + 11, 700, 104, 135);
  }
  box('#754b39', 0, 659, wallEnd, 21);
  box('#deb277', 0, 659, wallEnd, 4);
  box('#c18650', 0, 668, wallEnd, 6);
  box('#5b362c', 0, 844, wallEnd, 17);
  box('#bb7a4e', 0, 844, wallEnd, 3);
  box('#a97951', 0, 860, 1200, 40);
  for (let i = -2; i <= 14; i++) {
    const x = i * 89;
    poly(
      i % 2 ? '#ae815a' : '#976340',
      x,
      860,
      x + 88,
      860,
      x + 91 + (x - 510) * 0.071,
      900,
      x + (x - 510) * 0.071,
      900,
    );
  }
  line('#5f4332b8', 1.5, 0, 877, 1200, 877);
  // Twilight. The skyline is seen only through the two actual panes.
  g.save();
  g.beginPath();
  g.rect(left, top, X(131.3417) - left, bottom - top);
  g.rect(X(133.675), top, right - X(133.675), bottom - top);
  g.clip();
  box(fade(top, bottom, '#63808f', '#ec9e78', '#ffd38c', '#ffda86'), left, top, right - left, bottom - top);
  poly('#ffdbaba5', 342, 349, 391, 335, 538, 341, 589, 355, 560, 359, 373, 355);
  disc('#fff7c3', 437, 415, 31);
  halo('#fece6dcf', 437, 415, 119);
  for (let i = 0; i < 14; i++) {
    const x = 365 + 18 * i,
      y = 476 + r() * 44;
    box('#ad7562', x, y, 24, 180);
  }
  for (let i = 0; i < 6; i++) {
    const x = 354 + 45 * i,
      y = 530 + r() * 37;
    box('#5a5962', x, y, 48, 128);
    poly('#3f4654', x - 2, y + 2, x + 10, y - 16, x + 34, y - 16, x + 48, y + 2);
    box('#3f4654', x + 13, y - 28, 6, 18);
    for (let j = 0; j < 3; j++)
      for (let k = 0; k < 6; k++) {
        box(r() < 0.46 ? '#f6c672' : '#413a49', x + j * 13 + 5, y + k * 18 + 9, 7, 10);
      }
  }
  // The distant cupola
  box('#63515a', 513, 423, 42, 113);
  cut('#4e4650', 'M509 424 Q511 386 534 379 Q553 385 559 424Z');
  line('#433649', 3, 534, 380, 534, 357);
  disc('#ffe39b', 534, 356, 4);
  for (let i = 0; i < 3; i++) {
    const x = 520 + 11 * i;
    box('#e9ab67', x, 443, 5, 24);
    disc('#e9ab67', x + 2.5, 444, 2.5);
  }
  box('#534852', 508, 473, 51, 8);
  g.restore();
  // A broad wash and the hard cut shadows cast by the mullion.
  halo('#ffcf7199', 444, 437, 213);
  poly('#ffdd8773', left, bottom, left + 90, bottom, 882, 900, 731, 900);
  poly('#ffdf9275', left + 109, bottom, right, bottom, 1050, 900, 904, 900);
  poly('#ffebaf6d', right, top + 8, right, bottom - 9, 1123, 889, 1123, 678);
  poly('#ffe6ab28', right, 417, right, 450, 1101, 820, 1101, 644);
  // A decorative glass sconce to the far left of the wall.
  place(163, 349, 0, 0.89, () => {
    shadow(() => {
      disc('#723e29', 0, 0, 21);
      disc('#c28e43', 0, 0, 17);
      line('#774231', 9, 0, 11, 0, -32);
      poly('#793d28', -25, -89, 25, -89, 14, -23, -14, -23);
      poly('#ffdc90', -22, -87, 22, -87, 11, -26, -11, -26);
      box('#854428', -29, -95, 58, 7);
      box('#985c30', -16, -26, 32, 7);
      line('#a06532', 2, -12, -88, -5, -25);
      line('#a06532', 2, 12, -88, 5, -25);
    });
    halo('#ffdc87d1', 0, -57, 110);
    halo('#fff0a975', 0, -58, 45);
  });
  // Bottle-green velvet proscenium with a stitched ochre edging.
  shadow(() => {
    box('#223e3c', 0, 0, 1200, 68);
    for (let i = 0; i < 3; i++) {
      place(i * 382 + 34, 0, 0, 1, () => {
        cut('#c99b58', 'M-14 38H396 Q183 266 -14 38');
        cut('#34534b', 'M-14 29H396 Q183 257 -14 29');
        cut('#284643', 'M-14 29H396 Q199 224 -14 29');
        cut('#1d3836', 'M-14 29H396 Q199 190 -14 29');
        cut('#486052', 'M-14 29H396 Q199 155 -14 29');
        cut('#294640', 'M-14 29H396 Q199 137 -14 29');
      });
    }
    // The right wing extends over the wall return. Its narrow front face
    // receives the same finish in the foreground pass.
    box('#223e3c', wallEnd - 1, 0, 1201 - wallEnd, 900);
    box('#1a3433', wallEnd + 9, 0, 13, 900);
    box('#36564d', wallEnd + 21, 0, 4, 900);
    for (const side of [0, 1]) {
      place(side ? wallEnd : 0, 0, 0, 1, () => {
        g.scale(side ? -1 : 1, 1);
        cut('#233e3a', 'M-10 0H172 Q145 309 36 473 L67 891 L-10 892Z');
        cut('#39564c', 'M105 0H156 Q137 242 38 469 Q96 242 105 0');
        cut('#536856', 'M100 0H107 Q98 277 29 479 Q83 222 100 0');
        cut('#1a3333', 'M0 0H59 L21 474 L34 899 H-10Z');
        cut('#4b6051', 'M27 489L31 490 L56 888 H37Z');
        box('#ae7743', 0, 472, 45, 23);
        box('#dba454', 0, 474, 45, 6);
        line('#c68b3a', 4, 45, 479, 61, 531);
        disc('#cf8e36', 62, 535, 8);
        poly('#cd9147', 57, 542, 67, 539, 78, 580, 53, 581);
      });
    }
  }, 6);
  box('#a37d46', 0, 23, 1200, 12);
  box('#efbc6d', 0, 23, 1200, 2);
  grain();
}
