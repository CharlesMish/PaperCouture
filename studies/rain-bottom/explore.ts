import { PaperDoll } from '../plum-stage/paperDoll';
import type { BoardItem } from '../../src/board/model';
import { buildGarment, type GarmentId } from '../../src/fold/garments';
import { DEFAULT_OPTIONS, refoldPattern, type GarmentOptions } from '../../src/fold/garmentOptions';
import { buildTimeline } from '../../src/fold/timeline';
import { modelPoly } from '../../src/fold/engine';
import { toggleUmbrella } from '../rain/model';
import { captureFolded } from '../rain-sleeve/construction';
import { identify } from '../rain-sleeve/identify';
import { board, PARTS } from '../rain-blouse/model';

/** Development aid, not built or linked: renders the rain doll in the blouse
 * over or under any one bottom, on the stage's own paper renderer (200 px per
 * board unit), and measures the junction from the same render. The study's
 * three arrangements were chosen with it from the wrap skirt's fold options
 * and the Pleated skirt's depths and sizes; `index.html` plays the chosen
 * three. Bottoms here are captured from the fold engine at run time, not saved. */
export interface BottomSpec {
  design: 'skirt' | 'pleats'; options?: Partial<GarmentOptions>; sideCm: number;
  /** Height of the bottom's upper edge on her, board units. */
  top: number;
  /** Sideways offset of the waistband's middle from her centre line; 0 is centred. 'paper' centres the folded sheet instead. */
  band?: number | 'paper';
  /** Stack the bottom over the blouse's hem (tucked) rather than under it. */
  over?: boolean;
}
export interface Spec { bottom: BottomSpec; blouse?: boolean; umbrella?: 'open' | 'closed' }

/** The waistband: the folded sheet's upper edge, in model units about the sheet's own bounding-box centre. */
export function waistband(design: GarmentId, options: GarmentOptions) {
  const pts = buildTimeline(buildGarment(design, options).ops).states.at(-1)!.facets.flatMap(f => modelPoly(f));
  const xs = pts.map(p => p.x), ys = pts.map(p => p.y), maxY = Math.max(...ys), edge = pts.filter(p => p.y > maxY - 1e-6).map(p => p.x);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  return { left: Math.min(...edge) - cx, right: Math.max(...edge) - cx, middle: (Math.min(...edge) + Math.max(...edge)) / 2 - cx, height: maxY - Math.min(...ys) };
}
export function bottomItem(source: BoardItem, spec: BottomSpec, id: string): BoardItem {
  const options = { ...DEFAULT_OPTIONS, ...(source.foldRecipe?.design === 'skirt' && spec.design === 'skirt' ? { skirtLength: 'classic', wrap: 'original', band: 'double' } as Partial<GarmentOptions> : {}), ...spec.options };
  const k = spec.sideCm / 20, band = waistband(spec.design, options);
  const paper = source.snapshot.materials.find(m => m.paper?.side === 'front')!.paper!;
  const snapshot = captureFolded(buildGarment(spec.design, options), paper, spec.sideCm);
  const x = spec.band === 'paper' ? 0 : (spec.band ?? 0) - k * band.middle;
  return { ...source, id, title: spec.design, snapshot, paperSize: { sideCm: spec.sideCm }, foldRecipe: refoldPattern(spec.design, options), x, y: spec.top - k * band.height / 2 };
}

