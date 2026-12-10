import { runStageStudy } from '../plum-stage/study';
import { board, opening, readArrangement, projection, depthTravel, bounded, replacement, PARTS, LABELS, SAVE_KEY, LOOSE_AREA, LAY_SPOTS } from './model';
import { backdrop, foreground, occludes } from './scenery';
runStageStudy({ hook: 'tracksStage', saveKey: SAVE_KEY, photoName: 'first-tracks',
  wardrobe: { board: board(), parts: PARTS, outerLayer: 'coat', halfWidth: 3, halfHeight: 3.2 }, labels: LABELS,
  workshopPath: 'index.html?scene=first-tracks-in-front', opening, readArrangement, projection, depthTravel, replacement,
  primaryAction: { id: 'mitten', label: a => a.worn.rightMitten ? 'Lay the spare mitten down' : 'Put on the spare mitten', apply: a => { a.worn.rightMitten = !a.worn.rightMitten; a.loose.rightMitten = { ...LAY_SPOTS.rightMitten }; return a.worn.rightMitten ? 'Both mittens on, ready for the snow.' : 'The spare mitten waits beside her.'; } },
  walk: (_, to) => bounded(to.x, to.depth),
  walks: [{ id: 'tree', to: { x: 790, depth: .8 }, message: 'Near the bare tree.' }, { id: 'snow', to: { x: 570, depth: 0 }, message: 'Back at the first bootprints.' }],
  draw(ctx, a, drawDoll) { backdrop(ctx, a); drawDoll(); }, foreground, occludes,
  looseArea: LOOSE_AREA, laySpots: LAY_SPOTS,
  dollHint: () => 'Drag her head to walk through the snow. Her clothes and mittens travel with her; the trees and drift stay put.',
  canvasLabel: (a, wearing) => `First Tracks, ${a.mode === 'stage' ? 'shallow stage' : 'flat arrangement'}. She wears ${wearing}. Choose a piece reaches anything behind the snowdrift.`,
  validate(a, p) {
    const t = projection(a, p), b = p.silhouette();
    if (t.x + b.minX * 148 * t.scale < 12 || t.x + b.maxX * 148 * t.scale > 1188 || t.y - (b.maxY - p.feet) * 148 * t.scale < 12) return 'This outfit needs more room. Try a smaller square or move her toward the centre.';
    for (const part of PARTS) if (!a.worn[part]) { const b = p.bounds.get(part)!, at = a.loose[part];
      if (at.x + b.min.x * 148 < 12 || at.x + b.max.x * 148 > 1188 || at.y - b.max.y * 148 < 12 || at.y - b.min.y * 148 > 888) return 'Move the loose piece toward the middle before making it larger.';
    }
  },
  inspect(a, p) { const t = projection(a, p); const b = p.silhouette(); return { ground: 790 - depthTravel(a.mode) * a.doll.depth, paintedBottom: t.y - (b.minY - p.feet) * 148 * t.scale, feet: p.feet, silhouette: b, projection: t }; },
});
