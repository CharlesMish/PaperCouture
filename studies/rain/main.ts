import { runStageStudy } from '../plum-stage/study';
import { PARTS, LABELS, SAVE_KEY, LOOSE_AREA, LAY_SPOTS, board, opening, readArrangement, bounded, projection, depthTravel, replace, toggleUmbrella } from './model';
import { prepareScenery, backdrop, foreground, occludes } from './scenery';
import { umbrellaGrip } from '../../src/board/umbrella';
prepareScenery();
runStageStudy({
  hook: 'rainStudy', saveKey: SAVE_KEY, photoName: 'rain-doorway',
  wardrobe: { board: board(), parts: PARTS, halfWidth: 4, halfHeight: 5.5 }, labels: LABELS,
  workshopPath: 'index.html?scene=rain-shelter-planter',
  opening, readArrangement, projection, depthTravel,
  replacement: replace,
  primaryAction: { id: 'umbrella', label: a => a.items[4].foldRecipe!.umbrella === 'closed' ? 'Open umbrella' : 'Close umbrella', apply: toggleUmbrella },
  walk: (_, to) => bounded(to.x, to.depth),
  draw(ctx, a, drawDoll) { backdrop(ctx, a); drawDoll(); },
  occludes, foreground,
  looseArea: LOOSE_AREA, laySpots: LAY_SPOTS,
  walks: [{ id: 'door', to: { x: 540, depth: .8 }, message: 'At the doorway. Close her umbrella here, or change what she wears.' },
    { id: 'pavement', to: { x: 715, depth: 0 }, message: 'Back on the wet pavement, carrying everything she wears and holds.' }],
  dollHint: () => 'Drag her head, or use the arrows to walk. Her clothes and held umbrella travel together. The doorway and planter stay put.',
  canvasLabel: (a, wearing) => `${a.mode === 'stage' ? 'Shallow stage' : 'Flat arrangement'}: A Little Rain at a shop doorway. She wears or holds ${wearing}. Choose a piece also reaches clothes behind the doorway return.`,
  validate(a, paper) {
    const t = projection(a, paper), b = paper.silhouette();
    const left = t.x + b.minX * 148 * t.scale, right = t.x + b.maxX * 148 * t.scale;
    const top = t.y - (b.maxY - paper.feet) * 148 * t.scale;
    for (const part of PARTS) if (!a.worn[part]) {
      const box = paper.bounds.get(part)!, at = a.loose[part];
      if (at.x + box.min.x * 148 < 12 || at.x + box.max.x * 148 > 1188 || at.y - box.max.y * 148 < 12 || at.y - box.min.y * 148 > 888)
        return 'This loose piece needs more room. Move it toward the middle or try a smaller square; the earlier arrangement is kept.';
    }
    if (left < 12 || right > 1188 || top < 12) return 'This outfit needs more room. Move her toward the middle or try a smaller paper square; the earlier arrangement is kept.';
  },
  inspect(a, paper) {
    const t = projection(a, paper), item = a.items[4], g = umbrellaGrip(item)!, angle = -item.tilt * Math.PI / 180;
    const grip = { x: item.x + g.x * Math.cos(angle) - g.y * Math.sin(angle), y: item.y + g.x * Math.sin(angle) + g.y * Math.cos(angle) };
    return { figure: paper.figure(), silhouette: paper.silhouette(), grip, ground: 775 - depthTravel(a.mode) * a.doll.depth,
      screenGrip: { x: t.x + grip.x * 148 * t.scale, y: t.y - (grip.y - paper.feet) * 148 * t.scale },
      soleY: t.y - (Math.min(paper.figure().sole, ...PARTS.filter(p => p.endsWith('Boot') && a.worn[p]).map(p => a.items[PARTS.indexOf(p)].y + paper.bounds.get(p)!.min.y)) - paper.feet) * 148 * t.scale };
  },
});