const colours: Record<string, [number, number, number]> = { body: [0x8a, 0x8a, 0x8a], top: [0x00, 0x72, 0xb2], topBack: [0x56, 0xb4, 0xe9], skirt: [0x00, 0x9e, 0x73], skirtBack: [0x93, 0xdd, 0xc4] };
export function render(spec: Spec) {
  const b = board(), items = b.items, SKIRT = 0, BLOUSE = PARTS.indexOf('blouse'), VEST = PARTS.indexOf('vest');
  const bottom = bottomItem(items[SKIRT], spec.bottom, spec.bottom.over ? items[VEST].id : items[SKIRT].id);
  // Stacking follows the list: a bottom in the skirt's own slot lies under the blouse, one after it lies over its hem.
  if (spec.bottom.over) items[VEST] = bottom; else items[SKIRT] = bottom;
  const a = { items, worn: {} } as never as Parameters<typeof toggleUmbrella>[0];
  if (spec.umbrella === 'open') toggleUmbrella(a);
  const paper = new PaperDoll({ board: { ...b, items: a.items }, parts: PARTS, halfWidth: 4, halfHeight: 5.5 });
  const worn = { skirt: !spec.bottom.over, shirt: false, leftBoot: true, rightBoot: true, umbrella: true, blouse: spec.blouse !== false, vest: !!spec.bottom.over };
  paper.setItems(a.items); paper.update(worn, false);
  const picture = paper.canvas.toDataURL();
  // Ownership map: the bottom as 'skirt', the blouse as 'shirt'.
  const ids = Object.fromEntries(a.items.map((item, i) => [item.id, i === BLOUSE ? 'shirt' : (spec.bottom.over ? i === VEST : i === SKIRT) ? 'skirt' : PARTS[i] === 'vest' || PARTS[i] === 'skirt' ? 'none' : PARTS[i]]));
  const map = identify(paper, ids), { width, height } = map, data = map.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, width, height).data;
  const is = (x: number, y: number, k: keyof typeof colours) => { const i = (y * width + x) * 4, [r, g, bl] = colours[k]; return data[i + 3] > 200 && Math.abs(data[i] - r) < 14 && Math.abs(data[i + 1] - g) < 14 && Math.abs(data[i + 2] - bl) < 14; };
  const cx = width / 2, cy = height / 2, unit = 200;
  const span = (y: number, keys: (keyof typeof colours)[]) => { let min = -1, max = -1; for (let x = 0; x < width; x++) if (keys.some(k => is(x, y, k))) { if (min < 0) min = x; max = x; } return min < 0 ? null : [+((min - cx) / unit).toFixed(3), +((max + 1 - cx) / unit).toFixed(3)]; };
  const rowOf = (y: number) => Math.round(cy - y * unit);
  // Where the blouse's visible paper ends and the bottom's begins, down her centre line and at each side.
  const column = (x: number) => { const px = Math.round(cx + x * unit); let lastTop = -1, firstSkirt = -1, bare = 0; for (let y = rowOf(1.1); y < rowOf(-1.4); y++) { if (is(px, y, 'top') || is(px, y, 'topBack')) lastTop = y; if (firstSkirt < 0 && (is(px, y, 'skirt') || is(px, y, 'skirtBack'))) firstSkirt = y; if (lastTop >= 0 && firstSkirt < 0 && is(px, y, 'body') && y > lastTop) bare++; }
    return { blouseEnds: lastTop < 0 ? null : +((cy - (lastTop + 1)) / unit).toFixed(3), bottomBegins: firstSkirt < 0 ? null : +((cy - firstSkirt) / unit).toFixed(3), cardBetween: +(bare / unit).toFixed(3) }; };
  const edge = bottom.y + paper.bounds.get(spec.bottom.over ? 'vest' : 'skirt')!.max.y;
  return { picture, map: map.toDataURL(), measure: { bottomUpperEdge: +edge.toFixed(3), bottomX: +bottom.x.toFixed(4), centre: column(0), left: column(-.25), right: column(.25),
    waistbandRow: span(rowOf(edge - .02), ['skirt', 'skirtBack']), blouseRowAboveJunction: span(rowOf(edge + .06), ['top', 'topBack']), bodyAtWaistband: span(rowOf(edge - .02), ['body']) ,
    bottomHemRow: span(rowOf(bottom.y + paper.bounds.get(spec.bottom.over ? 'vest' : 'skirt')!.min.y + .02), ['skirt', 'skirtBack']), recipe: bottom.foldRecipe } };
}
Object.assign(window, { rainBottomExplore: { render } });
