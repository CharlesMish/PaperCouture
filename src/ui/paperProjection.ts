import type { BoardItem } from '../board/model';
import type { PaperDesign } from '../papers/types';

/**
 * An orthographic fitting proof of the captured piece, laid flat on its own.
 * Sample the frontmost triangle on each ray once. This gives us a map from
 * preview pixels to actual sheet coordinates, including self-occlusion, for
 * the veil and the direct manipulation of a motif. No fold is reconstructed.
 * The full stage preview remains the authority for layers on the doll.
 */
export function paperProjection(item: BoardItem) {
  const { parts, materials, geometries } = item.snapshot;
  const w = 800,
    h = 600;
  const u = new Float32Array(w * h),
    v = new Float32Array(w * h);
  const depth = new Float32Array(w * h).fill(-Infinity),
    visible = new Uint8Array(w * h);
  const tilt = (-item.tilt * Math.PI) / 180,
    ct = Math.cos(tilt),
    st = Math.sin(tilt);
  const first = parts.find((p) => p.kind === 'mesh' && materials[p.material].paper);
  if (!first) return;
  let x0 = Infinity,
    x1 = -Infinity,
    y0 = Infinity,
    y1 = -Infinity;
  // The other sheets of a multi-square garment are fixed companions, such
  // as the folded umbrella handle. They receive no ink from this square.
  const meshes = parts.flatMap((part) => {
    const material = materials[part.material];
    const { position, uv } = geometries[part.geometry];
    if (part.kind !== 'mesh' || !material.paper || !uv) return [];
    const m = part.matrix,
      pts = [];
    for (let i = 0; i < position.length; i += 3) {
      const a = position[i],
        b = position[i + 1],
        c = position[i + 2];
      const wx = a * m[0] + b * m[4] + c * m[8] + m[12];
      const wy = a * m[1] + b * m[5] + c * m[9] + m[13];
      const x = ct * wx - st * wy,
        y = -ct * wy - st * wx;
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
      pts.push({
        x,
        y,
        z: a * m[2] + b * m[6] + c * m[10] + m[14],
        u: uv[(2 * i) / 3],
        v: 1 - uv[(2 * i) / 3 + 1],
      });
    }
    const side = part.geometry !== first.geometry ? 3 : material.paper.side === 'front' ? 1 : 2;
    return [{ pts, side, face: material.side }];
  });
  const scale = 0.83 * Math.min(w / (x1 - x0), h / (y1 - y0));
  if (!Number.isFinite(scale) || scale <= 0) return;
  for (const { pts, side, face } of meshes) {
    for (const p of pts) {
      p.x = (p.x - (x0 + x1) / 2) * scale + w / 2;
      p.y = (p.y - (y0 + y1) / 2) * scale + h / 2;
    }
    for (let i = 0; i + 2 < pts.length; i += 3) {
      const a = pts[i],
        b = pts[i + 1],
        c = pts[i + 2];
      const bx = b.x - a.x,
        by = b.y - a.y,
        cx = c.x - a.x,
        cy = c.y - a.y;
      const det = bx * cy - by * cx;
      // Inverted y turns a front-facing triangle clockwise on the canvas.
      if (Math.abs(det) < 1e-8 || (face === 0 && det > 0) || (face === 1 && det < 0)) continue;
      const left = Math.floor(Math.min(a.x, b.x, c.x)),
        right = Math.ceil(Math.max(a.x, b.x, c.x));
      const bottom = Math.ceil(Math.max(a.y, b.y, c.y));
      for (let y = Math.floor(Math.min(a.y, b.y, c.y)); y < bottom; y++) {
        for (let x = left; x < right; x++) {
          const dx = x + 0.5 - a.x,
            dy = y + 0.5 - a.y;
          const wb = (dx * cy - dy * cx) / det,
            wc = (dy * bx - dx * by) / det,
            wa = 1 - wb - wc;
          if (Math.min(wa, wb, wc) < -1e-7) continue;
          const k = y * w + x,
            z = wa * a.z + wb * b.z + wc * c.z;
          if (z < depth[k]) continue;
          depth[k] = z;
          visible[k] = side;
          u[k] = wa * a.u + wb * b.u + wc * c.u;
          v[k] = wa * a.v + wb * b.v + wc * c.v;
        }
      }
    }
  }

  const mask = document.createElement('canvas'),
    M = (mask.width = mask.height = 144);
  const masking = mask.getContext('2d')!;
  masking.fillStyle = 'rgba(23,44,42,.63)';
  masking.fillRect(0, 0, M, M);
  const tex = document.createElement('canvas'),
    N = (tex.width = tex.height = 768);
  const ink = tex.getContext('2d', { willReadFrequently: true })!;
  const offsets = new Uint32Array(u.length);
  // Find a contiguous square of print in the finished silhouette. Keep a
  // photograph off the fold boundary on first placement, where possible.
  const square = new Uint16Array(w * h);
  let best = 0,
    at = 0,
    printed = 0;
  function close(k: number, n: number) {
    return visible[n] === 1 && Math.hypot(u[k] - u[n], v[k] - v[n]) < 0.012;
  }
  for (let k = 0; k < visible.length; k++) {
    if (visible[k] !== 1) continue;
    printed++;
    masking.clearRect(Math.floor(u[k] * M) - 1, Math.floor(v[k] * M) - 1, 3, 3);
    const pixel = (t: number) => Math.max(0, Math.min(N - 1, Math.floor(t * N)));
    offsets[k] = (pixel(u[k]) + N * pixel(v[k])) * 4;
    square[k] =
      close(k, k - w) && close(k, k - 1) ? 1 + Math.min(square[k - w], square[k - 1], square[k - w - 1]) : 1;
    if (best < square[k]) {
      best = square[k];
      at = k;
    }
  }
  const centre = at - (w + 1) * Math.floor(best / 2);
  const span = Math.max(1, Math.floor(best / 5));
  const dx = u[centre + span] - u[centre],
    dy = v[centre + span] - v[centre];
  const landing =
    best > 3
      ? {
          x: u[centre],
          y: v[centre],
          turn: Math.round((Math.atan2(dy, dx) * 180) / Math.PI),
          scale: Math.max(0.02, Math.min(1, (best * 0.94 * Math.hypot(dx, dy)) / span)),
        }
      : undefined;
  const cut = document.createElement('canvas');
  cut.width = w;
  cut.height = h;
  const ctx = cut.getContext('2d')!,
    proof = ctx.createImageData(w, h);
  function draw(paper: PaperDesign, target: HTMLCanvasElement) {
    ink.clearRect(0, 0, N, N);
    paper.drawFront(ink, N);
    const front = ink.getImageData(0, 0, N, N).data;
    ink.clearRect(0, 0, N, N);
    paper.drawBack(ink, N);
    // Personal papers have a solid reverse.
    const back = ink.getImageData(0, 0, 1, 1).data,
      out = proof.data;
    for (let k = 0; k < visible.length; k++) {
      const side = visible[k],
        j = 4 * k;
      if (!side) continue;
      const color = side === 1 ? front : side === 2 ? back : grip,
        t = offsets[k];
      out[j] = color[t];
      out[j + 1] = color[t + 1];
      out[j + 2] = color[t + 2];
      out[j + 3] = 255;
    }
    ctx.putImageData(proof, 0, 0);
    const g = target.getContext('2d')!;
    g.save();
    g.fillStyle = '#e7e6d9';
    g.fillRect(0, 0, target.width, target.height);
    g.shadowColor = '#2e3e3145';
    g.shadowOffsetX = 5;
    g.shadowOffsetY = 9;
    g.shadowBlur = 16;
    g.drawImage(cut, 0, 0, target.width, target.height);
    g.restore();
  }
  const grip = [51, 73, 80];
  /** Hold onto the facet grabbed at the start, even across fold edges. */
  function drag(x: number, y: number) {
    const k = Math.floor(x * w) + w * Math.floor(y * h);
    if (visible[k] !== 1) return;
    const basis = (axis: number) => {
      for (const n of [2, -2, 1, -1]) {
        const q = k + n * axis;
        if (close(k, q)) return [(u[q] - u[k]) / n, (v[q] - v[k]) / n];
      }
      return [0, 0];
    };
    const [ax, ay] = basis(1),
      [bx, by] = basis(w);
    return (dx: number, dy: number) => ({ x: ax * dx * w + bx * dy * h, y: ay * dx * w + by * dy * h });
  }
  return { mask, landing, draw, drag, printed: printed > 0 };
}
