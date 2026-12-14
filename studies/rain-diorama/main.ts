import { runStageStudy } from '../plum-stage/study';
import { rainBottomScene } from '../rain-bottom/scene';
import { opening, arrange, PARTS } from '../rain-bottom/model';
import { umbrellaGrip } from '../../src/board/umbrella';
import { shopRail } from '../atelier/rail';

const lane = new URLSearchParams(location.search).get('moment') === '4';
const scene = rainBottomScene(lane ? 'left' : 'right');
if (lane) {
  const figure = scene.wardrobe!.board.appearance!.figures!.one!;
  Object.assign(figure, { hair: 'bun', head: 9, left: 140, right: 12 });
  document.querySelector('.invitation')!.textContent =
    'Swap the skirt on the rail with the one she wears, then open her umbrella.';
}

function start() {
  const a = opening();
  arrange(a, lane ? 'pleated' : 'tucked');
  if (lane) {
    a.doll = { x: 598, depth: 0.14 };
    // Reflect only the target hand. Keep the handle, print and paper
    // coordinates intact as we rotate the umbrella about its grip.
    const u = a.items[PARTS.indexOf('umbrella')],
      g = umbrellaGrip(u)!;
    const angle = (-u.tilt * Math.PI) / 180;
    u.tilt = -u.tilt;
    u.x = -u.x - 2 * Math.cos(angle) * g.x;
    u.y += 2 * Math.sin(angle) * g.x;
  }
  return a;
}
runStageStudy({
  ...scene,
  hook: 'rainDiorama',
  saveKey: lane ? 'paper-couture:lantern:1' : 'paper-couture:rain-diorama:1',
  photoName: 'a-little-rain',
  opening: start,
  exchange: lane
    ? (a) => {
        arrange(a, a.items[PARTS.indexOf('under')].foldRecipe?.design === 'pleats' ? 'pleated' : 'tucked');
        return 'over';
      }
    : undefined,
  laySpots: lane ? { ...scene.laySpots, over: { x: 190, y: 560 } } : scene.laySpots,
  rail: lane ? shopRail : undefined,
  actions: [
    {
      id: 'outfit',
      label: (a) =>
        a.items[PARTS.indexOf('over')].foldRecipe?.design === 'pleats'
          ? 'Try the wrap skirt'
          : 'Try the pleated skirt',
      apply: (a) =>
        arrange(a, a.items[PARTS.indexOf('over')].foldRecipe?.design === 'pleats' ? 'tucked' : 'pleated'),
    },
  ],
});
