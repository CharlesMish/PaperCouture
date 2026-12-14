import { blank, stream, type Context } from './cut';
import { garden } from './garden';
import { village } from './village';
import { theatre } from './theatre';
import { alley, drizzle } from './alley';
import './light.css';

const settings = {
  pavilionStudy: { light: 'Plum mist', action: 'Drifting petals', render: garden },
  tracksStage: { light: 'Blue hour', action: 'Falling snow', render: village },
  recitalStudy: { light: 'Golden hour', action: 'Floating dust', render: theatre },
  rainDiorama: { light: 'Lantern lane', action: 'Soft rain', render: alley },
};

type Setting = keyof typeof settings;

// Scene paper is painted below the figure, inside each room's ordinary
// scenery pass. Other pages reusing those rooms keep their original drawings.
const paper = new WeakMap<HTMLCanvasElement, { setting: Setting; picture: HTMLCanvasElement }>();
export function scenicPaper(g: Context, setting: Setting) {
  const plate = paper.get(g.canvas);
  if (plate?.setting === setting) g.drawImage(plate.picture, 0, 0);
}

function movement(setting: Setting, ctx: Context, seconds: number) {
  if (setting === 'rainDiorama') return drizzle(ctx, seconds);
  const r = stream(351);
  const snow = setting === 'tracksStage',
    dust = setting === 'recitalStudy';
  const n = snow ? 173 : dust ? 77 : 22;
  ctx.save();
  for (let i = 0; i < n; i++) {
    const depth = r(),
      phase = r() * 2 * Math.PI,
      wobble = phase + seconds * (0.45 + 0.5 * depth);
    const fall = (r() + (seconds * (0.45 + 0.6 * depth)) / (snow ? 17 : dust ? 53 : 24)) % 1;
    const y = dust ? 725 - fall * 474 : fall * 904 - 23;
    const x =
      (dust ? 395 + r() * 196 + 0.77 * (y - 246) : r() * 1240 - 20) +
      (dust ? 8 : snow ? 22 : 48) * Math.sin(wobble);
    const a = Math.min(1, 12 * fall, 8 * (1 - fall));
    const size = (snow ? 1.25 : dust ? 0.77 : 4.8) * (0.65 + 1.9 * depth);
    ctx.globalAlpha = a * (0.29 + 0.61 * depth) * (dust ? 0.74 + 0.25 * Math.cos(wobble * 2) : 1);
    if (snow || dust) {
      ctx.fillStyle = snow ? '#fffcf0' : '#fffaaf';
      ctx.beginPath();
      ctx.arc(x, y, size, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = ['#fae1d9', '#e88ca1', '#fad2cb'][i % 3];
      ctx.beginPath();
      ctx.ellipse(x, y, size * 0.65, size * (0.13 + 0.29 * Math.cos(wobble * 1.86) ** 2), wobble, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

/** Optional light and motion, independent from the stage's wardrobe history.
 * Capture the current still once after each real stage edit. Moving the paper
 * flecks never calls the WebGL renderer or mutates the arrangement. */
export function installAtmosphere(hook: string, canvas: HTMLCanvasElement, redraw: () => void) {
  if (!Object.hasOwn(settings, hook)) return;
  const key = hook as Setting;
  const scene = settings[key],
    reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const panel = document.createElement('div');
  panel.className = 'scene-light';
  panel.setAttribute('role', 'group');
  panel.setAttribute('aria-label', 'Light and movement');
  function button(text: string) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = text;
    panel.append(b);
    return b;
  }
  const plain = button('Original'),
    lit = button(scene.light),
    motion = button(scene.action);
  canvas.after(panel);
  let enabled = false,
    moving = false,
    visible = true,
    request = 0,
    elapsed = 0,
    previous = 0;
  let image: HTMLCanvasElement | undefined, still: HTMLCanvasElement | undefined;

  function playing() {
    return enabled && moving && !reduced.matches && !document.hidden && visible;
  }
  function frame(now: number) {
    if (!playing() || !canvas.isConnected) {
      request = 0;
      previous = 0;
      return;
    }
    if (still && now - previous >= 1000 / 24) {
      elapsed += previous ? Math.min(100, now - previous) / 1000 : 0;
      previous = now;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(still, 0, 0);
      movement(key, ctx, elapsed);
    }
    request = requestAnimationFrame(frame);
  }
  function resume() {
    if (playing() && !request) request = requestAnimationFrame(frame);
    if (!playing() && request) {
      cancelAnimationFrame(request);
      request = 0;
      previous = 0;
    }
  }
  function update() {
    plain.setAttribute('aria-pressed', String(!enabled));
    lit.setAttribute('aria-pressed', String(enabled));
    motion.setAttribute('aria-pressed', String(moving));
    motion.disabled = !enabled || reduced.matches;
    motion.title = reduced.matches
      ? 'Motion is off by your device preference.'
      : 'Toggle gentle movement in this light.';
    resume();
  }
  function set(value: unknown) {
    if (value !== 'on' && value !== 'off') return;
    enabled = value === 'on';
    if (enabled) {
      if (!image) {
        image = blank();
        scene.render(image.getContext('2d')!);
      }
      paper.set(canvas, { setting: key, picture: image });
    } else {
      paper.delete(canvas);
      moving = false;
      elapsed = 0;
    }
    update();
  }
  plain.onclick = () => {
    set('off');
    redraw();
  };
  lit.onclick = () => {
    set('on');
    redraw();
  };
  motion.onclick = () => {
    moving = !moving;
    update();
    redraw();
  };
  reduced.addEventListener('change', () => {
    moving = false;
    update();
    redraw();
  });
  document.addEventListener('visibilitychange', resume);
  new IntersectionObserver((entries) => {
    visible = entries[0].isIntersecting;
    resume();
  }).observe(canvas);
  set(new URLSearchParams(location.search).get('lighting') === 'on' ? 'on' : 'off');
  return {
    value: () => (enabled ? 'on' : 'off'),
    set,
    expose(ctx: Context, photograph: boolean) {
      if (!enabled) return;
      if (moving && !photograph) {
        still ??= blank();
        still.getContext('2d')!.drawImage(canvas, 0, 0);
      }
      movement(key, ctx, elapsed);
    },
  };
}
