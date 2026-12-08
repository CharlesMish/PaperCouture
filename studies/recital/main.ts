import source from '../../src/scenes/before-the-recital.board.json?raw';
import { parseBoard, type BoardState } from '../../src/board/model';
import { PAPERS } from '../../src/papers';
import { SCENERY_WORDS } from '../../src/board/scenery';
import { runStageStudy } from '../plum-stage/study';
import type { PaperDoll } from '../plum-stage/paperDoll';
import { clampLoose, UNIT, type Arrangement } from '../plum-stage/units';
import { nook, prepareRoom, room, front, frontAt, ticketPlace } from './scenery';
import {
  PARTS, LABELS, SAVE_KEY, GROUND_Y, PX_PER_M, MODULE_M, FIGURE_UNITS, depthTravel, metres, placement, screen,
  captureBounds, rest, restSpot, walkLimits, walkTo,
} from './model';

/** The Before the Recital board, translated so the doll stands at the origin.
 * Folds, prints, paper sizes and recipes are the scene's own. */
function board(): BoardState {
  const b: BoardState = JSON.parse(source), pose = b.appearance!.guideTransforms!.one!;
  for (const item of b.items) { item.x -= pose.x; item.y -= pose.y; }
  pose.x = pose.y = 0;
  // The coat's dressing target is where the workshop's worn panels fit it at
  // her neck, so a drag toward her shoulders puts it on (measured, see README).
  const coat = b.items[1]; coat.x = COAT_FIT.x; coat.y = COAT_FIT.y;
  return b;
}
const COAT_FIT = { x: 0, y: .0738 };
const loose = { minX: 60, maxX: 1140, minY: 120, maxY: 860 };
/** Default resting places: each garment alone, or both together. */
const spots = (together: boolean, items = board().items) => Object.fromEntries(PARTS.map((p, i) => [p, restSpot(nook, p, items[i], together)]));
const DECISIONS = [
  { name: 'Gown, coat beside her', worn: { gown: true, coat: false } },
  { name: 'Coat over the gown', worn: { gown: true, coat: true } },
  { name: 'Coat alone', worn: { gown: false, coat: true } },
  { name: 'Both on the bench', worn: { gown: false, coat: false } },
] as const;
const decision = (a: Arrangement) => DECISIONS.findIndex(d => PARTS.every(p => a.worn[p] === d.worn[p]));
const START_X = 840;
const opening = (): Arrangement => ({ version: 2, items: board().items, mode: 'stage', doll: { x: START_X, depth: 0 },
  worn: { gown: true, coat: false }, loose: spots(false) });

function readArrangement(raw: string | null): Arrangement | undefined {
  try {
    const a = JSON.parse(raw ?? 'null');
    if (a?.version !== 2 || !['flat', 'stage'].includes(a.mode) || !Number.isFinite(a.doll?.x) || !Number.isFinite(a.doll?.depth)) return;
    for (const p of PARTS) if (typeof a.worn?.[p] !== 'boolean' || !Number.isFinite(a.loose?.[p]?.x) || !Number.isFinite(a.loose?.[p]?.y)) return;
    const original = board(), items = parseBoard(JSON.stringify({ ...original, items: a.items }), PAPERS.map(p => p.id)).items;
    if (items.length !== PARTS.length || items.some((i, n) => i.id !== original.items[n].id || i.foldRecipe?.design !== original.items[n].foldRecipe?.design || !i.paperSize)) return;
    return { version: 2, items, mode: a.mode, doll: { x: a.doll.x, depth: 0 },
      worn: Object.fromEntries(PARTS.map(p => [p, a.worn[p]])), loose: Object.fromEntries(PARTS.map(p => [p, clampLoose(a.loose[p], loose)])) };
  } catch { return; }
}
/** Her measured sole stands on the room's ground line, at the room's scale. */
function project(a: Arrangement, paper: PaperDoll) {
  return { x: a.doll.x, y: GROUND_Y + (paper.figure().sole - paper.feet) * UNIT, scale: 1 };
}
const stage = (a: Arrangement) => a.mode === 'stage';
const ticketWords = SCENERY_WORDS.ticket!;

