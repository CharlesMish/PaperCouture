/** Studio paper scenery uses the stage's 1,200 × 900 registration. The
 * cache holds only paint. Garments, picking and physical folds stay separate. */
export type Context = CanvasRenderingContext2D;
export type Paint = string | CanvasGradient;

export function stream(seed: number) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
}
export function blank() {
  const c = document.createElement('canvas');
  c.width = 1200;
  c.height = 900;
  return c;
}

export function kit(g: Context) {
  function poly(p: Paint, ...xy: number[]) {
    g.fillStyle = p;
    g.beginPath();
    for (let i = 0; i < xy.length; i += 2) g.lineTo(xy[i], xy[i + 1]);
    g.closePath();
    g.fill();
  }
  function cut(p: Paint, shape: string) {
    g.fillStyle = p;
    g.fill(new Path2D(shape));
  }
  function box(p: Paint, x: number, y: number, w: number, h: number) {
    g.fillStyle = p;
    g.fillRect(x, y, w, h);
  }
  function disc(p: Paint, x: number, y: number, rx: number, ry = rx, a = 0) {
    g.fillStyle = p;
    g.beginPath();
    g.ellipse(x, y, rx, ry, a, 0, Math.PI * 2);
    g.fill();
  }
  function line(p: Paint, w: number, ...xy: number[]) {
    g.strokeStyle = p;
    g.lineWidth = w;
    g.beginPath();
    for (let i = 0; i < xy.length; i += 2) g.lineTo(xy[i], xy[i + 1]);
    g.stroke();
  }
  function fade(y: number, end: number, ...colors: string[]) {
    const paint = g.createLinearGradient(0, y, 0, end);
    colors.forEach((col, i) => paint.addColorStop(i / (colors.length - 1), col));
    return paint;
  }
  function halo(p: string, x: number, y: number, r: number) {
    const paint = g.createRadialGradient(x, y, 0, x, y, r);
    paint.addColorStop(0, p);
    paint.addColorStop(1, p.slice(0, 7) + '00');
    box(paint, x - r, y - r, r * 2, r * 2);
  }
  function place(x: number, y: number, angle: number, scale: number, element: () => void) {
    g.save();
    g.translate(x, y);
    g.rotate(angle);
    g.scale(scale, scale);
    element();
    g.restore();
  }
  function shadow(element: () => void, depth = 3) {
    g.save();
    g.shadowColor = '#2f252638';
    g.shadowOffsetX = depth;
    g.shadowOffsetY = depth * 1.3;
    g.shadowBlur = depth * 1.6;
    element();
    g.restore();
  }
  function leaf(p: string, x: number, y: number, angle: number, scale: number) {
    place(x, y, angle, scale, () => {
      cut(p, 'M0 0 Q8 -12 27 -9 Q23 5 0 0Z');
      line('#fff3c85e', 1, 1, 0, 19, -6);
    });
  }
  function grain() {
    const r = stream(181);
    const im = g.getImageData(0, 0, 1200, 900),
      a = im.data;
    for (let i = 0; i < a.length; i += 4) {
      const tooth = (r() + r() - 1) * 14;
      a[i] += tooth;
      a[i + 1] += tooth;
      a[i + 2] += 0.85 * tooth;
    }
    g.putImageData(im, 0, 0);
    for (let i = 0; i < 16600; i++) {
      const x = r() * 1200,
        y = r() * 900;
      line(i % 3 ? '#ffffee30' : '#26233226', 0.35 + r() * 0.5, x, y, x + r() * 4 - 2, y + 3 * r() - 1);
    }
  }
  return { box, cut, disc, poly, line, place, shadow, leaf, fade, halo, grain };
}
