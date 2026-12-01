import * as THREE from 'three';
import type { FigureLook } from './model';

export type PinStyle = 'brass' | 'pearl' | 'red' | 'white' | 'black';

/** Decorative hardware only: its origin is the paper contact point, +z faces the viewer. */
export function makePin(style: PinStyle, radius: number): THREE.Group {
  const pin = new THREE.Group();
  pin.name = `Board pin · ${style}`;
  // Bound the depth independently of radius so a large preview pin does not
  // become a floating ornament. No geometry extends behind the contact plane.
  const r = THREE.MathUtils.clamp(Number.isFinite(radius) ? radius : .035, .012, .06);
  if (style === 'white' || style === 'black') return makeSlimPin(pin, style, r);
  const colors = { brass: '#b39659', pearl: '#e7dfcd', red: '#a84c43' } as const;
  const headMaterial = new THREE.MeshStandardMaterial({
    color: colors[style],
    metalness: style === 'brass' ? .62 : .05,
    roughness: style === 'pearl' ? .32 : .4,
  });
  const metalMaterial = new THREE.MeshStandardMaterial({ color: '#93877a', metalness: .65, roughness: .42 });
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(r * .45, r * .5, .004, 16), metalMaterial);
  collar.rotation.x = Math.PI / 2;
  collar.position.z = .002;
  pin.add(collar);

  const depth = Math.min(.024, r * .65);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(r * .12, r * .12, depth, 10), metalMaterial);
  shaft.rotation.x = Math.PI / 2;
  shaft.position.z = .004 + depth / 2;
  pin.add(shaft);

  const head = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), headMaterial);
  const headDepth = Math.min(r * .5, .018);
  head.scale.z = headDepth / r;
  head.position.set(-r * .07, r * .08, .004 + depth + headDepth);
  pin.add(head);
  for (const child of pin.children) {
    child.castShadow = true;
    child.receiveShadow = false;
  }
  pin.userData.decor = 'pin';
  pin.userData.style = style;
  pin.userData.radius = r;
  return pin;
}

/** Smaller, low-profile drawing-pin heads; the existing dome styles stay unchanged. */
function makeSlimPin(pin: THREE.Group, style: 'white' | 'black', radius: number): THREE.Group {
  const r = radius * .8;
  const headMaterial = new THREE.MeshStandardMaterial({
    color: style === 'white' ? '#f5f2ea' : '#34332f',
    metalness: .06,
    roughness: .43,
  });
  const metalMaterial = new THREE.MeshStandardMaterial({ color: '#888780', metalness: .65, roughness: .42 });
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(r * .34, r * .38, .002, 16), metalMaterial);
  collar.rotation.x = Math.PI / 2;
  collar.position.z = .001;
  pin.add(collar);

  const depth = Math.min(.006, r * .22);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(r * .09, r * .09, depth, 10), metalMaterial);
  shaft.rotation.x = Math.PI / 2;
  shaft.position.z = .002 + depth / 2;
  pin.add(shaft);

  const head = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), headMaterial);
  const headDepth = Math.min(.006, r * .16);
  head.scale.z = headDepth / r;
  head.position.z = .002 + depth + headDepth;
  pin.add(head);
  for (const child of pin.children) {
    child.castShadow = true;
    child.receiveShadow = false;
  }
  pin.userData.decor = 'pin';
  pin.userData.style = style;
  pin.userData.radius = r;
  return pin;
}

type Point = readonly [number, number];

interface GuideStroke {
  original: Float32Array;
  centers: Float64Array;
  scale: number;
}
const guideStrokes = new WeakMap<THREE.BufferGeometry, GuideStroke>();

