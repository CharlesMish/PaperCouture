import { runStageStudy } from '../plum-stage/study';
import { originalItems, readStored, UNIT, type Arrangement } from '../plum-stage/garments';
import type { PaperDoll } from '../plum-stage/paperDoll';
import { drawGate, gateAt, ground, loadGate, registration } from './scenery';
import {
  GATE, LAY_SPOTS, LOOSE_AREA, SAVE_KEY, behind, depthTravel, gatePlacement, groundAt, metres, passRange, pxPerMetre,
  scaleAt, side, storedDoll, walkStep, MODULE_M,
} from './model';

const opening = (): Arrangement => ({ version: 2, items: originalItems(), mode: 'stage', doll: { x: GATE.x, depth: 0 },
  worn: { top: true, skirt: true, capelet: false }, loose: structuredClone(LAY_SPOTS) });
const pass = (paper: PaperDoll) => passRange(registration, paper.figure(), paper.silhouette());
/** Her measured sole, not a padded guide box, stands on the ground line. */
function project(a: Arrangement, paper: PaperDoll) {
  const fig = paper.figure(), scale = scaleAt(a.mode, a.doll.depth);
  return { x: a.doll.x, y: groundAt(a.mode, a.doll.depth) + (fig.sole - paper.feet) * UNIT * scale, scale };
}
const where = (a: Arrangement) => side(a.doll.depth) < 0 ? 'on the path in front of the gate' : side(a.doll.depth) > 0 ? 'beyond the gate' : 'in the open gateway';

loadGate().then(() => runStageStudy({
  hook: 'gateStudy', saveKey: SAVE_KEY, photoName: 'plum-garden-gate',
  readArrangement: raw => readStored(raw, { legacy: false, loose: LOOSE_AREA, doll: storedDoll }), opening,
  projection: project,
  depthTravel,
  walk: (a, to, paper) => walkStep(a.doll, to, pass(paper)),
  settle(a, paper) {
    if (side(a.doll.depth) !== 0) return;
    const range = pass(paper);
    if (!range) { a.doll = walkStep({ x: a.doll.x, depth: 0 }, { x: a.doll.x, depth: GATE.depth - GATE.band - .001 }, range); return 'Her outfit no longer clears the posts, so she steps back in front of the gate.'; }
    if (a.doll.x < range[0] || a.doll.x > range[1]) { a.doll.x = Math.min(range[1], Math.max(range[0], a.doll.x)); return 'She shifts in the gateway to keep clear of the posts.'; }
  },
  draw(ctx, a, drawDoll, paper) {
    ground(ctx, a.mode);
    const hidden = a.mode === 'stage' && behind(a.doll.depth);
    if (hidden) drawDoll();
    // The flat arrangement keeps every piece above the scenery, like the pinboard.
    drawGate(ctx, a.mode, paper.figure());
    if (!hidden) drawDoll();
  },
  occludes: (p, a, paper) => a.mode === 'stage' && behind(a.doll.depth) && gateAt(p.x, p.y, a.mode, paper.figure()),
  looseArea: LOOSE_AREA, laySpots: LAY_SPOTS,
  walks: [
    { id: 'through', to: { x: GATE.x, depth: .85 }, message: 'Through the open gate. Her whole outfit goes with her.' },
    { id: 'path', to: { x: GATE.x, depth: 0 }, message: 'Back on the stone path in front of the gate.' },
  ],
  dollHint: (a, paper) => (a.mode === 'stage' ? 'Up / down walks her through the gate or back. Her whole outfit travels together.' : 'Up / down walks her on the flat arrangement. Her size stays the same.')
    + (pass(paper) ? '' : ' Her outfit is now wider than the opening; the gate will not let her pass.'),
  canvasLabel: (a, wearing) => `${a.mode === 'stage' ? 'Shallow stage' : 'Flat arrangement'}: Plum Blossom at an open garden gate. She wears ${wearing}. She stands ${where(a)}. Drag her head to walk. Arrow keys move the selected piece.`,
  inspect(a, paper) {
    const fig = paper.figure(), sil = paper.silhouette(), range = pass(paper), ppm = pxPerMetre(fig, 'stage', GATE.depth);
    const at = gatePlacement(registration, fig, a.mode), m = (u: number) => metres(registration, u), t = project(a, paper);
    const screenY = (y: number) => t.y - (y - paper.feet) * UNIT * t.scale;
    return { figure: fig, silhouette: sil, pass: range, registration, placement: at, gateX: GATE.x, gateDepth: GATE.depth, band: GATE.band,
      groundAtGate: groundAt(a.mode, GATE.depth), pxPerMetreAtGate: ppm, moduleM: MODULE_M,
      openingM: m(registration.openR - registration.openL), clearHeightM: m(registration.groundY - registration.clearTop),
      outfitWidthM: (sil.maxX - sil.minX) / (fig.crown - fig.sole) * MODULE_M,
      // Lowest edge of the worn skirt capture above her sole (negative would drag on the stone).
      hemAboveSoleM: (a.items[1].y + paper.bounds.get('skirt')!.min.y - fig.sole) / (fig.crown - fig.sole) * MODULE_M,
      soleY: screenY(fig.sole), groundAtDoll: groundAt(a.mode, a.doll.depth), side: side(a.doll.depth),
      dollBox: { minX: t.x + sil.minX * UNIT * t.scale, maxX: t.x + sil.maxX * UNIT * t.scale, minY: screenY(sil.maxY), maxY: screenY(sil.minY) } };
  },
}));
