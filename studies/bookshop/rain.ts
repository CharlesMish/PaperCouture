// The weather lives on a transparent, pointer-free layer. Pausing it leaves
// the painted shower intact. No redraws of Three.js are needed for the rain.
export function installShower() {
  const layer = document.querySelector<HTMLCanvasElement>('#rainfall')!;
  const button = document.querySelector<HTMLButtonElement>('#animate')!;
  const ctx = layer.getContext('2d')!;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const rings = [
    [195, 815],
    [728, 864],
    [443, 777],
    [968, 793],
    [54, 791],
    [283, 861],
    [859, 753],
  ];
  let playing = !reduce.matches,
    frame = 0,
    previous = 0,
    elapsed = 0;
  let onScreen = true;
  function paint(now: number) {
    frame = requestAnimationFrame(paint);
    if (now - previous < 1000 / 24) return;
    elapsed += Math.min(80, now - previous) / 1000;
    previous = now;
    ctx.clearRect(0, 0, layer.width, layer.height);
    ctx.strokeStyle = '#f6f6e7';
    ctx.lineWidth = 1.3;
    for (let i = 0; i < 92; i++) {
      // Vary the depth, length and landing point of each thread of rain.
      const y = ((i * 137 + elapsed * (265 + (i % 9) * 31)) % (739 + (i % 73))) - 22;
      const x = ((i * 193.1 + 1490 - y * 0.26) % 1490) - 82;
      if (x < 420 && y < 693) continue;
      const d = 7 + (i % 12);
      ctx.globalAlpha = 0.19 + (i % 5) * 0.055;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - d * 0.26, y + d);
      ctx.stroke();
    }
    for (const [i, [x, y]] of rings.entries()) {
      const t = (elapsed * (0.43 + i * 0.033) + i * 0.373) % 1;
      ctx.globalAlpha = 0.56 * (1 - t);
      ctx.beginPath();
      ctx.ellipse(x, y, t * 39, t * 4, 0, 0, 2 * Math.PI);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  function sync() {
    button.disabled = reduce.matches;
    button.title = reduce.matches ? 'Motion is off by your device preference.' : 'Toggle rain and ripples.';
    button.setAttribute('aria-pressed', String(playing));
    button.textContent = playing ? 'Pause rain' : 'Animate rain';
    cancelAnimationFrame(frame);
    ctx.clearRect(0, 0, layer.width, layer.height);
    if (playing && !reduce.matches && onScreen && !document.hidden) {
      previous = performance.now();
      frame = requestAnimationFrame(paint);
    }
  }
  button.onclick = () => {
    playing = !playing;
    sync();
  };
  reduce.addEventListener('change', () => {
    playing = false;
    sync();
  });
  document.addEventListener('visibilitychange', sync);
  if ('IntersectionObserver' in window)
    new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      sync();
    }).observe(layer);
  sync();
}
