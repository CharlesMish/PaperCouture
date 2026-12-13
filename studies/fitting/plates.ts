import { type Fitting, type Outfit, findings, layerNames, poseNames, topNames } from './model';

export const views = ['Whole look', 'Arms', 'Waist'] as const;
export type View = (typeof views)[number];
const unit = 200;
const panels = new Map<View, HTMLCanvasElement>();
function card(w: number, h: number) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return canvas;
}

// One paper arch, mirrored for the second view. The figure sits on top of the
// scenery so both silhouettes, even the raised hands, remain completely visible.
function alcove(view: View) {
  if (panels.has(view)) return panels.get(view)!;
  const canvas = card(800, 1000),
    c = canvas.getContext('2d')!;
  c.scale(2, 2);
  const shape = (paint: string | CanvasGradient, d: string) => {
    c.fillStyle = paint;
    c.fill(new Path2D(d));
  };
  const rect = (paint: string, x: number, y: number, w: number, h: number) => {
    c.fillStyle = paint;
    c.fillRect(x, y, w, h);
  };
  const dot = (paint: string, x: number, y: number, w: number, h = w) => {
    c.fillStyle = paint;
    c.beginPath();
    c.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
    c.fill();
  };
  const wall = c.createLinearGradient(0, 0, 375, 444);
  wall.addColorStop(0, '#c8d9ca');
  wall.addColorStop(0.5, '#eff0dc');
  wall.addColorStop(1, '#dedabd');
  c.fillStyle = wall;
  c.fillRect(0, 0, 400, 500);
  if (view === 'Whole look') {
    shape('#ffffff38', 'M0 172 L267 0 H369 L0 240Z M0 256L380 0H400V60L0 321Z');
    rect('#b4beaa', 0, 377, 400, 3);
    rect('#a0b3a8', 0, 380, 400, 44);
    for (let x = 17; x < 400; x += 45) {
      rect('#78887f55', x, 380, 1.5, 44);
      rect('#fff2d544', x + 1.5, 380, 1, 44);
    }
    rect('#7b9187', 0, 418, 400, 9);
    rect('#c09878', 0, 427, 400, 73);
    for (let y = 432; y < 500; y += 13) rect('#88604747', 0, y, 400, 1.5);
    dot('#847c5a65', 204, 464, 146, 24);
    dot('#bd704d', 200, 458, 146, 26);
    dot('#db9060', 200, 455, 144, 24);
    dot('#f1bd80', 200, 454, 134, 21);
    dot('#d4835c', 200, 454, 126, 19);
    dot('#894f3344', 202, 455, 53, 6);
    // Rounded lintel and front panel.
    shape('#99a891', 'M0 0H400V141Q400 24 204 24Q2 24 0 148Z');
    shape('#517772', 'M0 0H400V138Q393 16 204 16Q4 16 0 148Z');
    shape('#244f4f', 'M0 0H400V127Q393 11 204 11Q4 11 0 130Z');
    // Folded drape and tasseled tie.
    shape('#293e372e', 'M0 4H89Q84 120 36 230 L63 456L-5 464Z');
    shape('#315f58', 'M0 0H81Q77 112 25 230L54 452L30 456L17 452L0 456Z');
    shape('#608e79', 'M10 0H43Q46 152 11 226L24 454L7 453L5 213Z');
    shape('#447567', 'M65 0H80Q74 140 23 228L52 452L33 455L19 223Q57 105 65 0Z');
    shape('#1c4845', 'M54 0H64L12 230L34 454L24 454L10 235Z');
    shape('#dfa758', 'M0 221L30 211L31 219L0 230Z M25 236L20 273L34 272L30 236Z');
    rect('#f8cc73', 26, 215, 1.5, 21);
    dot('#d8944a', 27, 236, 5);
    for (const [x, y] of [
      [129, 66],
      [348, 350],
      [304, 93],
    ]) {
      c.save();
      c.translate(x, y);
      shape('#bf8639', 'M0 -7L1 -1L5 0L1 1L0 7L-1 1L-5 0L-1 -1Z');
      c.restore();
    }
  } else {
    for (let i = 0; i < 500; i += 25) {
      rect('#6a948324', i, 0, 1, 500);
      rect('#6a948324', 0, i, 400, 1);
    }
    rect('#245651', 0, 0, 7, 500);
  }
  // The brass rule has one tick per paper centimetre at the current zoom.
  const spacing = scale(view) / 10;
  rect('#35615c', 382, 0, 18, 500);
  for (let i = -25; i <= 25; i++) rect('#ebcd91', 385, 250 + spacing * i, i % 5 ? 5 : 11, 1);
  const img = c.getImageData(0, 0, 800, 1000);
  let seed = 747;
  for (let i = 0; i < img.data.length; i += 4) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const noise = (seed / 4294967296 - 0.5) * 16;
    for (let j = 0; j <= 2; j++) img.data[i + j] += noise;
  }
  c.putImageData(img, 0, 0);
  panels.set(view, canvas);
  return canvas;
}