/** A flat ribbon avoids platform-dependent WebGL line widths in preview and PNG. */
function stroke(points: readonly Point[], width: number, material: THREE.MeshBasicMaterial): THREE.Mesh {
  const positions: number[] = [];
  const centers: number[] = [];
  for (let i = 1; i < points.length; i++) {
    const [ax, ay] = points[i - 1], [bx, by] = points[i];
    const length = Math.hypot(bx - ax, by - ay);
    if (length === 0) continue;
    const nx = -(by - ay) / length * width / 2, ny = (bx - ax) / length * width / 2;
    positions.push(ax + nx, ay + ny, 0, ax - nx, ay - ny, 0, bx + nx, by + ny, 0,
      bx + nx, by + ny, 0, ax - nx, ay - ny, 0, bx - nx, by - ny, 0);
    centers.push(ax, ay, 0, ax, ay, 0, bx, by, 0, bx, by, 0, ax, ay, 0, bx, by, 0);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.computeBoundingSphere();
  guideStrokes.set(geometry, { original: new Float32Array(geometry.getAttribute('position').array),
    centers: new Float64Array(centers), scale: 1 });
  return new THREE.Mesh(geometry, material);
}

/** Keep the fitted guide's ribbon width unchanged while its centerline scales. */
export function setFigureGuideStrokeScale(figure: THREE.Object3D, scale: number): void {
  for (const child of figure.children) {
    if (!(child instanceof THREE.Mesh)) continue;
    const stroke = guideStrokes.get(child.geometry); if (!stroke || stroke.scale === scale) continue;
    const positions = child.geometry.getAttribute('position') as THREE.BufferAttribute;
    const values = positions.array;
    // Restore the exact original Float32 coordinates at 100%, including after
    // a size round trip. All other sizes reuse this same geometry and buffer.
    if (scale === 1) values.set(stroke.original);
    else for (let i = 0; i < values.length; i++)
      values[i] = stroke.centers[i] + (stroke.original[i] - stroke.centers[i]) / scale;
    positions.needsUpdate = true;
    child.geometry.computeBoundingBox();
    child.geometry.computeBoundingSphere();
    stroke.scale = scale;
  }
}

/** Exact prospective ribbon bounds, relative to the figure's board-space origin. */
export function figureGuideBounds(figure: THREE.Object3D, baseScale: number, scale: number, target: THREE.Box3): THREE.Box3 {
  target.makeEmpty();
  const worldScale = baseScale * scale;
  const envelope = figure.userData.envelope as { minX: number; maxX: number; minY: number; maxY: number } | undefined;
  if (envelope) {
    // Cut card scales whole, and the envelope leaves the forearms out so a
    // wave never pushes a dressed figure away from the edge of the board.
    target.min.set(envelope.minX * worldScale, envelope.minY * worldScale, 0);
    target.max.set(envelope.maxX * worldScale, envelope.maxY * worldScale, 0);
    return target;
  }
  for (const child of figure.children) {
    if (!(child instanceof THREE.Mesh)) continue;
    const stroke = guideStrokes.get(child.geometry); if (!stroke) continue;
    for (let i = 0; i < stroke.original.length; i += 3) {
      // Float32 rounding mirrors the actual reusable GPU position buffer.
      const x = (scale === 1 ? stroke.original[i] : Math.fround(stroke.centers[i] + (stroke.original[i] - stroke.centers[i]) / scale)) * worldScale;
      const y = (scale === 1 ? stroke.original[i+1] : Math.fround(stroke.centers[i+1] + (stroke.original[i+1] - stroke.centers[i+1]) / scale)) * worldScale;
      target.min.x = Math.min(target.min.x, x); target.max.x = Math.max(target.max.x, x);
      target.min.y = Math.min(target.min.y, y); target.max.y = Math.max(target.max.y, y);
    }
  }
  target.min.z = target.max.z = 0;
  return target;
}

/** Where the figures stand and how large they are. Both guide styles share it, so changing style keeps a figure in place. */
function figureLayout(count: 1 | 2, width: number, height: number) {
  const safeWidth = Number.isFinite(width) && width > 0 ? width : 3.6;
  const safeHeight = Number.isFinite(height) && height > 0 ? height : 4.2;
  const scale = Math.min(1, (safeHeight - .6) / 3.28,
    (safeWidth - .36) / (count === 2 ? 3.52 : 1.72));
  const fittedScale = Math.max(.05, scale);
  const centerOffset = count === 2 ? Math.min(safeWidth * .235, 1.1) : 0;
  const centers = count === 1 ? [0] : [-centerOffset, centerOffset];
  return { fittedScale, centers };
}

function curve(points: readonly Point[]): Point[] {
  return new THREE.SplineCurve(points.map(([x, y]) => new THREE.Vector2(x, y)))
    .getPoints(Math.max(24, points.length * 8)).map(p => [p.x, p.y]);
}

/**
 * Optional, flat dressing references, not anatomical sizing or a fitted mannequin.
 * The caller places this group above the backing and below every paper piece;
 * visibility and inclusion in the export are the caller's choice.
 */
export function makeFigureGuides(count: 1 | 2, width: number, height: number, tone: 'light' | 'dark'): THREE.Group {
  const guides = new THREE.Group();
  guides.name = count === 1 ? 'One dressing guide' : 'Two dressing guides';
  // A subpixel outline was too faint against the cork grain on phone previews.
  // Light marks on slate need less weight than the dark natural/rose stencil.
  const strokeWidth = tone === 'light' ? .009 : .011;
  const material = new THREE.MeshBasicMaterial({
    color: tone === 'light' ? '#f4ede0' : '#655f53',
    transparent: true,
    opacity: tone === 'light' ? .42 : .50,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  // Keep the same clothing scale on both boards when space permits. Roomy adds
  // air around the figures instead of enlarging the suggested body dimensions.
  const { fittedScale, centers } = figureLayout(count, width, height);
  const landmarks: { centerX: number; head: Point; shoulder: Point; waist: Point; feetY: number; scale: number }[] = [];

  for (const centerX of centers) {
    const figure = new THREE.Group();
    figure.position.x = centerX;
    figure.scale.setScalar(fittedScale);
    figure.name = 'Dressing outline';
    const line = (points: readonly Point[], smooth = true, weight = strokeWidth) => {
      figure.add(stroke(smooth ? curve(points) : points, weight, material));
    };

    // Quiet oval, open neck and shoulders. No face, fill, clothing or implied pose.
    const head: Point[] = [];
    for (let i = 0; i <= 64; i++) {
      const angle = i / 64 * Math.PI * 2;
      head.push([Math.cos(angle) * .145, 1.41 + Math.sin(angle) * .19]);
    }
    line(head, false);
    for (const side of [-1, 1]) {
      const mirror = (points: readonly Point[]): Point[] => points.map(([x, y]) => [x * side, y]);
      // Neck into shoulder, relaxed arm, and a short open hand indication.
      line(mirror([[.10, 1.245], [.10, 1.11], [.34, 1.02], [.60, .93], [.68, .59], [.74, .24], [.79, -.18]]));
      line(mirror([[.79, -.18], [.805, -.27], [.76, -.32]]));
      line(mirror([[.67, -.20], [.65, .22], [.56, .58], [.48, .76]]));
      // Torso and leg outlines deliberately remain thin under the pinned paper.
      line(mirror([[.48, .76], [.41, .38], [.30, -.14], [.40, -.48], [.34, -.86], [.29, -1.47]]));
      line(mirror([[0, -.57], [.14, -.90], [.17, -1.46]]));
      line(mirror([[.17, -1.46], [.16, -1.58], [.36, -1.58], [.42, -1.54], [.29, -1.47]]));
    }
    // A faint waist registration mark gives a useful stacking reference without
    // painting a solid torso or forcing garments to follow a predefined shape.
    line([[-.30, -.14], [-.15, -.14]], false, strokeWidth * 5 / 7);
    line([[.15, -.14], [.30, -.14]], false, strokeWidth * 5 / 7);
    guides.add(figure);
    landmarks.push({
      centerX,
      head: [centerX, 1.41 * fittedScale],
      shoulder: [centerX, .93 * fittedScale],
      waist: [centerX, -.14 * fittedScale],
      feetY: -1.58 * fittedScale,
      scale: fittedScale,
    });
  }
  guides.userData.decor = 'figure-guides';
  guides.userData.landmarks = landmarks;
  return guides;
}

/** The paper figure's own measures, in the outline guide's units: origin near the waist, +y up. */
const DOLL = { head: [0, 1.36] as Point, r: .26, shoulderY: .98, shoulder: [.32, .84] as Point, elbow: [.58, .37] as Point, forearm: .72, limb: .135 };
/** Card strata used when a shirt collar slips behind the cut neck. */
export const PAPER_FIGURE_NECK = { y: DOLL.shoulderY, bodyDepth: .0012, chestDepth: .00165, neckDepth: .0021 };
export const PAPER_FIGURE_DEFAULT_ARM = 8;
/** Shoulders to hips, head to feet: what a piece must sit on to be worn. Narrower than the envelope, which reaches the elbows. */
export const PAPER_FIGURE_BODY = { minX: -.46, maxX: .46, minY: -1.72, maxY: 1.88 };

function cardMesh(shape: THREE.Shape, material: THREE.Material, z: number): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.ShapeGeometry(shape, 24), material);
  mesh.position.z = z; mesh.castShadow = true; mesh.receiveShadow = true;
  return mesh;
}
const polygon = (points: readonly Point[]) => new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));

