/** Fireflies are optional and never enter a saved photograph or a hit map. */
export function fireflies() {
  const toggle = document.getElementById('light')!;
  const g = (document.getElementById('flies') as HTMLCanvasElement).getContext('2d')!;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0,
    on = false,
    last = -Infinity;
  const draw = (ms: number) => {
    if (ms - last < 40) {
      frame = requestAnimationFrame(draw);
      return;
    }
    last = ms;
    const t = ms / 1000;
    g.clearRect(0, 0, 1200, 900);
    for (let i = 0; i < 24; i++) {
      const x = 60 + ((i * 787) % 1070) + 19 * Math.cos(t * 0.6 + i * 5),
        y = 448 + ((i * 173) % 298) + 17 * Math.sin(t * 0.85 + 2 * i);
      const k = (0.5 + 0.5 * Math.cos(i * 4.1 + t * (1 + (i % 6) * 0.15))) ** 2;
      g.globalAlpha = 0.05 + 0.95 * k;
      const r = 6 + 8 * k;
      const halo = g.createRadialGradient(x, y, 0, x, y, r);
      halo.addColorStop(0, '#fffdb8');
      halo.addColorStop(0.16, '#fdd86399');
      halo.addColorStop(1, '#fbd76500');
      g.fillStyle = halo;
      g.fillRect(x - r, y - r, r * 2, r * 2);
      g.beginPath();
      g.arc(x, y, 1.6, 0, Math.PI * 2);
      g.fillStyle = '#fffedf';
      g.fill();
    }
    if (!reduce.matches) frame = requestAnimationFrame(draw);
  };
  function update() {
    cancelAnimationFrame(frame);
    g.clearRect(0, 0, 1200, 900);
    last = -Infinity;
    if (on && !document.hidden) draw(performance.now());
  }
  toggle.onclick = () => {
    on = !on;
    toggle.setAttribute('aria-pressed', String(on));
    update();
  };
  document.addEventListener('visibilitychange', update);
  reduce.addEventListener('change', update);
}