// Screen px per board unit at 400 × 500 per plate.
const scale = (view: View) => (view === 'Whole look' ? 115 : view === 'Arms' ? 212 : 314);
export function show(canvas: HTMLCanvasElement, fit: Fitting, view: View, highlight: boolean) {
  const c = canvas.getContext('2d')!,
    base = alcove(view);
  c.save();
  c.scale(2, 2);
  [fit.alone, fit.dressed].forEach((image, i) => {
    c.save();
    c.translate(i * 400, 0);
    c.beginPath();
    c.rect(0, 0, 400, 500);
    c.clip();
    if (i) {
      c.translate(400, 0);
      c.scale(-1, 1);
    }
    c.drawImage(base, 0, 0, 400, 500);
    if (i) {
      c.scale(-1, 1);
      c.translate(-400, 0);
    }
    const s = scale(view),
      w = (image.width * s) / unit,
      h = (image.height * s) / unit;
    const x = (view === 'Whole look' ? (i ? 188 : 212) : i ? 209 : 191) - w / 2;
    const y = (view === 'Whole look' ? 262 : view === 'Arms' ? 368 : 231 + fit.band * s) - h / 2;
    c.save();
    c.shadowColor = '#24282040';
    c.shadowBlur = 7;
    c.shadowOffsetX = 6;
    c.shadowOffsetY = 6;
    c.drawImage(image, x, y, w, h);
    c.restore();
    if (highlight) c.drawImage(fit.masks[i], x, y, w, h);
    if (view === 'Waist' && !i) {
      for (const [line, color] of [
        [fit.hem, '#9a4023'],
        [fit.band, '#153d3b'],
      ] as const) {
        const at = 231 + (fit.band - line) * s;
        c.strokeStyle = color;
        c.lineWidth = 1.4;
        c.setLineDash([4, 4]);
        c.beginPath();
        c.moveTo(15, at);
        c.lineTo(372, at);
        c.stroke();
      }
    }
    c.restore();
  });
  c.restore();
}

export function photograph(
  src: HTMLCanvasElement,
  outfit: Outfit,
  pair: Fitting,
  view: View,
  paper: string,
  skirt: string,
) {
  const print = card(1740, 1400),
    c = print.getContext('2d')!;
  c.fillStyle = '#f7f2e6';
  c.fillRect(0, 0, print.width, print.height);
  c.drawImage(src, 70, 174);
  c.fillStyle = '#153d3b';
  c.font = '700 71px signature, Georgia, serif';
  c.fillText('Paper Couture  ·  Fitting room', 70, 105);
  c.font = '30px cloth, sans-serif';
  c.textAlign = 'right';
  c.fillText(poseNames[outfit.pose] + '   /   ' + view, 1670, 102);
  c.textAlign = 'center';
  c.font = '700 40px signature, Georgia, serif';
  c.fillText(topNames[outfit.top] + '  ·  ' + outfit.size + ' cm', 470, 1234);
  c.fillText('With ' + layerNames[outfit.layer].toLowerCase(), 1270, 1234);
  const f = findings(outfit, pair);
  c.font = '29px cloth, sans-serif';
  c.fillStyle = '#76523f';
  c.fillText(paper + '   /   ' + skirt, 870, 1290, 1530);
  c.fillText(
    'Waist   ' +
      f.waist +
      '       ·       Forearm overlap   ' +
      f.arms +
      '       ·       Top past layer   ' +
      f.edges,
    870,
    1345,
  );
  print.toBlob((blob) => {
    if (!blob) return;
    const a = document.createElement('a');
    a.download = 'fitting-' + outfit.top + '-' + outfit.size + 'cm.png';
    a.href = URL.createObjectURL(blob);
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  });
}
