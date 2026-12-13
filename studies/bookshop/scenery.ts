import { W, H, type Point } from '../plum-stage/units';

type Paint = string | CanvasGradient;

// A cut-paper set. All coordinates here are in the 1024 by 800 view.
function surface(w: number, h: number) {
  const el = document.createElement('canvas');
  el.width = w;
  el.height = h;
  return el;
}
function dice(seed: number) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
}
function pens(ctx: CanvasRenderingContext2D) {
  function ink(fill: Paint, path: Path2D) {
    ctx.fillStyle = fill;
    ctx.fill(path);
  }
  function rect(fill: Paint, x: number, y: number, w: number, h: number) {
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, w, h);
  }
  function poly(fill: Paint, ...p: number[]) {
    const path = new Path2D();
    for (let i = 0; i < p.length; i += 2) path.lineTo(p[i], p[i + 1]);
    path.closePath();
    ink(fill, path);
  }
  function shape(fill: Paint, d: string) {
    ink(fill, new Path2D(d));
  }
  function line(color: Paint, w: number, ...p: number[]) {
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.beginPath();
    for (let i = 0; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]);
    ctx.stroke();
  }
  function circle(fill: Paint, x: number, y: number, r: number, h = r, a = 0) {
    const path = new Path2D();
    path.ellipse(x, y, r, h, a, 0, Math.PI * 2);
    ink(fill, path);
  }
  function stack(x: number, y: number, a: number, fn: () => void) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a);
    fn();
    ctx.restore();
  }
  function shade(dx: number, dy: number, blur: number, alpha: number, fn: () => void) {
    ctx.save();
    ctx.shadowColor = 'rgba(23,35,38,' + alpha + ')';
    ctx.shadowOffsetX = dx * 2;
    ctx.shadowOffsetY = dy * 2;
    ctx.shadowBlur = 2 * blur;
    fn();
    ctx.restore();
  }
  function fade(top: number, bottom: number, ...cols: string[]) {
    const f = ctx.createLinearGradient(0, top, 0, bottom);
    cols.forEach((s, i) => f.addColorStop(i / (cols.length - 1), s));
    return f;
  }
  function halo(x: number, y: number, r: number, c: string) {
    const f = ctx.createRadialGradient(x, y, 0, x, y, r);
    f.addColorStop(0, c);
    f.addColorStop(1, '#f9b75a00');
    rect(f, x - r, y - r, 2 * r, 2 * r);
  }
  return { ink, rect, poly, shape, line, circle, stack, shade, fade, halo };
}
export function paperSky(night: boolean) {
  const can = surface(2048, 1600),
    c = can.getContext('2d', { willReadFrequently: true })!;
  c.scale(2, 2);
  const { rect, poly, shape, line, circle, stack, shade, fade, halo } = pens(c),
    r = dice(1288);
  const col = (a: string, b: string) => (night ? b : a);
  const ink = col('#1e4849', '#102c36'),
    pine = col('#396862', '#1e4247'),
    jade = col('#689383', '#2e575b'),
    fog = col('#b1c9bd', '#4b697b'),
    cream = col('#ece2be', '#cfb68b'),
    honey = col('#ebbb73', '#ffca66');
  rect(fade(0, 567, col('#7fa8ad', '#263855'), col('#d1dbca', '#566683'), col('#fbdfb5', '#ebaa78')), 0, 0, 1024, 590);
  // Cloud strips and the skyline across the lane
  shape(
    col('#e6e6cc88', '#9182964a'),
    'M232 106L391 86L478 94L512 107L631 116L413 120L307 114Z M707 151L873 110L982 117L1060 146L974 156L810 160Z',
  );
  if (night) {
    circle('#ffe7ab', 410, 104, 32);
    halo(410, 104, 89, '#fee29444');
  }
  poly(
    col('#becdbd', '#52647a'),
    290,
    379,
    402,
    321,
    478,
    344,
    579,
    375,
    644,
    345,
    730,
    357,
    860,
    300,
    935,
    320,
    1030,
    293,
    1030,
    600,
    280,
    600,
  );
  for (let i = 0, x = 302; x < 1032; i++) {
    const w = 61 + Math.floor(62 * r()),
      y = 365 + r() * 76;
    const fac = col(['#c5d1c1', '#d2ceae', '#c1c8b2'][i % 3], ['#586775', '#626976', '#4d6274'][i % 3]);
    rect(fac, x, y, w, 586 - y);
    if (i % 3) rect(fac, x + w * 0.75, y - 26, 12, 30);
    poly(col('#95aca2', '#374d64'), x - 6, y + 3, x + 0.33 * w, y - 22, x + 0.8 * w, y - 23, x + w + 6, y + 3);
    rect('#283f4920', x, y + 3, w, 5);
    for (let a = x + 12; a < x + w - 12; a += 19)
      for (let b = y + 20; b < 526; b += 36) {
        const warm = r() < 0.36;
        rect(warm ? col('#f8e4b5', '#ffce7c') : col('#97aea6', '#334c62'), a, b, 9, 17);
        if (night && warm) halo(a + 4, b + 8, 17, '#ffc67849');
      }
    x += w;
  }
  // Pale backdrop behind the figure
  rect(fade(231, 575, col('#f3e8cf00', '#8f9bad00'), col('#e9e1c8bb', '#a3a0a452')), 335, 231, 700, 360);
  c.strokeStyle = col('#39575c70', '#1b344da8');
  c.lineWidth = 1.35;
  for (let j = 0; j < 2; j++) {
    c.beginPath();
    c.moveTo(290, 124 + 15 * j);
    c.bezierCurveTo(582, 230 + 20 * j, 743, 210 + 25 * j, 1070, 88 + 14 * j);
    c.stroke();
  }
  for (let i = 0; i < 32; i++) {
    const x = 345 + r() * 735,
      y = 551 + r() * 21;
    circle(i % 2 ? fog : col('#93b1a0', '#476575'), x, y, 16 + r() * 35, 29 + r() * 24);
  }
  rect(col('#829985', '#435761'), 322, 553, 705, 28);
  poly(col('#849c95', '#476071'), 330, 569, 1016, 567, 1034, 601, 308, 609);
  rect(col('#c9cab0', '#879191'), 326, 571, 705, 6);
  rect(fade(587, 810, col('#afc4b8', '#788895'), col('#84a7a2', '#3f6173'), col('#6a9592', '#263e58')), 0, 585, 1024, 226);
  // Reflected store lights, wet paving, and paper rings
  poly(col('#485a4d36', '#12274044'), 0, 578, 361, 581, 454, 670, 91, 798, 0, 802);
  poly(col('#decec18f', '#d7b3884d'), 0, 683, 153, 676, 230, 695, 262, 716, 167, 726, 83, 716, 0, 717);
  poly(col('#dae2cd77', '#95adbe53'), 289, 716, 371, 697, 676, 695, 770, 722, 743, 749, 603, 758, 468, 745, 372, 754);
  for (let i = 0; i < 158; i++) {
    const x = r() * 1045,
      y = 590 + r() * 210;
    if (x < 335 && y > 660) rect(col('#ffe7ac73', '#ffc57698'), x, y, 16 + r() * 56, 1 + r() * 4);
    else if (x > 373) rect(i % 3 === 0 ? col('#fcf3ce65', '#ffd47b66') : '#2e575a2e', x, y, 4 + r() * 48, 1 + r() * 2);
  }
  function ripple(x: number, y: number, a: number) {
    for (let n = 0; n < 2; n++) {
      c.beginPath();
      c.ellipse(x, y, a * (1 - 0.49 * n), a * (0.113 - 0.044 * n), 0, n ? 0.25 : 1.7, n ? 4.45 : 7.5);
      c.lineWidth = 1.5;
      c.strokeStyle = col('#e8f0dbce', '#dbe7f3aa');
      c.stroke();
    }
  }
  for (const row of [
    [290, 759, 51],
    [718, 666, 54],
    [815, 764, 34],
    [368, 674, 17],
    [75, 699, 30],
    [928, 634, 33],
    [587, 776, 44],
    [409, 621, 23],
    [184, 730, 18],
  ])
    ripple(row[0], row[1], row[2]);
  // Bookshop. Sign board, frames, glass.
  shade(8, 9, 9, 0.2, () => rect(ink, -10, -4, 367, 632));
  rect(pine, -3, 0, 346, 616);
  rect(ink, 326, 0, 15, 614);
  rect(jade, 324, 0, 3, 614);
  rect(ink, -3, 22, 324, 107);
  rect(col('#d6aa68', '#be9062'), -4, 27, 327, 1.5);
  rect(col('#d6aa68', '#be9062'), -4, 117, 327, 1.5);
  c.fillStyle = col('#f4deab', '#ffd182');
  c.textAlign = 'center';
  c.font = '700 45px signature, Georgia, serif';
  c.letterSpacing = '5px';
  c.fillText('BOOKS', 155, 89);
  c.letterSpacing = '0px';
  for (let x of [34, 276]) poly('#efbc67', x, 60, x + 2, 71, x + 10, 74, x + 2, 77, x, 88, x - 2, 77, x - 10, 74, x - 2, 71);
  // Sliver of brick at end of the shop
  rect(col('#8e654e', '#614544'), 342, -1, 18, 618);
  for (let y = 0; y < 610; y += 24) rect('#3425254a', 342, y, 18, 2);
  rect(ink, -6, 201, 198, 324);
  rect(ink, 199, 196, 123, 416);
  const glass = fade(227, 493, col('#aa7049', '#d78642'), col('#e9b775', '#ffcd71'), col('#f6d195', '#f9b35b'));
  rect(glass, -2, 219, 181, 289);
  rect(glass, 210, 227, 101, 227);
  rect('#754b3642', 155, 220, 24, 263);
  for (let x of [53, 258]) {
    const y = 272;
    line('#5d392e', 2, x, 186, x, y);
    halo(x, y + 3, 57, col('#fff7bf60', '#ffe691a6'));
    circle('#fff4c2', x, y + 6, 9);
    poly('#82503b', x - 24, y, x - 6, y - 13, x + 6, y - 13, x + 24, y);
  }
  // Little shelves
  const books = [ink, '#ac5337', '#626e58', '#bc783f', '#76615a', '#e2bc7c', '#7e3933'];
  function shelf(x: number, y: number, w: number, sc: number) {
    stack(x, y, 0, () => {
      c.scale(sc, sc);
      for (let n = 0; n < w - 6;) {
        const h = 24 + r() * 27,
          b = 5 + r() * 8,
          tilt = r() < 0.16 && n < w - 18 ? 0.18 : 0;
        stack(n, 0, tilt, () => {
          rect(books[Math.floor(r() * books.length)], 0, -h, b - 0.6, h);
          rect('#e8cc7c9c', 1, -h + 6, b - 2, 1.7);
          if (r() < 0.34) rect('#f3d39088', 1, -5, b - 2, 1);
        });
        n += b + tilt * 40;
      }
      rect('#5f4032', -1, 0, w + 2, 7);
      rect('#efbb676b', -1, 0, w + 2, 1.6);
    });
  }
  shelf(-5, 355, 192, 0.95);
  shelf(-6, 414, 217, 0.84);
  shelf(209, 410, 139, 0.73);
  rect(pine, 239, 229, 5, 224);
  rect(pine, 210, 302, 103, 7);
  rect(pine, 210, 434, 101, 20);
  poly('#fff5d41d', 210, 367, 288, 229, 312, 229, 210, 402);
  for (let x of [17, 140]) {
    rect(ink, x, 215, 7, 293);
    rect(jade, x + 6, 215, 1, 293);
  }
  rect(ink, 0, 292, 179, 8);
  rect(pine, 209, 467, 102, 130);
  rect(ink, 221, 479, 77, 106);
  rect(col('#39625a', '#223f41'), 224, 483, 74, 102);
  shade(1, 3, 3, 0.6, () => circle('#d99242', 297, 455, 6.4));
  circle('#fbe296', 295, 453, 2.4);
  rect(ink, 0, 530, 175, 68);
  rect(pine, 0, 534, 171, 61);
  // A little orange-and-white reader on two books
  shade(3, 4, 4, 0.3, () => {
    rect('#9f462f', 36, 494, 90, 12);
    rect('#efd292', 40, 496, 86, 7);
    rect('#264748', 47, 484, 82, 10);
    rect('#edd7ae', 51, 486, 78, 5);
  });
  stack(87, 482, 0, () => {
    shade(3, 2, 3, 0.18, () => shape('#c4602e', 'M14 0 C41 -2 55 12 54 26 C53 42 39 44 34 36 Q42 37 43 28 Q44 16 31 14 L6 8Z'));
    shape('#fff1ce', 'M54 26C53 42 39 44 34 36 Q42 37 43 28Z');
    shape('#d77739', 'M-27 1 Q-31 -20 -12 -41 L-14 -64 L-2 -56 L14 -56 L26 -68 L25 -41 Q18 -35 21 -21 L28 1Z');
    shape('#f4e5be', 'M-1 1 Q6 -16 3 -32 L14 -44 L25 -41 Q16 -28 29 1Z');
    poly('#9f4829', -22, -17, -9, -15, -24, -10);
    poly('#9f4829', -17, -28, -7, -24, -20, -22);
    circle('#392f28', 18, -46, 2);
    line('#543127', 2, 12, -39, 16, -39);
    line('#bf7541', 1, 15, -9, 14, 0);
  });
  rect(col('#a78455', '#785438'), -4, 507, 196, 9);
  rect(ink, -2, 515, 195, 5);
  rect(col('#355756', '#173443'), -5, 600, 345, 23);
  poly(col('#c9c2a4', '#98897c'), -1, 617, 357, 617, 373, 634, -1, 636);
  rect(col('#788581', '#4d5357'), 0, 635, 373, 17);
  poly(col('#b8b69f', '#7d7671'), 183, 645, 352, 645, 365, 657, 170, 657);
  rect(col('#6c7b75', '#343f48'), 170, 657, 195, 10);
  // Striped canvas and little round valances
  shade(4, 9, 8, 0.4, () => poly(ink, -18, 157, 349, 157, 369, 186, 369, 205, -18, 205));
  for (let i = -1; i < 9; i++) {
    const x = -15 + i * 43,
      top = x * 0.934,
      co = i % 2 === 0 ? jade : cream;
    poly(co, top, 134, top + 41, 134, x + 43.5, 184, x, 184);
    rect(i % 2 === 0 ? pine : col('#dfcfa9', '#b99870'), x, 183, 43.35, 18);
    circle(i % 2 === 0 ? pine : col('#dfcfa9', '#b99870'), x + 21.5, 200, 21.57, 15);
    line('#fff8e036', 1.6, x + 0.6, 182, x + 42, 182);
  }
  rect(ink, 0, 126, 356, 9);
  rect('#abc1ae64', 0, 126, 357, 2);
  if (night) {
    halo(81, 343, 185, '#ffc8622a');
    halo(260, 315, 139, '#ff9c4330');
    halo(132, 626, 151, '#ffb24d2a');
  }
  // Distant hedge and olive tree overhanging the right-hand edge
  const foliage = [ink, pine, jade, col('#93ac77', '#4a7067'), col('#587961', '#284d48')];
  function gardenTools(c: CanvasRenderingContext2D) {
    const { line, stack, shape } = pens(c);
    function leaf(x: number, y: number, deg: number, size: number, clr: string, mid = false) {
      stack(x, y, deg, () => {
        c.scale(size, size);
        shape(clr, 'M0 0Q10 -15 31 -6 Q27 8 0 0');
        if (mid) line('#fff2b431', 1, 0, 0, 23, -4);
      });
    }
    function spray(x: number, y: number, ang: number, n: number, s: number) {
      stack(x, y, ang, () => {
        c.scale(s, s);
        line(ink, 2.6, 0, 0, 0, -18 * n);
        for (let i = 0; i < n; i++) {
          leaf(0, -18 * i - 0.6, -0.18 - r() * 0.66, 0.86 + r() * 0.45, foliage[Math.floor(r() * 5)], true);
          leaf(0, -18 * i - 6, -2.2 - r() * 0.49, 0.8 + r() * 0.55, foliage[Math.floor(r() * 5)], true);
        }
        leaf(0, -18 * n, -1.28, 0.86, foliage[2]);
      });
    }
    return { leaf, spray };
  }
  const { spray } = gardenTools(c);
  poly(ink, 1024, 22, 965, 74, 896, 77, 835, 56, 904, 86, 958, 88, 1024, 56);
  poly(ink, 1024, 0, 1002, 0, 928, 159, 888, 234, 896, 237, 954, 142, 1024, 52);
  for (const [x, y, t, n, s] of [
    [1025, 22, 4.64, 9, 1.6],
    [948, 46, 3.91, 5, 1.27],
    [943, 78, 4.38, 5, 0.96],
    [959, 92, 3.58, 6, 1.2],
    [942, 131, 3.7, 5, 1.2],
    [967, 101, 2.9, 6, 1.3],
    [969, 109, 3.13, 4, 1.13],
    [904, 197, 3.77, 4, 0.99],
    [1017, 118, 3.47, 7, 1.26],
    [881, 74, 4.12, 4, 1.17],
    [913, 19, 3.81, 6, 1.0],
  ])
    spray(x, y, t, n, s);
  for (let i = 0; i < 37; i++) {
    const x = 829 + r() * 226,
      y = 17 + r() * 205;
    if (x + y * 0.47 > 937 && i % 3) circle(i % 2 ? col('#c67849', '#a75436') : honey, x, y, 3 + r() * 3);
  }
  // Keep the pots and near leaves on their own sheet. It is possible to
  // walk behind them, and only their opaque pixels should block picking.
  const near = surface(2048, 1600);
  {
    const c = near.getContext('2d')!;
    c.scale(2, 2);
    const { rect, poly, circle, stack, shade } = pens(c);
    const { leaf, spray } = gardenTools(c);

    function hydrangea(x: number, y: number, size: number) {
      stack(x, y, 0, () => {
        c.scale(size, size);
        const petal = night ? ['#7b7caa', '#a1a1bd', '#8c9eb2', '#5b6290'] : ['#86a7b4', '#b5ced3', '#7587a4', '#dddcd4'];
        shade(2, 3, 1, 0.25, () => circle(night ? '#475680' : '#697b9a', 0, 0, 27, 24));
        for (let j = 0; j < 16; j++) {
          const t = j * 2.39996,
            d = Math.sqrt(j) * 6,
            l = petal[Math.floor(4 * r())];
          stack(Math.cos(t) * d, Math.sin(t) * d, t, () => {
            for (let k = 0; k < 4; k++) {
              c.rotate(Math.PI / 2);
              circle(l, 5, 0, 5.9, 3.9, 0.24);
            }
            circle('#e0ba6a', 0, 0, 1.45);
          });
        }
      });
    }
    function planter(x: number, y: number, sc: number) {
      stack(x, y, 0, () => {
        c.scale(sc, sc);
        circle('#1e48486b', 12, 3, 102, 11);
        shade(7, 4, 5, 0.28, () => poly(col('#a25236', '#7e4333'), -77, -123, 77, -123, 55, 0, -55, 0));
        poly(col('#c97448', '#a6553c'), -72, -119, -12, -119, -8, -2, -55, 0);
        poly('#4424234d', 50, -115, 77, -115, 55, 0, 33, 0);
        rect(col('#d48c58', '#ac6345'), -82, -133, 164, 24);
        rect('#5e2f2a61', -76, -109, 152, 6);
        for (let i = 0; i < 8; i++) spray(-44 + i * 12, -134, (i - 3.5) * 0.38, 3 + Math.floor(4 * r()), 0.96);
        for (let j = 0; j < 13; j++)
          leaf((r() - 0.5) * 146, -136 - r() * 44, Math.PI * (r() * 2), 1.15 + r() * 0.56, foliage[j % 5], true);
        hydrangea(-56, -180, 1);
        hydrangea(32, -216, 1.27);
        hydrangea(-14, -194, 1.12);
        hydrangea(66, -166, 0.9);
        hydrangea(1, -149, 1.02);
      });
    }
    planter(1017, 627, 1.01);
    planter(878, 660, 0.81);
    // Near leaves and little fallen petals
    for (let i = 0; i < 9; i++) {
      spray(1043 - i * 16, 845, 5.33 + r(), 3 + Math.floor(5 * r()), 1.23);
      spray(126 - i * 20, 852, 5.7 + r(), 3 + Math.floor(5 * r()), 1.14);
    }
    for (const [x, y, s, a] of [
      [270, 704, 0.69, -0.5],
      [826, 696, 0.74, 0.7],
      [688, 743, 0.55, -0.3],
      [315, 745, 0.58, 1],
      [943, 674, 0.49, -1],
      [199, 681, 0.42, 0],
      [439, 770, 0.64, -0.4],
    ])
      leaf(x, y, a, s, col('#ad6237', '#ce7936'), true);
  }
  for (let i = 0; i < 182; i++) {
    const x = r() * 1040,
      y = r() * 760;
    if (y < 625 && (x > 368 || y > 237)) {
      const h = r() * 14 + 5;
      line('#fffef0' + (i % 2 ? '72' : '43'), 0.72 + r() * 0.82, x, y, x - 0.29 * h, y + h);
    }
  }
  // Fine tooth and small paper fibres
  const f = c.getImageData(0, 0, 2048, 1600),
    px = f.data;
  for (let k = 0; k < px.length; k += 4) {
    const z = (r() + r() - 1) * 15;
    px[k] += z;
    px[k + 1] += z;
    px[k + 2] += z * 0.88;
  }
  c.putImageData(f, 0, 0);
  for (let i = 0; i < 19000; i++) {
    const x = r() * 1024,
      y = r() * 800;
    line(i % 3 ? '#fffee429' : '#1f303022', 0.25 + r() * 0.52, x, y, x + 4 * r() - 2, y + 3 * r() - 1.5);
  }

  // Both layers use the same frame and scale. Cache at the exact output
  // resolution so dragging the doll never repaints the paper texture.
  function fit(src: HTMLCanvasElement) {
    const layer = surface(W, H);
    layer.getContext('2d')!.drawImage(src, 0, 0, W, H);
    return layer;
  }
  const front = fit(near),
    back = fit(can);
  const mask = front.getContext('2d')!.getImageData(0, 0, W, H).data;
  function covers(p: Point) {
    const x = Math.floor(p.x),
      y = Math.floor(p.y);
    return x >= 0 && x < W && y >= 0 && y < H && mask[(y * W + x) * 4 + 3] > 24;
  }
  return { back, front, covers };
}
