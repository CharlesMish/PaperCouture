import source from '../../src/scenes/before-the-recital.board.json?raw';
import { parseBoard, type BoardState } from '../../src/board/model';
import { PAPERS } from '../../src/papers';
import { SCENERY_WORDS } from '../../src/board/scenery';
import { runStageStudy } from '../plum-stage/study';
import type { PaperDoll } from '../plum-stage/paperDoll';
import { clampLoose, UNIT, type Arrangement } from '../plum-stage/units';
import { nook, prepareRoom, room, benchBack, benchBackAt, drawClip, clipAt, front, frontAt, ticketPlace } from './scenery';
import {
  PARTS, LABELS, SAVE_KEY, GROUND_Y, PX_PER_M, MODULE_M, FIGURE_UNITS, depthTravel, metres, placement, screen,
  captureBounds, rest, restSpot, walkLimits, walkTo, clipGrip, upperEdge, hangSpot, hanging, hangIfNear, reseat, support,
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
/** Where each garment goes when she takes it off: the gown hangs from the
 * wall clip, the coat rests on the bench. */
const spots = (items = board().items) => ({ gown: hangSpot(items[0]), coat: restSpot(nook, items[1]) });
const DECISIONS = [
  { name: 'Gown, coat beside her', worn: { gown: true, coat: false } },
  { name: 'Coat over the gown', worn: { gown: true, coat: true } },
  { name: 'Coat alone', worn: { gown: false, coat: true } },
  { name: 'Both set aside', worn: { gown: false, coat: false } },
] as const;
const decision = (a: Arrangement) => DECISIONS.findIndex(d => PARTS.every(p => a.worn[p] === d.worn[p]));
const START_X = 840;
/** A garment whose capture a resize or Refold has just replaced, with its old
 * capture. `settle` runs straight after, in the same step, and uses it to keep
 * the support the garment had before: hung stays hung, resting stays resting,
 * free stays free. It applies only if that new capture is the one in place, so
 * a rejected or cancelled edit never acts on it later. */
let replaced: { index: number; old: Arrangement['items'][number]; snapshot: unknown } | undefined;
const LAY = spots();
const opening = (): Arrangement => ({ version: 2, items: board().items, mode: 'stage', doll: { x: START_X, depth: 0 },
  worn: { gown: true, coat: false }, loose: spots() });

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
    hook: 'recitalStudy', windowLight: true, saveKey: SAVE_KEY, photoName: 'recital-waiting-room',
    wardrobe: { board: board(), parts: PARTS, outerLayer: 'coat' }, labels: LABELS,
    workshopPath: 'index.html?scene=before-the-recital',
    readArrangement, opening, projection: project, depthTravel,
    walk: (_, to, paper) => walkTo(nook, paper.silhouette(), to),
    replacement(old, next) {
      replaced = { index: PARTS.findIndex((_, i) => board().items[i].id === old.id), old, snapshot: next.snapshot };
      return next;
    },
    settle(a, paper) {
      const notes: string[] = [], change = replaced; replaced = undefined;
      for (const [i, p] of PARTS.entries()) if (!a.worn[p]) {
        const before = a.loose[p], item = a.items[i];
        let after = before;
        if (change?.index === i && change.snapshot === item.snapshot) {
          // A resize or Refold: keep exactly the support it had with its old capture.
          const was = support(nook, p, before, change.old);
          after = was === 'clip' ? hangSpot(item) : was === 'bench' ? reseat(nook, before, change.old, item) : before;
        } else if (before.x === LAY[p].x && before.y === LAY[p].y) {
          // Just laid aside by the selector: its own place, for its current size.
          after = spots(a.items)[p];
        } else {
          // An ordinary move: a gown released near the clip hangs from it;
          // anything released over the bench rests on its seat.
          const hung = p === 'gown' ? hangIfNear(before, item) : undefined;
          after = hung ?? rest(nook, before, item);
          if (Math.hypot(after.x - before.x, after.y - before.y) > 1) notes.push(hung ? 'The gown hangs from the wall clip.' : `The ${LABELS[p].toLowerCase()} rests on the bench.`);
        }
        a.loose[p] = after;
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
        const laid = spots(a.items);
        // Each garment takes its own place: the gown on the clip, the coat on the bench.
        for (const p of PARTS) { a.loose[p] = laid[p]; a.worn[p] = next.worn[p]; }
        return `${next.name}.`;
      },
    },
    draw(ctx, a, drawDoll, _, drawLoose) {
      room(ctx, a.mode);
      if (stage(a)) {
        // Wall, then the hung gown and its clip, then the bench back in front of them.
        if (!a.worn.gown && hanging(a.loose.gown, a.items[0])) drawLoose('gown');
        drawClip(ctx, a.mode); benchBack(ctx, a.mode);
      } else {
        // The flat arrangement keeps every piece above the room, like the pinboard.
        benchBack(ctx, a.mode); front(ctx, a.mode);
      }
      drawDoll();
    },
    foreground: (ctx, a) => { if (stage(a)) front(ctx, a.mode); else drawClip(ctx, a.mode); },
    occludes: (p, a) => stage(a) && frontAt(p.x, p.y, a.mode),
    coversLoose: (p, a, part) => stage(a) && part === 'gown' && hanging(a.loose.gown, a.items[0]) && (benchBackAt(p.x, p.y, a.mode) || clipAt(p.x, p.y)),
    looseArea: loose, laySpots: LAY,
    walks: [
      { id: 'near', to: { x: 0, depth: 0 }, message: 'Beside the bench, near her spare clothes.' },
      { id: 'wall', to: { x: START_X, depth: 0 }, message: 'Back by the quiet wall, under her ticket.' },
    ],
    dollHint: () => 'Drag her head or use ← → to walk along the floor. Everything she wears goes with her. A gown laid aside hangs from the wall clip; the coat rests on the bench.',
    canvasLabel: (a, wearing) => {
      const hung = !a.worn.gown && hanging(a.loose.gown, a.items[0]) ? ' Her gown hangs from a clip on the wall above the bench.' : '';
      const resting = !a.worn.coat && Math.abs(a.loose.coat.y - restSpot(nook, a.items[1]).y) < .5 ? ' Her coat rests on the bench.' : '';
      return `${stage(a) ? 'Shallow stage' : 'Flat arrangement'}: Before the Recital, a waiting room with a bench and a tall window. She wears ${wearing.toLowerCase()}.`
        + `${hung}${resting} Her ticket is pinned beside the window: ${ticketWords} Choose a piece also reaches garments behind the bench, its clip or the wall return.`;
    },
    inspect(a, paper) {
      const fig = paper.figure(), sil = paper.silhouette(), t = project(a, paper), s = screen(nook);
      const screenY = (y: number) => t.y - (y - paper.feet) * UNIT;
      return {
        figure: fig, silhouette: sil, pxPerMetre: PX_PER_M, groundY: GROUND_Y, soleY: screenY(fig.sole), moduleM: MODULE_M, figureUnits: FIGURE_UNITS,
        crownM: (fig.crown - fig.sole) / FIGURE_UNITS * MODULE_M, placement: placement(nook), nook, room: s, ticket: ticketPlace(), ticketWords,
        decision: decision(a), walk: walkLimits(nook, sil), coatFit: paper.centre('coat'),
        clip: clipGrip(), gownHung: !a.worn.gown && hanging(a.loose.gown, a.items[0]),
        gownEdge: (() => { const e = upperEdge(a.items[0]), at = a.loose.gown; return { x: at.x + e.x * UNIT, y: at.y - e.y * UNIT }; })(),
        // Points well inside the bench back where it is drawn over the hung gown, clear of the coat in front.
        benchOverGown: (() => {
          if (!stage(a) || a.worn.gown || !hanging(a.loose.gown, a.items[0])) return [];
          const g = captureBounds(a.items[0]), c = captureBounds(a.items[1]), at = a.loose.gown, ct = a.loose.coat, pts: [number, number][] = [];
          for (let y = Math.ceil(at.y - g.maxY * UNIT); y < at.y - g.minY * UNIT; y += 3) for (let x = Math.ceil(at.x + g.minX * UNIT); x < at.x + g.maxX * UNIT; x += 3) {
            const inCoat = !a.worn.coat && x >= ct.x + c.minX * UNIT && x <= ct.x + c.maxX * UNIT && y >= ct.y - c.maxY * UNIT && y <= ct.y - c.minY * UNIT;
            const solid = [-2, 0, 2].every(dx => [-2, 0, 2].every(dy => benchBackAt(x + dx, y + dy, a.mode)));
            if (!inCoat && solid && paper.pickLoose('gown', (x - at.x) / UNIT, (at.y - y) / UNIT)) pts.push([x, y]);
          }
          return pts;
        })(),
        dollBox: { minX: t.x + sil.minX * UNIT, maxX: t.x + sil.maxX * UNIT, minY: screenY(sil.maxY), maxY: screenY(sil.minY) },
        resting: Object.fromEntries(PARTS.map((p, i) => { const b = captureBounds(a.items[i]), at = a.loose[p];
          return [p, { worn: a.worn[p], left: at.x + b.minX * UNIT, right: at.x + b.maxX * UNIT, top: at.y - b.maxY * UNIT, bottom: at.y - b.minY * UNIT,
            widthM: (b.maxX - b.minX) * UNIT / PX_PER_M, heightM: (b.maxY - b.minY) * UNIT / PX_PER_M }]; })),
        benchM: { length: metres(nook, nook.benchR - nook.benchL), seat: metres(nook, nook.groundY - nook.seatTop), back: metres(nook, nook.groundY - nook.backTop) },
      };
    },
  });
});
