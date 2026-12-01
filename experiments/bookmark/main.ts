import { PAPERS, findPaper } from '../../src/papers';
import { appLink } from '../../src/app/links';
import { fanAt, wornArmPlacement, wornFigure } from '../figure/scene';
import type { Pose } from '../figure/scene';

type Side = 'left' | 'right';
type Position = Side | 'loose';
interface Point { x: number; y: number }
interface Fan extends Point { position: Position; angle: number }
interface Choices { body: string; sleeves: string; trim: string; fan: Fan }

const table = document.querySelector<HTMLCanvasElement>('#table')!;
const back = document.querySelector<HTMLAnchorElement>('a.back')!;
back.href = appLink('studies/index.html', '../../');
back.textContent = '← Paper studies';
const ctx = table.getContext('2d')!;
const mask = document.createElement('canvas');
mask.width = table.width; mask.height = table.height;
const hit = mask.getContext('2d', { willReadFrequently: true })!;
const px = 42, neck = { x: 10, y: 6.25 };
const pose: Pose = { name: 'Bookmark', lean: 0, head: -5, left: { raise: -20 }, right: { raise: -10 } };
const hands = {
  left: wornArmPlacement(neck.x, neck.y, 'left', pose.left),
  right: wornArmPlacement(neck.x, neck.y, 'right', pose.right),
};
const storageKey = 'paper-couture:bookmark-study:1';
const defaultFan: Fan = { position: 'right', x: 16, y: 16.5, angle: -9 };
const defaults: Choices = { body: 'seigaiha', sleeves: 'seigaiha', trim: 'asanoha', fan: defaultFan };
const papers = PAPERS.filter(paper => !paper.hidden);
const isPaper = (s: unknown) => papers.some(paper => paper.id === s);
const clamp = (n: number, low: number, high: number) => Math.max(low, Math.min(high, n));

function load(): Choices {
  try {
    const s = JSON.parse(localStorage.getItem(storageKey) ?? 'null');
    if (s && isPaper(s.body) && isPaper(s.sleeves) && isPaper(s.trim)
      && ['left','right','loose'].includes(s.fan?.position) && Number.isFinite(s.fan.x) && Number.isFinite(s.fan.y) && Number.isFinite(s.fan.angle)) {
      return { body: s.body, sleeves: s.sleeves, trim: s.trim, fan: bounded(s.fan) };
    }
  } catch { /* Private browsing and stale data still get a working study. */ }
  return { ...defaults, fan: { ...defaultFan } };
}
const choices = load();
function save() {
  try { localStorage.setItem(storageKey, JSON.stringify(choices)); } catch { /* the page remains usable */ }
}

function bounded(fan: Fan): Fan {
  return { ...fan, angle: clamp(fan.angle, -70, 70), x: clamp(fan.x, 3.8, table.width / px - 3.8), y: clamp(fan.y, 3.8, table.height / px - 2) };
}
function fanLocation(fan: Fan) {
  if (fan.position === 'loose') return { ...fan, rot: fan.angle };
  const wrist = hands[fan.position];
  return { x: wrist.wx, y: wrist.wy, rot: wrist.rot + (wrist.out > 0 ? 30 : -30) };
}
function mountNear(p: Point): Side | undefined {
  return (['left', 'right'] as const).find(side => Math.hypot(p.x - hands[side].wx, p.y - hands[side].wy) < 1.3);
}
let drag: { id: number; offset: Point; angle: number; preview: Fan } | undefined;
const status = document.querySelector<HTMLElement>('#status')!;
const spotNames = { left: 'Hand on left', right: 'Hand on right', loose: 'Set beside her' };
const fanLabel = (position: Position) => position === 'loose' ? 'Fan on the page.' : 'Fan in the hand on your ' + position + '.';

