import { runStageStudy } from '../plum-stage/study';
import type { PaperDoll } from '../plum-stage/paperDoll';
import { EARLIER_SKIRT_X, historicalItems, originalBoard, originalItems, readStored, type Arrangement } from '../plum-stage/garments';
import { resizeSnapshot } from '../../src/board/snapshot';
import { backdrop, pavilionBack, pavilionFront, frontAt } from '../pavilion/scenery';
import { LOOSE_AREA, projection, boundedDoll, depthTravel } from '../pavilion/model';
import { FITS, fitOf, fittedSkirt } from './fits';
import { classify, identify, waist, OWNERS, type Owner } from './identify';

/** Plum Blossom: a waist fit study. The pavilion's own scenery, doll, pose and
 * projection, with the skirt placed by one of three fits. Nothing else changes,
 * so the waist is the only difference between them. It opens on the earlier
 * fit, so the chosen centred fit is one step away, as in the comparison. */
const SAVE_KEY = 'paper-couture:plum-fit-study:1';
const skirts = () => FITS.map(fit => fittedSkirt(originalItems()[1], fit, EARLIER_SKIRT_X, resizeSnapshot));
// Fixed evidence: the top and capelet as first compared (classic shoulders), whatever the scene now ships.
const withFit = (index: number) => { const items = historicalItems(); items[1] = skirts()[index]; return items; };
const opening = (): Arrangement => ({ version: 2, items: withFit(0), mode: 'stage', doll: { x: 610, depth: 0 },
  worn: { top: true, skirt: true, capelet: false },
  loose: { top: { x: 1025, y: 400 }, skirt: { x: 1025, y: 635 }, capelet: { x: 1025, y: 360 } } });
const fit = (a: Arrangement) => fitOf(a.items[1], skirts());
const inside = (depth: number) => depth > .48;
const ids = Object.fromEntries(originalBoard().items.map((item, i) => [item.id, (['top', 'skirt', 'capelet'] as const)[i]]));
let doll: PaperDoll | undefined;

/** "Which paper is which": the live ownership map of her waist and torso. */
const panel = document.getElementById('which') as HTMLDetailsElement, view = document.getElementById('which-map') as HTMLCanvasElement;
const legend: [Owner, string][] = [['doll', 'Doll'], ['top:front', 'Oat top'], ['top:back', 'Oat top, paper backing'], ['top:lining', 'Oat top, lining'],
  ['skirt:front', 'Skirt'], ['skirt:back', 'Skirt, paper backing'], ['capelet:front', 'Capelet'], ['capelet:back', 'Capelet, paper backing'], ['capelet:lining', 'Capelet, lining']];
document.getElementById('which-legend')!.innerHTML = legend.map(([k, label]) => `<li><span style="background:${OWNERS[k]}"></span>${label}</li>`).join('');
let pending = 0;
function scheduleMap() { if (!panel.open || pending) return; pending = requestAnimationFrame(() => { pending = 0; drawMap(); }); }
function drawMap() {
  if (!doll) return;
  const map = identify(doll, ids), c = view.getContext('2d')!;
  // Torso and waist: board x ±1.2, y 1.0 to −0.9 (the doll capture is 200 px per unit, centred).
  c.clearRect(0, 0, view.width, view.height); c.drawImage(map, 480 - 240, 560 - 200, 480, 380, 0, 0, view.width, view.height);
  view.dataset.owners = [...new Set(classify(map).filter(Boolean))].sort().join(' ');
}

runStageStudy({
  hook: 'plumFitStudy', saveKey: SAVE_KEY, photoName: 'plum-fit',
  readArrangement: raw => readStored(raw, { legacy: false, loose: LOOSE_AREA, doll: d => boundedDoll(d.x, d.depth) }), opening,
  projection: a => projection(a), depthTravel,
  walk: (_, to) => boundedDoll(to.x, to.depth),
  primaryAction: {
    id: 'fit',
    label: a => `Next fit: ${FITS[(fit(a) + 1) % FITS.length].name.toLowerCase()}`,
    apply(a) {
      // Each fit starts from the original skirt; the top, capelet and her place are kept.
      const next = (fit(a) + 1) % FITS.length, skirt = skirts()[next];
      a.items = a.items.map((item, i) => i === 1 ? skirt : item); // a new list, so the doll rebuilds
      return `${FITS[next].name}. ${FITS[next].summary}`;
    },
  },
  draw(ctx, a, drawDoll, paper) {
    doll = paper;
    backdrop(ctx, a.mode); pavilionBack(ctx, a.mode);
    const behind = a.mode === 'stage' && inside(a.doll.depth);
    if (behind) drawDoll();
    pavilionFront(ctx, a.mode);
    if (!behind) drawDoll();
    scheduleMap();
  },
  occludes: (p, a) => a.mode === 'stage' && inside(a.doll.depth) && frontAt(p.x, p.y),
  looseArea: LOOSE_AREA,
  laySpots: { top: { x: 1030, y: 300 }, skirt: { x: 1030, y: 660 }, capelet: { x: 1010, y: 460 } },
  walks: [
    { id: 'shelter', to: { x: 520, depth: .9 }, message: 'Beneath the roof. Her whole outfit stays together.' },
    { id: 'path', to: { x: 610, depth: 0 }, message: 'Back on the stone path.' },
  ],
  dollHint: a => a.mode === 'stage' ? 'Up / down moves her farther back / nearer. Her whole outfit travels together.' : 'Up / down moves her on the flat arrangement. Her size stays the same.',
  canvasLabel: (a, wearing) => `${a.mode === 'stage' ? 'Shallow stage' : 'Flat arrangement'}: Plum Blossom at a garden pavilion, ${fit(a) >= 0 ? FITS[fit(a)].name.toLowerCase() : 'her own fit'}. She wears ${wearing.toLowerCase()}. Drag her head to walk. Arrow keys move the selected piece.`,
  inspect: a => ({ fit: fit(a), fits: FITS.map(f => f.id) }),
});

panel.addEventListener('toggle', () => { if (panel.open) drawMap(); });
Object.assign(window, { plumFitWhich: {
  draw: () => { drawMap(); return view.toDataURL(); },
  // The waist as the ownership map reads it from the doll's current render.
  measure: () => { if (!doll) return null; const map = identify(doll, ids); return waist(classify(map), map.width); },
} });
