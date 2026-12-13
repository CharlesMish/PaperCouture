// Project the full paper silhouette onto the floor, then let the window
// colour the card only where the beam crosses it. No material or UV edits.
let scratch: HTMLCanvasElement | undefined;
export function warmth(
  g: CanvasRenderingContext2D,
  image: HTMLCanvasElement,
  dx: number,
  dy: number,
  w: number,
  h: number,
  footX: number,
  footY: number,
) {
  if (!scratch) {
    scratch = document.createElement('canvas');
    scratch.width = 1200;
    scratch.height = 900;
  }
  const a = scratch,
    c = a.getContext('2d')!;
  c.save();
  c.clearRect(0, 0, 1200, 900);
  c.drawImage(image, dx, dy, w, h);
  c.globalCompositeOperation = 'source-in';
  c.fillStyle = '#532636';
  c.fillRect(0, 0, 1200, 900);
  g.save();
  g.beginPath();
  g.rect(0, footY - 4, 1122, 126);
  g.clip();
  g.globalAlpha = 0.27;
  g.translate(footX + 1, footY);
  g.transform(1, 0, -0.57, -0.19, 0, 0);
  g.translate(-footX, -footY);
  g.drawImage(a, 0, 0);
  g.restore();
  c.globalCompositeOperation = 'source-over';
  c.clearRect(0, 0, 1200, 900);
  c.drawImage(image, dx, dy, w, h);
  c.globalCompositeOperation = 'source-atop';
  const l = c.createLinearGradient(757, 620, 955, 620);
  l.addColorStop(0, '#ffc36c72');
  l.addColorStop(0.48, '#ffc36737');
  l.addColorStop(1, '#69335235');
  c.fillStyle = l;
  c.fillRect(0, 0, 1200, 900);
  c.fillStyle = '#ffdc8830';
  c.fill(new Path2D('M584 247L1123 678V889L584 632Z'));
  g.save();
  g.shadowColor = 'rgba(78,42,34,.20)';
  g.shadowOffsetX = 3;
  g.shadowOffsetY = 2;
  g.shadowBlur = 3;
  g.drawImage(a, 0, 0);
  g.restore();
  c.restore();
}
