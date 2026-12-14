import '../atelier/type.css';
import './style.css';
import { appLink } from '../../src/app/links';
import { DESIGN_PREVIEWS } from '../../src/ui/designPreviews';
import { PAPERS, findPaper, type PaperDesign } from '../../src/papers';
import { listPersonalPapers, loadPersonalPapers } from '../../src/papers/personal';
import { openPersonalPaper } from '../../src/ui/personalPaper';
import { atelierSamples, registerAtelierPapers } from '../atelier/papers';
import {
  type Outfit,
  type Fitting,
  read,
  start,
  shirt,
  paperOf,
  design,
  fit,
  findings,
  topNames,
  layerNames,
  stockSize,
} from './model';
import { type View, views, show, photograph } from './plates';

const key = 'paper-couture:fitting-room:1';
const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const canvas = $<HTMLCanvasElement>('pair'),
  size = $<HTMLInputElement>('size');
const selectedPaper = $<HTMLSelectElement>('paper'),
  skirt = $<HTMLSelectElement>('skirt'),
  layer = $<HTMLSelectElement>('layer');
const undo = $<HTMLButtonElement>('undo'),
  save = $<HTMLButtonElement>('save');
const highlight = $<HTMLInputElement>('highlight'),
  fold = $<HTMLAnchorElement>('fold');
const undoStack: Outfit[] = [];
let outfit = start,
  pair: Fitting,
  view: View = 'Whole look';
let saved: string | null = null,
  locked = false,
  impression = 0;
