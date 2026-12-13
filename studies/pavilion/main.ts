import { runStageStudy } from '../plum-stage/study';
import { backdrop, pavilionBack, pavilionFront, frontAt } from './scenery';
import { SAVE_KEY, LOOSE_AREA, opening, projection, readArrangement, boundedDoll, depthTravel } from './model';

const inside = (depth: number) => depth > .48;
import { pavilionRail } from '../atelier/rail';
const garden = new URLSearchParams(location.search).get('moment')==='2';
runStageStudy({
  hook: 'pavilionStudy', saveKey: garden ? 'paper-couture:plum-rail:1' : SAVE_KEY, rail:garden ? pavilionRail:undefined, photoName: 'plum-pavilion',
  readArrangement: raw => readArrangement(raw), opening,
  projection: a => projection(a), depthTravel,
  walk: (_, to) => boundedDoll(to.x, to.depth),
  draw(ctx, a, drawDoll) {
    backdrop(ctx, a.mode); pavilionBack(ctx, a.mode);
    const behind = a.mode === 'stage' && inside(a.doll.depth);
    if (behind) drawDoll();
    pavilionFront(ctx, a.mode);
    if (!behind) drawDoll();
  },
  occludes: (p, a) => a.mode === 'stage' && inside(a.doll.depth) && frontAt(p.x, p.y),
  looseArea: LOOSE_AREA,
  laySpots: { top: { x: 1030, y: 300 }, skirt: { x: 1030, y: 660 }, capelet: { x: 1010, y: 460 } },
  walks: [
    { id: 'shelter', to: { x: 520, depth: .9 }, message: 'Beneath the roof. Her whole outfit stays together.' },
    { id: 'path', to: { x: 610, depth: 0 }, message: 'Back on the stone path.' },
  ],
  dollHint: a => a.mode === 'stage' ? 'Up / down moves her farther back / nearer. Her whole outfit travels together.' : 'Up / down moves her on the flat arrangement. Her size stays the same.',
  canvasLabel: (a, wearing) => `${a.mode === 'stage' ? 'Shallow stage' : 'Flat arrangement'}: Plum Blossom at a garden pavilion. She wears ${wearing}. ${inside(a.doll.depth) ? 'She stands beneath the roof.' : 'She stands on the path.'} Drag her head to walk. Arrow keys move the selected piece.`,
});
