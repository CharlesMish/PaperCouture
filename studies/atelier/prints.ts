// Hand-drawn motifs on the original, flat paper. No garment geometry here.
type Paint = string | CanvasGradient;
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
  return { circle, stack, rect, shape, line, poly };
}
export function art(kind: string) {
  const el = document.createElement('canvas');
  el.width = el.height = 768;
  const c = el.getContext('2d')!,
    { circle, stack, rect, shape, line, poly } = pens(c);
  c.scale(3, 3);
  const rust = '#cb492e',
    red = '#a4312e',
    gold = '#e6a239',
    ivory = '#fff6db',
    peacock = '#13484f',
    jade = '#518878';
  if (kind === 'peacock' || kind === 'rust') {
    rect(kind === 'peacock' ? '#174c54' : '#d5542b', 0, 0, 256, 256);
    if (kind === 'rust') {
      for (let n = 0; n < 4; n++)
        for (let k = 0; k < 4; k++) {
          stack(k * 64 + 16 + (n % 2) * 32, n * 64 + 32, 0, () => {
            for (let j = 0; j < 6; j++) {
              c.rotate(Math.PI / 3);
              circle('#f17b4170', 7, 0, 4, 2.5);
            }
            circle('#ffcb796e', 0, 0, 1.4);
          });
        }
    }
    return el;
  }
  function sprig(x: number, y: number, t: number, s: number, p: string) {
    stack(x, y, t, () => {
      c.scale(s, s);
      shape(p, 'M0 0Q5 -27 28 -26 Q26 -4 0 0');
      line(ivory, 1.05, 1, -1, 20, -18);
    });
  }
  function blossom(x: number, y: number, size: number, color: string, cts = 5, tilt = 0.52) {
    stack(x, y, tilt, () => {
      c.scale(size, size);
      for (let i = 0; i < cts; i++) {
        c.rotate((2 * Math.PI) / cts);
        shape(color, 'M0 0 Q-20 -6 -15 -21 Q-11 -34 0 -30 Q13 -35 16 -19 Q18 -7 0 0');
        line('#ffedc55c', 1, 1, 0, 4, -18);
      }
      circle(peacock, 0, 0, 7.3);
      circle(gold, 0, 0, 3);
      for (let i = 0; i < 8; i++) {
        c.rotate(0.785398);
        circle(gold, 8.7, 0, 1.4);
      }
    });
  }
  if (kind === 'vessel') {
    c.lineCap = 'round';
    line(peacock, 3.8, 121, 168, 110, 114, 59, 65, 52, 36);
    line(peacock, 2.9, 117, 157, 145, 96, 181, 57);
    line(jade, 3, 122, 167, 174, 136, 213, 127);
    sprig(105, 111, 4.47, 1.08, peacock);
    sprig(148, 95, -1, 1.1, jade);
    sprig(125, 156, -0.43, 1.27, peacock);
    sprig(166, 139, 1.01, 1.0, jade);
    blossom(58, 55, 1.03, rust);
    blossom(181, 56, 0.84, red);
    blossom(137, 94, 0.65, gold);
    blossom(93, 89, 0.42, gold);
    blossom(208, 121, 0.57, rust);
    shape(peacock, 'M27 162H229Q220 211 150 221L150 231H106V221Q35 205 27 162');
    shape(jade, 'M27 162H156L125 216Q47 208 27 162');
    poly('#d99c3b', 28, 162, 229, 162, 227, 169, 30, 169);
    for (let i = 0; i < 7; i++) circle('#f5d588', 64 + i * 21, 183, 3);
    return el;
  }
  if (kind === 'rain') {
    rect('#e1efe2', 0, 0, 256, 256);
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 6; j++)
        stack(16 + 32 * i, 21 + (j * 256) / 6, 0.26, () => {
          const color = [peacock, jade, '#648a9b', gold][(i + 3 * j + (i % 2)) % 4];
          shape(color, 'M0 -15 Q-13 4 -4 9 Q7 14 7 4Z');
          circle(ivory, -3, 4, 1.2, 2.7);
        });
    return el;
  }
  if (kind === 'ribbon') {
    rect('#f2cfb9', 0, 0, 256, 256);
    for (let i = 0; i < 256; i += 64) {
      rect('#a7444e', i, 0, 12, 256);
      rect('#edaf56', i + 18, 0, 4, 256);
      for (let y = 0; y < 256; y += 32) circle('#963c4c', i + 44, y + 16, 4);
    }
    return el;
  }
  rect('#f4ddb0', 0, 0, 256, 256);
  for (let x = -256; x <= 256; x += 256)
    for (let y = -256; y <= 256; y += 256)
      stack(x, y, 0, () => {
        line(peacock, 2.5, 4, 82, 76, 51, 152, 80, 215, 44);
        line(peacock, 2.2, 85, 243, 99, 163, 178, 131, 227, 139);
        for (const [i, j, t, s] of [
          [69, 31, -1.65, 1.26],
          [94, 47, 0.5, 0.85],
          [129, 74, -1.37, 0.91],
          [165, 74, 1.8, 0.9],
          [204, 51, -1.42, 1.22],
          [28, 95, 2.52, 0.97],
          [93, 178, 2.91, 1.14],
          [105, 163, -1.07, 1.03],
          [176, 135, 1.65, 0.93],
          [193, 135, 0.24, 1.16],
          [51, 200, 2.38, 0.93],
          [136, 214, 1.03, 1.21],
        ])
          sprig(i, j, t, s, i % 2 ? peacock : jade);
        blossom(47, 51, 1.14, rust);
        blossom(154, 44, 0.56, gold);
        blossom(229, 72, 0.82, ivory);
        blossom(85, 129, 0.65, ivory);
        blossom(159, 131, 1.14, '#386371', 6);
        blossom(224, 174, 0.64, gold);
        blossom(53, 194, 0.77, red);
        blossom(118, 222, 0.62, rust);
        blossom(191, 239, 0.77, ivory);
        for (let [x, y] of [
          [10, 8],
          [148, 191],
          [76, 8],
          [219, 105],
          [21, 151],
          [229, 209],
          [128, 90],
        ]) {
          circle(peacock, x, y, 3.1);
          circle(rust, x - 7, y - 4, 2.6);
          circle(jade, x - 2, y - 9, 2.4);
        }
      });
  return el;
}