function buttons(parent: string) {
  return Array.from($(parent).querySelectorAll('button'));
}
function mark(button: HTMLButtonElement, on: boolean) {
  button.setAttribute('aria-pressed', String(on));
}
function choices() {
  selectedPaper.replaceChildren(new Option('Original paper', ''));
  function group(name: string, papers: PaperDesign[]) {
    if (!papers.length) return;
    const section = document.createElement('optgroup');
    section.label = name;
    section.append(...papers.map((p) => new Option(p.name, p.id)));
    selectedPaper.append(section);
  }
  group('My papers', listPersonalPapers());
  // Little arrangement is placed for a skirt. The personal editor can
  // reposition it on the front of a top.
  group(
    'Bookshop',
    atelierSamples.filter((p) => p.id !== 'atelier-vessel'),
  );
  group(
    'Workshop',
    PAPERS.filter((p) => !p.hidden && !p.id.startsWith('personal-') && !p.id.startsWith('atelier-')),
  );
}
function syncView() {
  buttons('view').forEach((button, i) => mark(button, views[i] === view));
  $('ruler').textContent = view === 'Waist' ? 'Hem in rust · waistband in green' : 'One tick = 1 cm of paper';
  const coat = layerNames[outfit.layer],
    title = topNames[outfit.top];
  canvas.setAttribute(
    'aria-label',
    view + ' of the ' + title + ' alone and under the ' + coat + ', ' + outfit.size + ' cm top square.',
  );
  show(canvas, pair, view, highlight.checked);
}
function controls() {
  buttons('pose').forEach((button) => mark(button, button.dataset.pose === outfit.pose));
  buttons('tops').forEach((button) => mark(button, button.dataset.top === outfit.top));
  undo.disabled = !undoStack.length;
  size.value = String(outfit.size);
  $<HTMLButtonElement>('down').disabled = outfit.size <= 14;
  $<HTMLButtonElement>('up').disabled = outfit.size >= 26;
  const original = stockSize(outfit.top);
  $('return').textContent = 'Original · ' + original + ' cm';
  $<HTMLButtonElement>('return').disabled = outfit.size === original;
  skirt.value = outfit.skirt;
  layer.value = outfit.layer;
  selectedPaper.value = outfit.paper;
  const source = paperOf(shirt({ ...outfit, paper: '' }));
  selectedPaper.options[0].textContent = findPaper(source.id).name + ' · original';
  $('plain').textContent = topNames[outfit.top] + ' · ' + outfit.size + ' cm';
  $('dressed').textContent = 'With ' + layerNames[outfit.layer].toLowerCase();
  const print = paperOf(shirt(outfit));
  const params = new URLSearchParams({
    design: design(outfit.top),
    square: String(outfit.size),
    paper: print.id,
    turn: String(print.turns),
  });
  if (print.position) {
    params.set('printX', String(print.position.x));
    params.set('printY', String(print.position.y));
  }
  if (outfit.top === 'wrap') params.set('shoulder', 'deeper');
  if (outfit.top === 'vest') params.set('vestLength', 'short');
  fold.href = appLink('index.html?' + params, '../../');
}
function render() {
  controls();
  pair = fit(outfit);
  const notes = findings(outfit, pair);
  $('waist').textContent = notes.waist;
  $('arms').textContent = notes.arms;
  $('edges').textContent = notes.edges;
  $('hint').textContent = notes.note;
  syncView();
}
function change(next: Outfit, isUndo = false) {
  if (JSON.stringify(next) === JSON.stringify(outfit)) {
    controls();
    return;
  }
  if (!isUndo) {
    undoStack.push(outfit);
    if (undoStack.length > 40) undoStack.shift();
  }
  outfit = next;
  render();
  try {
    if (locked || localStorage.getItem(key) !== saved) throw new Error();
    const bytes = JSON.stringify(outfit);
    localStorage.setItem(key, bytes);
    saved = bytes;
  } catch {
    locked = true;
    $('busy').textContent = 'This fitting stays in the tab. A newer or unreadable fitting is kept.';
  }
}
function resize(n: number) {
  change({ ...outfit, size: Math.min(26, Math.max(14, Math.round(n * 10) / 10)) });
}
async function run() {
  $('studies').setAttribute('href', appLink('studies/index.html', '../../'));
  registerAtelierPapers();
  const warnings = await loadPersonalPapers();
  choices();
  try {
    saved = localStorage.getItem(key);
    if (saved !== null) {
      const recovered = read(saved);
      if (!recovered) locked = true;
      else outfit = recovered;
    }
  } catch {
    locked = true;
  }
  for (const name of Object.keys(topNames) as Outfit['top'][]) {
    const button = document.createElement('button');
    button.dataset.top = name;
    button.innerHTML = DESIGN_PREVIEWS[design(name)].svg;
    button.append(topNames[name]);
    button.onclick = () => {
      if (name !== outfit.top) change({ ...outfit, top: name, size: stockSize(name) });
    };
    $('tops').append(button);
  }
  buttons('pose').forEach((button) => {
    button.onclick = () => change({ ...outfit, pose: button.dataset.pose as Outfit['pose'] });
  });
  buttons('view').forEach((button, i) => {
    button.onclick = () => {
      view = views[i];
      syncView();
    };
  });
  highlight.onchange = syncView;
  selectedPaper.onchange = () => change({ ...outfit, paper: selectedPaper.value });
  $('personal').onclick = () => {
    const item = shirt(outfit);
    openPersonalPaper({
      item,
      title: 'Paper for the ' + topNames[outfit.top].toLowerCase(),
      paperId: paperOf(item).id,
      design: design(outfit.top),
      sideCm: outfit.size,
      preview(design, target) {
        const swatch = { ...design, id: 'fitting-proof-' + ++impression };
        PAPERS.push(swatch);
        try {
          const made = fit({ ...outfit, paper: swatch.id }, pair);
          const plate = document.createElement('canvas');
          plate.width = 1600;
          plate.height = 1000;
          show(plate, made, view, false);
          const c = target.getContext('2d')!;
          c.fillStyle = '#efeadd';
          c.fillRect(0, 0, 1200, 900);
          c.drawImage(plate, 0, 52, 1200, 750);
          c.fillStyle = '#153d3b';
          c.font = 'bold 39px signature, Georgia, serif';
          c.textAlign = 'center';
          c.fillText($('plain').textContent!, 300, 863);
          c.fillText($('dressed').textContent!, 900, 863);
        } finally {
          PAPERS.splice(PAPERS.indexOf(swatch), 1);
        }
      },
      apply(paper) {
        choices();
        change({ ...outfit, paper: paper.id });
      },
      close() {
        choices();
        controls();
      },
    });
  };
  skirt.onchange = () => change({ ...outfit, skirt: skirt.value as Outfit['skirt'] });
  layer.onchange = () => change({ ...outfit, layer: layer.value as Outfit['layer'] });
  size.onchange = () => {
    if (Number.isFinite(size.valueAsNumber)) resize(size.valueAsNumber);
    else controls();
  };
  size.onkeydown = (e) => {
    if (e.key === 'Enter') size.blur();
  };
  $('up').onclick = () => resize(outfit.size + 0.5);
  $('down').onclick = () => resize(outfit.size - 0.5);
  $('return').onclick = () => resize(stockSize(outfit.top));
  $('reset').onclick = () => {
    view = 'Whole look';
    highlight.checked = false;
    change(start);
    syncView();
  };
  undo.onclick = () => {
    const last = undoStack.pop();
    if (last) change(last, true);
  };
  save.onclick = () =>
    photograph(
      canvas,
      outfit,
      pair,
      view,
      findPaper(paperOf(shirt(outfit)).id).name,
      skirt.selectedOptions[0].textContent!,
    );
  render();
  document.querySelector('fieldset')!.disabled = save.disabled = false;
  $('busy').textContent = locked ? 'This fitting stays in the tab. Any earlier save is kept.' : warnings.join(' ');
}
run().catch((error) => {
  $('busy').textContent = 'Could not open the fitting room. Check that WebGL is available, then reload.';
  console.error(error);
});