prepareRoom().then(() => {
  document.getElementById('ticket-words')!.textContent = `Pinned on the wall beside the window: her recital ticket. It reads “${ticketWords.replace('. ', '.” “').replace(/\.$/, '.')}”`;
  runStageStudy({
    hook: 'recitalStudy', saveKey: SAVE_KEY, photoName: 'recital-waiting-room',
    wardrobe: { board: board(), parts: PARTS, outerLayer: 'coat' }, labels: LABELS,
    workshopPath: 'index.html?scene=before-the-recital',
    readArrangement, opening, projection: project, depthTravel,
    walk: (_, to, paper) => walkTo(nook, paper.silhouette(), to),
    settle(a, paper) {
      const notes: string[] = [];
      // A garment released over the bench rests on its seat against the backrest.
      for (const [i, p] of PARTS.entries()) if (!a.worn[p]) {
        const before = a.loose[p], after = rest(nook, before, a.items[i]);
        if (after !== before) { a.loose[p] = after; if (Math.hypot(after.x - before.x, after.y - before.y) > 1) notes.push(`The ${LABELS[p].toLowerCase()} rests on the bench.`); }
      }
      const [lo, hi] = walkLimits(nook, paper.silhouette());
      if (a.doll.x < lo) { a.doll.x = Math.min(lo, hi); notes.push('She steps clear of the bench.'); }
      return notes.join(' ') || undefined;
    },
    primaryAction: {
      id: 'decision',
      label: a => `Next: ${DECISIONS[(decision(a) + 1) % DECISIONS.length].name.toLowerCase()}`,
      apply(a) {
        const next = DECISIONS[(decision(a) + 1) % DECISIONS.length];
        const together = PARTS.every(p => !next.worn[p]), laid = spots(together, a.items), alone = spots(false, a.items);
        for (const p of PARTS) {
          // Whatever she takes off, and anything already resting, takes its bench
          // place; what she wears keeps its lone place for when it next comes off.
          a.loose[p] = next.worn[p] ? alone[p] : laid[p];
          a.worn[p] = next.worn[p];
        }
        return `${next.name}.`;
      },
    },
    draw(ctx, a, drawDoll) {
      room(ctx, a.mode);
      // The flat arrangement keeps every piece above the room, like the pinboard.
      if (!stage(a)) front(ctx, a.mode);
      drawDoll();
    },
    foreground: (ctx, a) => { if (stage(a)) front(ctx, a.mode); },
    occludes: (p, a) => stage(a) && frontAt(p.x, p.y, a.mode),
    looseArea: loose, laySpots: spots(true),
    walks: [
      { id: 'near', to: { x: 0, depth: 0 }, message: 'Beside the bench, near her spare clothes.' },
      { id: 'wall', to: { x: START_X, depth: 0 }, message: 'Back by the quiet wall, under her ticket.' },
    ],
    dollHint: () => 'Drag her head or use ← → to walk along the floor. Everything she wears goes with her; garments laid aside rest on the bench.',
    canvasLabel: (a, wearing) => {
      const resting = PARTS.filter(p => !a.worn[p]).map(p => LABELS[p].toLowerCase());
      return `${stage(a) ? 'Shallow stage' : 'Flat arrangement'}: Before the Recital, a waiting room with a bench and a tall window. She wears ${wearing.toLowerCase()}.`
        + `${resting.length ? ` Her ${resting.join(' and ')} ${resting.length > 1 ? 'rest' : 'rests'} on the bench.` : ''} Her ticket is pinned beside the window: ${ticketWords} Choose a piece also reaches garments behind the bench seat or the wall return.`;
    },
    inspect(a, paper) {
      const fig = paper.figure(), sil = paper.silhouette(), t = project(a, paper), s = screen(nook);
      const screenY = (y: number) => t.y - (y - paper.feet) * UNIT;
      return {
        figure: fig, silhouette: sil, pxPerMetre: PX_PER_M, groundY: GROUND_Y, soleY: screenY(fig.sole), moduleM: MODULE_M, figureUnits: FIGURE_UNITS,
        crownM: (fig.crown - fig.sole) / FIGURE_UNITS * MODULE_M, placement: placement(nook), nook, room: s, ticket: ticketPlace(), ticketWords,
        decision: decision(a), walk: walkLimits(nook, sil), coatFit: paper.centre('coat'),
        dollBox: { minX: t.x + sil.minX * UNIT, maxX: t.x + sil.maxX * UNIT, minY: screenY(sil.maxY), maxY: screenY(sil.minY) },
        resting: Object.fromEntries(PARTS.map((p, i) => { const b = captureBounds(a.items[i]), at = a.loose[p];
          return [p, { worn: a.worn[p], left: at.x + b.minX * UNIT, right: at.x + b.maxX * UNIT, top: at.y - b.maxY * UNIT, bottom: at.y - b.minY * UNIT,
            widthM: (b.maxX - b.minX) * UNIT / PX_PER_M, heightM: (b.maxY - b.minY) * UNIT / PX_PER_M }]; })),
        benchM: { length: metres(nook, nook.benchR - nook.benchL), seat: metres(nook, nook.groundY - nook.seatTop), back: metres(nook, nook.groundY - nook.backTop) },
      };
    },
  });
});