function draw() {
  const fan = drag?.preview ?? choices.fan;
  ctx.clearRect(0, 0, table.width, table.height);
  wornFigure({ ctx, px }, neck.x, neck.y, {
    paper: choices.body, sleevePaper: choices.sleeves, obiPaper: choices.trim, turns: 0,
    hair: 'bun', hands: true, pose: { ...pose, fan: fan.position === 'loose' ? undefined : fan.position },
  });
  const grip = fanLocation(fan);
  if (fan.position === 'loose') fanAt({ ctx, px }, grip.x, grip.y, grip.rot, choices.trim);

  // Pick only the drawn fan. The target mask also works when it overlaps a sleeve.
  hit.clearRect(0, 0, mask.width, mask.height);
  fanAt({ ctx: hit, px }, grip.x, grip.y, grip.rot, choices.trim);
  if (drag) {
    const near = mountNear(grip);
    ctx.save();
    for (const side of ['left','right'] as const) {
      const { wx, wy } = hands[side];
      ctx.beginPath(); ctx.arc(wx * px, wy * px, .62 * px, 0, Math.PI * 2);
      ctx.setLineDash(near === side ? [] : [5,5]); ctx.lineWidth = 3;
      ctx.strokeStyle = near === side ? '#93412c' : '#fff9e8'; ctx.stroke();
    }
    ctx.restore();
  }
}
function describe() {
  status.textContent = fanLabel(choices.fan.position);
  table.setAttribute('aria-label', 'Bookmark doll in ' + findPaper(choices.body).name + ', with '
    + findPaper(choices.sleeves).name + ' sleeves and ' + findPaper(choices.trim).name + ' obi. ' + status.textContent);
  document.querySelectorAll<HTMLButtonElement>('#spots button').forEach(button =>
    button.setAttribute('aria-pressed', String(button.dataset.spot === choices.fan.position)));
}
function finish() { draw(); describe(); save(); }

const paperFields = document.querySelector('#papers')!;
for (const [part, title] of [['body','Kimono body'], ['sleeves','Pair of sleeves'], ['trim','Obi and fan']] as const) {
  const field = document.createElement('label'); field.className = 'paper';
  const swatch = document.createElement('canvas'); swatch.width = swatch.height = 112; swatch.setAttribute('aria-hidden', 'true');
  const label = document.createElement('span'); label.id = 'label-' + part; label.textContent = title;
  const select = document.createElement('select'); select.setAttribute('aria-labelledby', label.id);
  for (const paper of papers) select.add(new Option(paper.name, paper.id));
  select.value = choices[part];
  function paint() { findPaper(choices[part]).drawFront(swatch.getContext('2d')!, swatch.width); }
  select.addEventListener('change', () => { choices[part] = select.value; paint(); finish(); });
  paint(); field.append(swatch, label, select); paperFields.append(field);
}
const spots = document.querySelector('#spots')!;
for (const position of ['left','right','loose'] as const) {
  const button = document.createElement('button');
  button.type = 'button'; button.textContent = spotNames[position]; button.dataset.spot = position;
  button.addEventListener('click', () => { choices.fan = { ...defaultFan, position }; finish(); });
  spots.append(button);
}

function pointer(event: PointerEvent): Point {
  const r = table.getBoundingClientRect();
  return { x: (event.clientX - r.left) * table.width / r.width / px,
    y: (event.clientY - r.top) * table.height / r.height / px };
}
function overFan(p: Point): boolean {
  const { data } = hit.getImageData(Math.floor(p.x * px) - 4, Math.floor(p.y * px) - 4, 9, 9);
  for (let a = 3; a < data.length; a += 4) if (data[a] > 100) return true;
  return false;
}
table.addEventListener('pointerdown', event => {
  if (drag || event.button !== 0) return;
  const p = pointer(event);
  if (!overFan(p)) return;
  const grip = fanLocation(choices.fan);
  drag = { id: event.pointerId, offset: { x: p.x - grip.x, y: p.y - grip.y }, angle: grip.rot, preview: { ...choices.fan } };
  table.setPointerCapture(event.pointerId); table.style.cursor = 'grabbing'; draw();
});
function moved(p: Point, offset: Point, angle: number): Fan {
  return bounded({ position: 'loose', angle, x: p.x - offset.x, y: p.y - offset.y });
}
table.addEventListener('pointermove', event => {
  const p = pointer(event);
  if (!drag) { table.style.cursor = overFan(p) ? 'grab' : ''; return; }
  if (drag.id !== event.pointerId) return;
  drag.preview = moved(p, drag.offset, drag.angle); draw();
});
table.addEventListener('pointerup', event => {
  if (drag?.id !== event.pointerId) return;
  const loose = moved(pointer(event), drag.offset, drag.angle);
  choices.fan = { ...loose, position: mountNear(loose) ?? 'loose' };
  drag = undefined; table.style.cursor = ''; finish();
});
function cancel(event: PointerEvent) {
  if (drag?.id !== event.pointerId) return;
  drag = undefined; table.style.cursor = ''; draw();
}
table.addEventListener('lostpointercapture', cancel);
table.addEventListener('pointercancel', cancel);
draw(); describe();