/**
 * Cut card figures that clothes are pinned on: a second style of the dressing
 * guide, standing where the outline stands. Only the head tilts and the
 * forearms turn at the elbow; nothing here is folded, and no face is drawn.
 */
export function makePaperFigures(count: 1 | 2, width: number, height: number, looks: readonly FigureLook[]): THREE.Group {
  const figures = new THREE.Group();
  figures.name = count === 1 ? 'One paper figure' : 'Two paper figures';
  const { fittedScale, centers } = figureLayout(count, width, height);
  const paper = (color: string) => new THREE.MeshStandardMaterial({ color, roughness: .96, metalness: 0, side: THREE.DoubleSide });
  const card = paper('#f3ecdf'), ink = paper('#211e22'), thong = paper('#8c2f2a');
  const [hx, hy] = DOLL.head, r = DOLL.r, w = DOLL.limb / 2;
  const landmarks: { centerX: number; head: Point; shoulder: Point; waist: Point; feetY: number; scale: number }[] = [];

  for (const [index, centerX] of centers.entries()) {
    const look = looks[index] ?? {}, tilt = -(look.head ?? 0) * Math.PI / 180;
    const figure = new THREE.Group();
    figure.name = 'Paper figure';

    // Hair behind everything, so long hair falls behind the shoulders.
    const head = new THREE.Group(); head.name = 'head'; head.position.set(hx, hy, 0); head.rotation.z = tilt;
    const back = new THREE.Shape();
    if (look.hair === 'long') {
      back.moveTo(-r * 1.12, r * .3); back.quadraticCurveTo(-r * 1.2, r * 1.3, 0, r * 1.28); back.quadraticCurveTo(r * 1.2, r * 1.3, r * 1.12, r * .3);
      // Long enough to fall behind the shoulders, short enough to stay inside her bounds at a full tilt.
      back.lineTo(r * 1.3, -r * 3.6); back.lineTo(-r * 1.3, -r * 3.6); back.closePath();
    } else if (look.hair === 'bun') {
      back.absellipse(0, r * .2, r * 1.5, r * 1.02, 0, Math.PI * 2);
      head.add(cardMesh(new THREE.Shape().absellipse(0, r * 1.42, r * .62, r * .5, 0, Math.PI * 2), ink, 0));
    } else {
      back.moveTo(-r * 1.16, -r * 1.02); back.lineTo(-r * 1.16, r * .3); back.quadraticCurveTo(-r * 1.2, r * 1.3, 0, r * 1.3);
      back.quadraticCurveTo(r * 1.2, r * 1.3, r * 1.16, r * .3); back.lineTo(r * 1.16, -r * 1.02); back.closePath();
    }
    head.add(cardMesh(back, ink, 0));
    head.add(cardMesh(new THREE.Shape().absellipse(0, 0, r * .96, r, 0, Math.PI * 2), card, .0027));
    const fringe = new THREE.Shape();
    if (look.hair === 'bun') {
      fringe.moveTo(-r, r * .28); fringe.quadraticCurveTo(-r * .5, r * 1.25, 0, r * 1.12); fringe.quadraticCurveTo(r * .5, r * 1.25, r, r * .28);
      fringe.quadraticCurveTo(r * .45, r * .78, 0, r * .58); fringe.quadraticCurveTo(-r * .45, r * .78, -r, r * .28);
    } else {
      fringe.moveTo(-r, r * .22); fringe.quadraticCurveTo(-r * 1.02, r * 1.14, 0, r * 1.12); fringe.quadraticCurveTo(r * 1.02, r * 1.14, r, r * .22); fringe.closePath();
    }
    head.add(cardMesh(fringe, ink, .0033));
    figure.add(head);
    const cardBounds = new THREE.Box3().setFromObject(head, true);

    // The neck follows the head a little, as a strip of card would.
    const neck = new THREE.Group(); neck.position.set(hx, hy, 0); neck.rotation.z = tilt * .35;
    // The tip slips into a camp collar. On bare card it lies over the torso.
    const halfNeck = r * .27, neckTip = DOLL.shoulderY - .06 - hy;
    neck.add(cardMesh(polygon([[-halfNeck, -r * .5], [halfNeck, -r * .5],
      [halfNeck, neckTip + halfNeck], [0, neckTip], [-halfNeck, neckTip + halfNeck]]), card, PAPER_FIGURE_NECK.neckDepth));
    figure.add(neck);

    // One piece of card from the shoulders to the ankles: the silhouette to pin clothes on.
    const half: Point[] = [[.085, 1.04], [.11, .995], [.33, .92], [.38, .84], [.31, .60], [.27, .08], [.36, -.36], [.30, -.95], [.215, -1.50]];
    const inner: Point[] = [[.075, -1.50], [.09, -.95], [0, -.50]];
    const body = new THREE.Shape(); body.moveTo(...half[0]);
    body.splineThru(half.slice(1).map(([x, y]) => new THREE.Vector2(x, y)));
    for (const [x, y] of inner) body.lineTo(x, y);
    for (const [x, y] of inner.slice(0, -1).reverse()) body.lineTo(-x, y);
    body.lineTo(-half.at(-1)![0], half.at(-1)![1]);
    body.splineThru(half.slice(0, -1).reverse().map(([x, y]) => new THREE.Vector2(-x, y)));
    body.closePath();
    figure.add(cardMesh(body, card, PAPER_FIGURE_NECK.bodyDepth));
    // A shallow V of the existing card torso can sit ahead of a wrap lining.
    // Its upper corners stay inside the shoulder outline at every head tilt.
    const chest = polygon([[-.08, 1], [.08, 1], [.17, .9], [.145, .84], [0, .69], [-.145, .84], [-.17, .9]]);
    figure.add(cardMesh(chest, card, PAPER_FIGURE_NECK.chestDepth));

    const hands: Point[] = [];
    for (const side of [-1, 1]) {
      const [sx, sy] = DOLL.shoulder, [ex, ey] = DOLL.elbow, length = Math.hypot(ex - sx, ey - sy);
      const nx = -(ey - sy) / length * w, ny = (ex - sx) / length * w;
      // Upper arm to a fixed elbow, both set to lie inside the camp shirt's sleeve at its
      // usual size, so the forearm comes out of the sleeve rather than over it.
      figure.add(cardMesh(polygon([[sx + nx, sy + ny], [sx - nx, sy - ny], [ex - nx, ey - ny], [ex + nx, ey + ny]].map(([x, y]) => [x * side, y] as Point)), card, .0009));
      figure.add(cardMesh(new THREE.Shape().absarc(ex * side, ey, w * 1.08, 0, Math.PI * 2), card, .0009));
      const raise = (side < 0 ? look.left : look.right) ?? PAPER_FIGURE_DEFAULT_ARM;
      const forearm = new THREE.Group(); forearm.position.set(ex * side, ey, 0); forearm.rotation.z = side * raise * Math.PI / 180;
      const strip = new THREE.Shape(); strip.moveTo(-w, 0); strip.lineTo(-w, -(DOLL.forearm - w)); strip.absarc(0, -(DOLL.forearm - w), w, Math.PI, Math.PI * 2); strip.lineTo(w, 0); strip.closePath();
      forearm.add(cardMesh(strip, card, .0006));
      figure.add(forearm);
      const reach = DOLL.forearm - w, turn = side * raise * Math.PI / 180;
      hands.push([ex * side + Math.sin(turn) * reach, ey - Math.cos(turn) * reach]);

      const foot = new THREE.Group(); foot.name = 'foot'; foot.position.set(.18 * side, -1.44, 0); foot.rotation.z = side * 5 * Math.PI / 180;
      const sole = new THREE.Shape(); sole.moveTo(-.097, 0); sole.lineTo(-.097, -.138); sole.quadraticCurveTo(-.097, -.234, 0, -.234); sole.quadraticCurveTo(.097, -.234, .097, -.138); sole.lineTo(.097, 0); sole.closePath();
      foot.add(cardMesh(sole, card, .0018));
      // The thong of a sandal, as two narrow strips.
      for (const x of [-.069, .069]) {
        const dx = -x, dy = -.087, n = Math.hypot(dx, dy), ox = -dy / n * .0105, oy = dx / n * .0105;
        foot.add(cardMesh(polygon([[x + ox, -.115 + oy], [x - ox, -.115 - oy], [-ox, -.202 - oy], [ox, -.202 + oy]]), thong, .0022));
      }
      figure.add(foot);
      cardBounds.expandByObject(foot, true);
    }
    // Measure the actual crown and sandals while the figure is still in local
    // coordinates. Horizontal clearance stops at the fixed elbows so waving
    // a hand never changes how far the dressed doll can travel.
    figure.userData.envelope = { minX: -.68, maxX: .68, minY: cardBounds.min.y, maxY: cardBounds.max.y };
    figure.position.x = centerX; figure.scale.setScalar(fittedScale);
    // The middle of each hand, so a piece laid there can be told as held.
    figure.userData.hands = hands;
    figure.userData.handRadius = w;
    // Where a pin goes: the crown of the head, after its tilt.
    figure.userData.pinPoint = [hx - Math.sin(tilt) * r * .98, hy + Math.cos(tilt) * r * .98] as Point;
    figures.add(figure);
    landmarks.push({ centerX, head: [centerX, hy * fittedScale], shoulder: [centerX, DOLL.shoulderY * fittedScale],
      waist: [centerX, .08 * fittedScale], feetY: -1.674 * fittedScale, scale: fittedScale });
  }
  figures.userData.decor = 'figure-guides';
  figures.userData.paper = true;
  figures.userData.landmarks = landmarks;
  return figures;
}

/** Frees resources owned by makePin/makeFigureGuides, including shared materials once. */
export function disposeDecor(group: THREE.Group): void {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  group.traverse(object => {
    if (!(object instanceof THREE.Mesh)) return;
    geometries.add(object.geometry);
    for (const material of Array.isArray(object.material) ? object.material : [object.material]) materials.add(material);
  });
  for (const geometry of geometries) geometry.dispose();
  for (const material of materials) { (material as THREE.MeshStandardMaterial).map?.dispose(); material.dispose(); }
  group.removeFromParent();
  group.clear();
}
