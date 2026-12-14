import { pairCandidate, matchedPartner, matchPair, matchScenePairs } from '../board/pairs';
import { pieceTiltLimit } from '../board/model';
import { openRefoldTable, refoldName } from './refoldTable';
import * as THREE from 'three';
import { PAPERS } from '../papers';
import { dressWithPaper } from '../../studies/atelier/papers';
import { openPersonalPaper } from './personalPaper';
import { rotationCheckPaper } from '../papers/rotationCheck';
import { BACKGROUNDS, Background, BoardAppearance, BoardItem, RefoldPattern, BoardState, BoardStore, copyBoard, defaultAppearance, emptyBoard, FIGURE_ARM_LIMIT, FIGURE_HAIR, FIGURE_HEAD_LIMIT, FigureHair, FigureLook, GuideId, GuideTransform, isArrangement, MAX_PIECES, MAX_SCENERY, SCENERY_KINDS, SceneryKind, visibleSurface } from '../board/model';
import { FRONT_SCENERY, SCENERY_NAMES, SCENERY_SHAPES, SCENERY_WORDS } from '../board/scenery';
import { PAPER_FIGURE_DEFAULT_ARM, PAPER_FIGURE_NECK } from '../board/decor';
import { BoardDecor } from '../board/presentation';
import { takenBy } from '../board/carry';
import { captureUmbrella, umbrellaGrip } from '../board/umbrella';
import { Scene, SCENES, MAIN_SCENES } from '../scenes';
import { createCorkTexture } from '../board/surfaces';
import { capture, resizeSnapshot, restore } from '../board/snapshot';
import { BOARD_WIDTH as WIDTH, BOARD_HEIGHT as HEIGHT, BOARD_MARGIN as MARGIN, BOARD_FORMATS, BoardFormat } from '../board/layout';
import { describePaperSize, PaperSizeSource, REFERENCE_SQUARE_CM, squareChoices, startingPaperSize } from '../fold/paperSize';

/** Board IDs are opaque. getRandomValues is available on same-Wi-Fi HTTP previews as well. */
function newBoardId(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
}

/** A paper doll picked up with what she wears and holds: where everything began, and how far the whole doll may travel. */
interface DollCarry {
  start: GuideTransform;
  /** `held` marks a piece that is only in her hand, not on her. */
  items: { id: string; x: number; y: number; held?: boolean }[];
  limit(dx: number, dy: number): [number, number];
}

export interface BoardSource { foldRecipe?: RefoldPattern; title: string; objects: THREE.Object3D[]; angle: number; paperSize?: PaperSizeSource }

export class Pinboard {
  readonly dialog = document.createElement('dialog');
  readonly canvas = document.createElement('canvas');
  readonly arrangement = new THREE.Group();
  readonly launcher = document.createElement('button');
  private scene = new THREE.Scene();
  private camera = new THREE.OrthographicCamera(-WIDTH/2, WIDTH/2, HEIGHT/2, -HEIGHT/2, .1, 20);
  private renderer?: THREE.WebGLRenderer;
  private backing?: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshStandardMaterial>;
  private decor = new BoardDecor();
  private keyLight = new THREE.DirectionalLight('#fff3e2', 2.1);
  private fillLight = new THREE.HemisphereLight('#fff6ea', '#8f877a', 1.25);
  private surfaceKey = '';
  private surface = document.createElement('select');
  private pinStyle = document.createElement('select');
  private guide = document.createElement('select');
  private guideStyle = document.createElement('select');
  private figureTools = document.createElement('div');
  private hair = document.createElement('select');
  private headTilt = document.createElement('input');
  private armLeft = document.createElement('input');
  private armRight = document.createElement('input');
  private finish = document.createElement('details');
  private guideAdjust = document.createElement('details');
  private guideTarget = document.createElement('select');
  private guideSize = document.createElement('input');
  private guideSizeValue = document.createElement('output');
  private guideHint = document.createElement('p');
  private caption = document.createElement('p');
  private guideEdit: HTMLButtonElement;
  private moveParts = document.createElement('select');
  private guideTools: HTMLButtonElement[] = [];
  /** Text that names the guide, with the everyday word used while the guide is a paper doll. */
  private guideWords: [Node, string, string][] = [];
  private movingGuide = false;
  private guideBefore?: BoardState;
  private lighting = document.createElement('select');
  private guideInPhoto = document.createElement('input');
  private photoMode = false;
  private placingPin = false;
  private placePin: HTMLButtonElement;
  private resetPin: HTMLButtonElement;
  private photo: HTMLButtonElement;
  private photoSave: HTMLButtonElement;
  private state: BoardState = emptyBoard();
  private store = new BoardStore(() => localStorage, () => [...PAPERS.map(p => p.id), rotationCheckPaper.id]);
  private groups = new Map<string, THREE.Group>();
  private history: BoardState[] = [];
  private title = document.createElement('h2');
  private tilt = document.createElement('input');
  private format = document.createElement('select');
  private note = document.createElement('p');
  private get layout() { return BOARD_FORMATS[this.state.format ?? 'standard']; }
  private background = document.createElement('select');
  private source = document.createElement('select');
  private size = document.createElement('select');
  private sizeNote = document.createElement('p');
  private chosenSizes = new Map<string, number>();
  private fittedSquare = document.createElement('input');
  private tryLayer = this.button('Try the coat on', () => this.fitOuterLayer());
  private umbrellaToggle = this.button('Open umbrella', () => this.toggleUmbrella());
  private fitPaperForm = document.createElement('form');
  private savedSize = document.createElement('p');
  private refold: HTMLButtonElement;
  private myPapers: HTMLButtonElement;
  private matchPairInput = document.createElement('input');
  private matchPairLabel = document.createElement('label');
  private pairNote = document.createElement('p');
  private pieces = document.createElement('select');
  private status = document.createElement('p');
  private sceneAsk = document.createElement('div');
  private sceneAskTitle = document.createElement('strong');
  private sceneWaiting?: Scene;
  private sceneRequest = 0;
  private sceneLoading = false;
  private sceneButtons: HTMLButtonElement[] = [];
  private sceneList = document.createElement('details');
  private welcome = document.createElement('div');
  private sceneryPanel = document.createElement('details');
  private sceneryAdd = document.createElement('select');
  private sceneryPick = document.createElement('select');
  private sceneryTools: HTMLButtonElement[] = [];
  private sceneryChosen?: string;
  private sceneryWords = document.createElement('p');
  private boardDescribed = document.createElement('div');
  private storageStatus = document.createElement('p');
  private saveWarning = '';
  private unsaved = false;
  private exporting = false;
  private add: HTMLButtonElement;
  private download: HTMLButtonElement;
  private undo: HTMLButtonElement;
  private retry: HTMLButtonElement;
  private selectedTools: HTMLButtonElement[] = [];
  private drag?: { id: number; x: number; y: number; before: BoardState; moved: boolean } &
    ({ kind: 'paper'; item: string } | { kind: 'guide'; guide: GuideId; start: GuideTransform; carry?: DollCarry } | { kind: 'scenery'; piece: string; start: { x: number; y: number } });
  private tiltBefore?: BoardState;
  private selection = new THREE.Box3Helper(new THREE.Box3(), '#5c4737');

  constructor(parent: HTMLElement, private handlers: { sources(): BoardSource[]; workshop(): void }) {
    try { this.state = this.store.load(); }
    catch { this.saveWarning = 'Saved board could not be read. Its data is untouched. New changes may last only in this tab.'; }
    this.dialog.className = 'editor-dialog pinboard-dialog';
    this.dialog.style.setProperty('--board-aspect', String(WIDTH / HEIGHT));
    this.title.id = 'pinboard-title'; this.title.tabIndex = -1; this.title.textContent = 'Your pinboard';
    this.dialog.setAttribute('aria-labelledby', this.title.id);
    this.launcher.className = 'studio-button'; this.launcher.onclick = () => this.open();
    this.canvas.className = 'pinboard-canvas'; this.canvas.tabIndex = 0;
    this.canvas.setAttribute('aria-label', 'Pinboard front view. Select and drag paper. Empty space does not pan. Arrow keys move the selected piece.');
    const left = document.createElement('div'); left.className = 'board-preview';
    const caption = this.caption; caption.className = 'editor-readout';
    caption.textContent = 'Select paper to move it. The outline marks your selection and stays out of the PNG.';
    // A fresh board says what can be done with it: the scenes are offered on the board itself.
    const stage = document.createElement('div'); stage.className = 'board-stage';
    this.welcome.className = 'board-welcome';
    const kicker = document.createElement('span'); kicker.className = 'board-welcome-kicker'; kicker.textContent = 'Start with a scene';
    this.welcome.append(kicker);
    for (const scene of MAIN_SCENES) {
      // The button carries the title, so the card stays short enough for a phone as scenes are added.
      const story = document.createElement('span'); story.className = 'board-welcome-story'; story.textContent = scene.story;
      const open = this.button(`Open ${scene.title}`, () => { void this.openScene(scene); }); open.className = 'btn';
      story.id = `welcome-${scene.id}-story`;
      open.setAttribute('aria-describedby', story.id);
      this.sceneButtons.push(open); this.welcome.append(open, story);
    }
    const otherwise = document.createElement('span'); otherwise.className = 'board-welcome-kicker'; otherwise.textContent = 'Or finish a piece and pin it here.';
    this.welcome.append(otherwise);
    // Words drawn on the board are also said in words: the canvas is described by this text.
    this.boardDescribed.className = 'board-described'; this.boardDescribed.id = 'pinboard-board-described';
    stage.append(this.canvas, this.welcome, this.boardDescribed);
    left.append(stage, caption);
    const tools = document.createElement('div'); tools.className = 'board-tools';
    const sourceLabel = this.label('Capture', this.source, 'Piece to pin');
    const sizeLabel = this.label('Starting paper', this.size, 'Starting square size');
    this.sizeNote.className = 'editor-readout';
    this.source.onchange = () => { this.refreshSize(); this.refresh(); };
    this.size.onchange = () => {
      const source = this.captureSize(); if (source) this.chosenSizes.set(source.key, Number(this.size.value));
      this.refreshSize();
    };
    this.savedSize.className = 'editor-readout';
    this.fittedSquare.type = 'number'; this.fittedSquare.min = '1'; this.fittedSquare.max = '30'; this.fittedSquare.step = '0.01';
    const fitLabel = this.label('Paper square (cm)', this.fittedSquare, 'Selected piece paper square in centimetres');
    const nudgeSize = (delta: number) => {
      const current = Number.isFinite(this.fittedSquare.valueAsNumber)
        ? this.fittedSquare.valueAsNumber : this.selected()?.paperSize?.sideCm;
      if (current === undefined) return;
      const cm = Math.max(1, Math.min(30, current + delta));
      this.fittedSquare.value = String(Math.round(cm * 100) / 100);
    };
    this.fittedSquare.onkeydown = event => {
      if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
      event.preventDefault(); nudgeSize(event.key === 'ArrowUp' ? 1 : -1);
    };
    const less = this.button('−1 cm', () => nudgeSize(-1));
    const more = this.button('+1 cm', () => nudgeSize(1));
    less.type = more.type = 'button';
    const applySquare = document.createElement('button'); applySquare.className = 'btn btn-quiet'; applySquare.textContent = 'Apply paper size';
    this.fitPaperForm.className = 'board-fit-square'; this.fitPaperForm.append(fitLabel, less, more, applySquare);
    this.fitPaperForm.onsubmit = event => { event.preventDefault(); this.resizeSelectedSquare(); };
    this.add = this.button('Pin current piece', () => this.pin()); this.add.classList.add('btn-primary');
    // Scenes: a prepared board to open and change. An empty board opens one at once;
    // an arrangement is only replaced when the person says so, and one Undo brings it back.
    const scenes = this.sceneList; scenes.className = 'board-scenes';
    const scenesSummary = document.createElement('summary'); scenesSummary.textContent = 'Open a scene';
    const scenesBody = document.createElement('div'); scenesBody.className = 'board-finish-controls';
    for (const scene of MAIN_SCENES) {
      const story = document.createElement('p'); story.className = 'editor-readout'; story.textContent = scene.story;
      const open = this.button(`Open ${scene.title}`, () => {
        if (!isArrangement(this.state)) { void this.openScene(scene); return; }
        this.sceneWaiting = scene; this.refresh(); replace.focus();
      });
      this.sceneButtons.push(open); scenesBody.append(story, open);
    }
    const sceneWarning = document.createElement('p'); sceneWarning.className = 'editor-readout';
    sceneWarning.textContent = 'You are looking at your saved board. Replace it to open the scene you chose, or keep working on it. Undo brings this board back until you reload or leave this page.';
    const replace = this.button('Replace current board', () => { const scene = this.sceneWaiting; this.sceneWaiting = undefined; if (scene) void this.openScene(scene); });
    const keep = this.button('Keep my board', () => { this.sceneWaiting = undefined; this.refresh(); this.status.textContent = 'Your board is unchanged.'; });
    const sceneChoice = document.createElement('div'); sceneChoice.className = 'editor-actions'; sceneChoice.append(replace, keep);
    this.sceneAskTitle.id = 'board-scene-ask-title';
    this.sceneAsk.className = 'board-scene-ask'; this.sceneAsk.setAttribute('role', 'group'); this.sceneAsk.setAttribute('aria-labelledby', this.sceneAskTitle.id);
    this.sceneAsk.append(this.sceneAskTitle, sceneWarning, sceneChoice); this.sceneAsk.hidden = true;
    scenes.append(scenesSummary, scenesBody);
    const selectionLabel = this.label('Selected', this.pieces, 'Selected board piece');
    this.pieces.onchange = () => { this.focusPaper(); this.placingPin = false; this.finishDrag(false); this.state.selected = this.pieces.value; this.refresh(); this.render(); };
    this.matchPairInput.type = 'checkbox';
    this.matchPairLabel.className = 'board-match-pair';
    this.matchPairLabel.append(this.matchPairInput, document.createTextNode(' Match this pair'));
    this.pairNote.className = 'editor-readout';
    this.matchPairInput.onchange = () => {
      const item = this.selected(), partner = pairCandidate(this.state, item);
      if (!item || !partner) return;
      const matched = this.matchPairInput.checked;
      const replacement = matched ? matchPair(item, partner) : partner;
      if (!replacement || !this.replacementFits(partner, replacement.snapshot, new THREE.Vector3())) {
        this.refresh(); this.status.textContent = 'The matching size needs more room. Move the other piece away from the edge first.'; return;
      }
      this.mutate(() => {
        Object.assign(partner, replacement);
        const id = item.pair?.id ?? newBoardId();
        item.pair = { id, matched }; partner.pair = { id, matched };
      });
      this.status.textContent = matched ? 'Pair matched to the selected piece. Paper, print placement and size change together; each piece moves and turns separately.' : 'Matching off. Each piece can be changed separately.';
    };
    this.myPapers = this.button('My papers', () => {
      const item = this.selected();
      if (!item?.foldRecipe) return;
      this.cancelSceneLoad();
      openPersonalPaper({
        item, design: item.foldRecipe.design, sideCm: item.paperSize?.sideCm, title: item.title,
        paperId: item.snapshot.materials.find(m => m.paper?.side === 'front')?.paper?.id,
        apply: design => {
          const next = dressWithPaper(item,design), partner = matchedPartner(this.state,item);
          const replacement = partner && matchPair(next,partner);
          if (partner && (!replacement || !this.replacementFits(partner,replacement.snapshot,new THREE.Vector3())))
            throw new Error('Move the matching piece away from the board edge first.');
          this.mutate(() => {
            if (partner && replacement) Object.assign(partner,replacement);
            Object.assign(item,next);
          });
          this.status.textContent = 'New paper applied. Undo restores the previous paper.';
        },
      });
    });
    this.refold = this.button('Refold', () => {
      const item = this.selected();
      const pattern = item?.foldRecipe;
      if (!item || !pattern) return;
      this.cancelSceneLoad();
      openRefoldTable(item, pattern, (title, snapshot, updated) => {
        const grip = umbrellaGrip(item);
        const nextGrip = umbrellaGrip({ ...item, snapshot, foldRecipe: updated });
        const localShift = grip && nextGrip ? { x: grip.x - nextGrip.x, y: grip.y - nextGrip.y } : { x: 0, y: 0 };
        const offset = new THREE.Vector3(localShift.x, localShift.y, 0).applyAxisAngle(new THREE.Vector3(0, 0, 1), -item.tilt * Math.PI / 180);
        if (grip && nextGrip && !this.replacementFits(item, snapshot, offset))
          return 'This fold needs more room. Cancel refold, move the umbrella away from the board edge, and try again.';
        const partner = matchedPartner(this.state, item);
        const replacement = partner && matchPair({ ...item, title, snapshot, foldRecipe: updated }, partner);
        if (partner && (!replacement || !this.replacementFits(partner, replacement.snapshot, new THREE.Vector3())))
          return 'The matching piece needs more room. Cancel refold and move it away from the board edge first.';
        this.mutate(() => {
          if (partner && replacement) Object.assign(partner, replacement);
          item.title = title; item.snapshot = snapshot; item.foldRecipe = updated;
          item.x += offset.x; item.y += offset.y;
          if (item.pin) item.pin = { x: item.pin.x - localShift.x, y: item.pin.y - localShift.y };
        });
        this.status.textContent = partner ? 'Both pieces matched. Their positions and angles are kept. Undo restores both.' : 'Refolded piece returned to its place. Undo restores the previous fold.';
      });
    });
    const formatLabel = this.label('Board size', this.format, 'Board size');
    this.format.add(new Option('Standard', 'standard'));
    this.format.add(new Option('Roomy · more space', 'roomy'));
    this.format.onchange = () => this.changeFormat(this.format.value as BoardFormat);
    const bg = this.label('Background', this.background, 'Pinboard background');
    for (const name of Object.keys(BACKGROUNDS)) this.background.add(new Option(name, name));
    this.background.onchange = () => this.mutate(() => { this.state.background = this.background.value as Background; });
    const angle = this.label('Tilt', this.tilt, 'Pinboard tilt');
    this.tilt.type = 'range'; this.tilt.min = '-12'; this.tilt.max = '12'; this.tilt.step = '1';
    this.tilt.oninput = () => {
      const item = this.selected(); if (!item || this.exporting) return;
      this.focusPaper(); this.placingPin = false; this.finishGuideSize();
      this.tiltBefore ??= copyBoard(this.state); item.tilt = Number(this.tilt.value);
      this.position(); this.constrain(item.id); this.render();
    };
    this.tilt.onchange = () => { this.finishTilt(); this.finishGuideSize(); };
    const nudges = document.createElement('div'); nudges.className = 'editor-actions';
    for (const [name, x, y] of [['Move left', -1, 0], ['Move right', 1, 0], ['Move up', 0, 1], ['Move down', 0, -1]] as const)
      nudges.append(this.selectedButton(name, () => this.nudge(x, y)));
    const edits = document.createElement('div'); edits.className = 'editor-actions';
    edits.append(this.selectedButton('Bring forward', () => this.layer(1)), this.selectedButton('Send backward', () => this.layer(-1)),
      this.selectedButton('Reset selected', () => this.mutate(() => { const i = this.selected(); if (i) { i.x = i.y = i.tilt = 0; this.position(); this.constrain(i.id); } })),
      this.selectedButton('Remove selected', () => this.mutate(() => {
        const index = this.state.items.findIndex(i => i.id === this.state.selected);
        const pair = this.state.items[index]?.pair?.id;
        if (pair) for (const item of this.state.items) if (item.pair?.id === pair) delete item.pair;
        this.state.items.splice(index, 1); this.state.selected = this.state.items.at(-1)?.id ?? null;
        this.status.textContent = 'Piece removed. Undo restores it, including its position.';
      })));
    this.undo = this.button('Undo', () => {
      this.movingGuide = false; this.placingPin = false; this.finishDrag(false); this.finishTilt(); this.finishGuideSize(); const previous = this.history.pop(); if (!previous) return;
      this.state = previous; this.reconcile(); this.setBackground(); this.persist(); this.refresh(); this.render();
      this.status.textContent = 'Last board change undone.';
    });
    this.download = this.button('Save PNG', () => { void this.exportPNG(); }); this.download.classList.add('btn-primary');
    const back = this.button('Return to piece', () => this.dialog.close());
    const workshop = this.button('Return to folding', () => { this.dialog.close(); this.handlers.workshop(); });
    this.note.className = 'editor-readout';
    this.status.setAttribute('role', 'status'); this.status.className = 'editor-readout';
    this.storageStatus.setAttribute('role', 'status'); this.storageStatus.className = 'board-storage editor-readout';
    this.retry = this.button('Retry saving board', () => { this.persist(); this.refresh(); });
    const finish = this.finish; finish.className = 'board-finish';
    const summary = document.createElement('summary'); summary.textContent = 'Finish & photograph';
    const finishBody = document.createElement('div'); finishBody.className = 'board-finish-controls';
    for (const [value, name] of [['original', 'Original board'], ['natural', 'Natural cork'], ['rose', 'Rose cork'], ['slate', 'Slate cork'], ['linen', 'Linen cloth']]) this.surface.add(new Option(name, value));
    this.surface.onchange = () => this.mutate(() => {
      this.placingPin = false;
      const appearance = this.state.appearance;
      if (this.surface.value === 'original') {
        if (appearance) appearance.originalBackground = true;
        this.status.textContent = 'Original board selected. Choose its colour under Background.';
      } else {
        const chosen = appearance ?? defaultAppearance();
        delete chosen.originalBackground;
        chosen.surface = this.surface.value as BoardAppearance['surface'];
        this.state.appearance = chosen;
      }
    });
    const appearanceSelect = <K extends 'pins' | 'guide' | 'lighting'>(select: HTMLSelectElement, field: K, options: [BoardAppearance[K], string][]) => {
      for (const [value, name] of options) select.add(new Option(name, value));
      select.onchange = () => this.changeAppearance(field, select.value as BoardAppearance[K]);
    };
    appearanceSelect(this.pinStyle, 'pins', [['none', 'No pins'], ['brass', 'Brass'], ['pearl', 'Pearl'], ['white', 'Slim white'], ['black', 'Slim black'], ['red', 'Red']]);
    appearanceSelect(this.guide, 'guide', [['none', 'Off'], ['one', 'One figure'], ['two', 'Two figures']]);
    for (const [value, name] of [['outline', 'Outline'], ['paper', 'Paper doll']]) this.guideStyle.add(new Option(name, value));
    this.guideStyle.onchange = () => this.mutate(() => {
      const appearance = { ...(this.state.appearance ?? defaultAppearance()) };
      // A cut figure is part of the picture, so she is kept in the photograph unless that is switched off again.
      if (this.guideStyle.value === 'paper') { appearance.guideStyle = 'paper'; appearance.guideInPhoto = true; }
      else delete appearance.guideStyle;
      this.state.appearance = appearance; this.placingPin = false;
    });
    appearanceSelect(this.lighting, 'lighting', [['soft', 'Soft daylight'], ['clear', 'Clear daylight'], ['warm', 'Warm afternoon']]);
    const originalLight = new Option('Original light', 'original'); originalLight.disabled = true; this.lighting.add(originalLight);
    this.guideInPhoto.type = 'checkbox';
    this.guideInPhoto.onchange = () => this.changeAppearance('guideInPhoto', this.guideInPhoto.checked);
    const guideLabel = this.label('Keep guide in photograph', this.guideInPhoto, 'Include guide in photograph'); guideLabel.className = 'board-check';
    this.guideWords.push([guideLabel.firstChild as Text, 'Keep guide in photograph', 'Keep doll in photograph']);
    this.placePin = this.button('Place pin', () => {
      this.focusPaper(); this.finishDrag(false); this.finishTilt(); this.finishGuideSize(); this.placingPin = !this.placingPin;
      this.status.textContent = this.placingPin ? 'Tap the selected paper to place its pin. Or use Reset pin for an automatic position.' : 'Pin placement cancelled.';
      this.refresh(); this.render();
    });
    this.resetPin = this.button('Reset pin', () => { this.focusPaper(); this.mutate(() => { const item = this.selected(); if (item) delete item.pin; this.placingPin = false; }); });
    const pinActions = document.createElement('div'); pinActions.className = 'editor-actions'; pinActions.append(this.placePin, this.resetPin);
    this.guideAdjust.className = 'board-guide-adjust';
    const guideSummary = document.createElement('summary'); guideSummary.textContent = 'Adjust guides';
    this.guideWords.push([guideSummary, 'Adjust guides', 'Adjust dolls']);
    const guideBody = document.createElement('div'); guideBody.className = 'board-finish-controls';
    this.guideTarget.onchange = () => { this.finishDrag(false); this.finishGuideSize(); this.refresh(); this.render(); };
    this.guideSize.type = 'range'; this.guideSize.min = '50'; this.guideSize.max = '150'; this.guideSize.step = '1';
    this.guideSize.oninput = () => {
      const id = this.activeGuide(), info = this.decor.guideInfo(id); if (!info || this.exporting) return;
      this.finishDrag(false); this.finishTilt(); this.placingPin = false;
      this.guideBefore ??= copyBoard(this.state);
      this.writeGuide(id, { ...info.pose, scale: Number(this.guideSize.value)/100 });
      this.refresh(); this.render();
    };
    this.guideSize.onchange = () => this.finishGuideSize();
    this.guideSize.onblur = () => this.finishGuideSize();
    this.guideSizeValue.className = 'editor-readout';
    this.guideHint.className = 'editor-readout';
    this.moveParts.add(new Option('Doll and outfit', 'outfit'));
    this.moveParts.add(new Option('Doll only', 'doll'));
    this.moveParts.onchange = () => { this.finishDrag(false); this.refresh(); this.render(); };
    this.guideEdit = this.button('Move guide', () => {
      this.finishDrag(false); this.finishTilt(); this.finishGuideSize(); this.placingPin = false;
      this.movingGuide = !this.movingGuide;
      this.status.textContent = !this.movingGuide ? 'Guide placement finished.' : this.paperFigure
        ? 'Drag anywhere on the board to move this doll. Arrow keys also move her. ' + this.carryHint
        : 'Drag anywhere on the board to move this guide. Arrow keys also move it. Clothes stay in place.';
      this.refresh(); this.render();
    });
    const guideMoves = document.createElement('div'); guideMoves.className = 'editor-actions';
    for (const [name, x, y] of [['Guide left', -1, 0], ['Guide right', 1, 0], ['Guide up', 0, 1], ['Guide down', 0, -1]] as const) {
      const button = this.button(name, () => this.nudgeGuide(x, y)); this.guideTools.push(button); guideMoves.append(button);
      this.guideWords.push([button, name, name.replace('Guide', 'Doll')]);
    }
    const guideReset = this.button('Reset guide', () => this.mutate(() => {
      const appearance = this.state.appearance; if (!appearance?.guideTransforms) return;
      const id = this.activeGuide(), carry = this.dollCarry(id), home = this.decor.guideInfo(id);
      if (carry && home) {
        // A dressed figure goes home with her clothes, as far as the board allows, at her first size.
        const [dx, dy] = this.applyDoll(id, carry, home.baseX - carry.start.x, -carry.start.y);
        const moved = { x: carry.start.x + dx, y: carry.start.y + dy, scale: 1 };
        if (moved.x !== home.baseX || moved.y !== 0) { this.writeGuide(id, moved); return; }
      }
      const poses = appearance.guideTransforms!;
      delete poses[id];
      if (!Object.keys(poses).length) delete appearance.guideTransforms;
    }, true));
    this.guideTools.push(guideReset);
    for (const hair of FIGURE_HAIR) this.hair.add(new Option(hair[0].toUpperCase() + hair.slice(1), hair));
    this.hair.onchange = () => this.mutate(() => this.writeLook(this.activeGuide(), { hair: this.hair.value as FigureHair }), true);
    const poseRange = (input: HTMLInputElement, min: number, max: number, field: 'head' | 'left' | 'right') => {
      input.type = 'range'; input.min = String(min); input.max = String(max); input.step = '1';
      input.oninput = () => {
        if (!this.decor.guideInfo(this.activeGuide()) || this.exporting) return;
        this.finishDrag(false); this.finishTilt(); this.placingPin = false;
        this.guideBefore ??= copyBoard(this.state);
        this.writeLook(this.activeGuide(), { [field]: Number(input.value) });
        this.refresh(); this.render();
      };
      input.onchange = () => this.finishGuideSize(); input.onblur = () => this.finishGuideSize();
    };
    poseRange(this.headTilt, -FIGURE_HEAD_LIMIT, FIGURE_HEAD_LIMIT, 'head');
    poseRange(this.armLeft, 0, FIGURE_ARM_LIMIT, 'left'); poseRange(this.armRight, 0, FIGURE_ARM_LIMIT, 'right');
    const turn = this.button('Face the other way', () => this.mutate(() => {
      const id = this.activeGuide(), look = this.look(id);
      this.writeLook(id, { head: -look.head || 0, left: look.right, right: look.left });
    }, true));
    const stand = this.button('Stand straight', () => this.mutate(() => {
      this.writeLook(this.activeGuide(), { head: 0, left: PAPER_FIGURE_DEFAULT_ARM, right: PAPER_FIGURE_DEFAULT_ARM });
    }, true));
    const poseActions = document.createElement('div'); poseActions.className = 'editor-actions'; poseActions.append(turn, stand);
    this.guideTools.push(turn, stand);
    this.figureTools.className = 'board-finish-controls board-figure-tools';
    this.figureTools.append(this.label('Hair', this.hair, 'Figure hair'), this.label('Head', this.headTilt, 'Figure head tilt'),
      this.label('Arm on your left', this.armLeft, 'Figure arm on your left'), this.label('Arm on your right', this.armRight, 'Figure arm on your right'), poseActions);
    this.guideWords.push([guideReset, 'Reset guide', 'Reset doll']);
    guideBody.append(this.label('Adjust', this.guideTarget, 'Guide to adjust'), this.label('Move', this.moveParts, 'Doll movement'), this.guideEdit, this.guideHint,
      this.label('Size', this.guideSize, 'Guide size'), this.guideSizeValue, guideMoves, guideReset, this.figureTools);
    this.guideAdjust.append(guideSummary, guideBody);
    const updateGuideFocus = () => {
      if (this.adjustingGuide) this.placingPin = false;
      // Details remain operable while the PNG is encoding. Keep transient focus
      // coherent, but leave the export scene and disabled controls untouched.
      if (this.exporting) {
        if (!finish.open || !this.guideAdjust.open) this.movingGuide = false;
        return;
      }
      if (!finish.open || !this.guideAdjust.open) {
        if (this.movingGuide) { this.finishDrag(false); this.movingGuide = false; }
        this.finishGuideSize();
      }
      this.refresh(); this.render();
    };
    finish.addEventListener('toggle', updateGuideFocus); this.guideAdjust.addEventListener('toggle', updateGuideFocus);
    const explanation = document.createElement('p'); explanation.className = 'editor-readout';
    explanation.textContent = 'A flat guide for arranging clothes. It does not resize your paper. Pins are decorative; drag the paper to move it.';
    this.photo = this.button('Photograph', () => this.setPhotoMode(true));
    finishBody.append(this.label('Surface', this.surface, 'Board surface'), this.label('Pins', this.pinStyle, 'Pin style'), pinActions,
      this.label('Outfit guide', this.guide, 'Figure guide'), this.label('Guide style', this.guideStyle, 'Figure guide style'), this.guideAdjust, explanation, guideLabel, this.label('Light', this.lighting, 'Board lighting'), this.photo);
    // Scenery: cut card pinned behind the dolls. It is added, moved and removed here or by dragging.
    const scenerySummary = document.createElement('summary'); scenerySummary.textContent = 'Scenery';
    const sceneryBody = document.createElement('div'); sceneryBody.className = 'board-finish-controls';
    this.sceneryPanel.className = 'board-scenery';
    this.sceneryAdd.add(new Option('Choose a piece…', ''));
    for (const kind of SCENERY_KINDS) this.sceneryAdd.add(this.sceneryOption(SCENERY_NAMES[kind], kind, kind));
    this.sceneryAdd.onchange = () => { const kind = this.sceneryAdd.value as SceneryKind | ''; if (kind) this.addScenery(kind); };
    this.sceneryPick.onchange = () => { this.sceneryChosen = this.sceneryPick.value || undefined; this.refresh(); this.render(); };
    const sceneryMoves = document.createElement('div'); sceneryMoves.className = 'editor-actions';
    for (const [name, x, y] of [['Scenery left', -1, 0], ['Scenery right', 1, 0], ['Scenery up', 0, 1], ['Scenery down', 0, -1]] as const) {
      const button = this.button(name, () => this.mutate(() => { const piece = this.chosenScenery(); if (piece) this.writeScenery(piece.id, piece.x + x*.08, piece.y + y*.08); }, true));
      this.sceneryTools.push(button); sceneryMoves.append(button);
    }
    const sceneryRemove = this.button('Remove scenery', () => this.mutate(() => {
      const a = this.state.appearance, piece = this.chosenScenery(); if (!a?.scenery || !piece) return;
      a.scenery = a.scenery.filter(other => other.id !== piece.id); if (!a.scenery.length) delete a.scenery;
    }, true));
    this.sceneryTools.push(sceneryRemove);
    const sceneryHint = document.createElement('p'); sceneryHint.className = 'editor-readout';
    sceneryHint.textContent = 'Scenery is pinned behind the dolls, or in front of them (a drift, planter, lemon tray or grass edge), and stays where you pin it. Drag it wherever it shows, or choose a piece here and use the arrows.';
    this.sceneryWords.className = 'editor-readout'; this.sceneryWords.id = 'pinboard-scenery-words'; this.sceneryPick.setAttribute('aria-describedby', this.sceneryWords.id);
    sceneryBody.append(this.label('Add', this.sceneryAdd, 'Add scenery'), this.label('Piece', this.sceneryPick, 'Scenery piece'), this.sceneryWords, sceneryMoves, sceneryRemove, sceneryHint);
    this.sceneryPanel.append(scenerySummary, sceneryBody);
    this.sceneryPanel.addEventListener('toggle', () => { this.refresh(); this.render(); });
    finishBody.append(this.sceneryPanel);
    finish.append(summary, finishBody);
    tools.append(this.sceneAsk, this.tryLayer, this.umbrellaToggle, this.refold, this.myPapers, this.matchPairLabel, this.pairNote, sourceLabel, sizeLabel, this.sizeNote, this.add, scenes, workshop, finish, formatLabel, selectionLabel, this.savedSize, this.fitPaperForm, bg, angle, nudges, edits, this.undo, this.download, back, this.note, this.storageStatus, this.retry, this.status);
    const photoBar = document.createElement('div'); photoBar.className = 'board-photo-bar';
    this.photoSave = this.button('Save photograph', () => { void this.exportPNG(); }); this.photoSave.classList.add('btn-primary');
    photoBar.append(this.button('Back to arranging', () => this.setPhotoMode(false)), this.photoSave);
    left.append(photoBar);
    const body = document.createElement('div'); body.className = 'board-body'; body.append(left, tools);
    this.dialog.append(this.title, body); parent.append(this.dialog);
    this.selection.visible = false; this.scene.add(this.selection);
    this.dialog.addEventListener('cancel', e => {
      if (this.exporting) e.preventDefault();
      else if (this.photoMode) { e.preventDefault(); this.setPhotoMode(false); }
      else if (this.movingGuide) { e.preventDefault(); this.finishDrag(false); this.movingGuide = false; this.refresh(); this.render(); }
      else if (this.placingPin) { e.preventDefault(); this.placingPin = false; this.refresh(); this.render(); }
    });
    this.dialog.addEventListener('close', () => { if (!this.dialog.open) this.cancelSceneLoad(); this.finishDrag(false); this.finishTilt(); this.finishGuideSize(); this.setPhotoMode(false); });
    window.addEventListener('beforeunload', e => { if (this.unsaved) e.preventDefault(); });
    new ResizeObserver(() => { if (this.dialog.open && !this.exporting) this.render(); }).observe(this.canvas);
    this.canvas.addEventListener('pointerdown', e => {
      if (this.exporting || this.photoMode || this.drag || !e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) return;
      this.finishTilt(); this.finishGuideSize();
      if (this.movingGuide) {
        const id = this.activeGuide(), info = this.decor.guideInfo(id); if (!info) return;
        this.drag = { kind: 'guide', id: e.pointerId, x: e.clientX, y: e.clientY, guide: id, start: { ...info.pose }, before: copyBoard(this.state), moved: false, carry: this.dollCarry(id) };
        this.canvas.setPointerCapture(e.pointerId); this.canvas.focus({ preventScroll: true }); e.preventDefault(); return;
      }
      const r = this.canvas.getBoundingClientRect(), touched = this.pick((e.clientX-r.left)/r.width*2-1, 1-(e.clientY-r.top)/r.height*2);
      if (touched?.kind !== 'paper') {
        if (this.placingPin) return;
        if (touched?.kind === 'guide') {
          const doll = touched.id, info = this.decor.guideInfo(doll)!;
          if (doll !== 'one') this.guideTarget.value = doll;
          this.drag = { kind: 'guide', id: e.pointerId, x: e.clientX, y: e.clientY, guide: doll, start: { ...info.pose }, before: copyBoard(this.state), moved: false, carry: this.dollCarry(doll) };
        } else if (touched?.kind === 'scenery') {
          const piece = touched.id, at = this.decor.sceneryInfo(piece)!;
          this.sceneryChosen = piece;
          this.drag = { kind: 'scenery', id: e.pointerId, x: e.clientX, y: e.clientY, piece, start: { x: at.x, y: at.y }, before: copyBoard(this.state), moved: false };
        } else return;
        this.canvas.setPointerCapture(e.pointerId); this.canvas.focus({ preventScroll: true }); e.preventDefault();
        this.refresh(); this.render(); return;
      }
      const { id, hit } = touched;
      if (this.placingPin) {
        if (id !== this.state.selected) { this.status.textContent = 'Tap visible paper on the selected piece, or cancel pin placement.'; return; }
        const local = this.groups.get(id)!.worldToLocal(hit.point.clone());
        this.mutate(() => { this.selected()!.pin = { x: local.x, y: local.y }; this.placingPin = false; });
        this.status.textContent = 'Pin placed. It will stay with this piece.'; e.preventDefault(); return;
      }
      this.focusPaper(); this.state.selected = id;
      this.drag = { kind: 'paper', id: e.pointerId, x: e.clientX, y: e.clientY, item: id, before: copyBoard(this.state), moved: false };
      this.canvas.setPointerCapture(e.pointerId); this.canvas.focus({ preventScroll: true }); e.preventDefault();
      this.refresh(); this.render();
    });
    this.canvas.addEventListener('pointermove', e => {
      const d = this.drag; if (!d || e.pointerId !== d.id) return;
      if (Math.hypot(e.clientX-d.x, e.clientY-d.y) < 6 && !d.moved) return;
      d.moved = true;
      const r = this.canvas.getBoundingClientRect();
      if (d.kind === 'scenery') {
        this.writeScenery(d.piece, d.start.x + (e.clientX-d.x)/r.width*this.layout.width, d.start.y - (e.clientY-d.y)/r.height*this.layout.height);
        this.refresh(); this.render(); return;
      }
      if (d.kind === 'guide') {
        if (d.carry) this.applyDoll(d.guide, d.carry, (e.clientX-d.x)/r.width*this.layout.width, -(e.clientY-d.y)/r.height*this.layout.height);
        else this.writeGuide(d.guide, { ...d.start, x: d.start.x + (e.clientX-d.x)/r.width*this.layout.width,
          y: d.start.y - (e.clientY-d.y)/r.height*this.layout.height });
        this.refresh(); this.render(); return;
      }
      const before = d.before.items.find(i => i.id === d.item)!, item = this.selected()!;
      item.x = before.x + (e.clientX-d.x)/r.width*this.layout.width; item.y = before.y - (e.clientY-d.y)/r.height*this.layout.height;
      this.position(); this.constrain(item.id); this.render();
    });
    this.canvas.addEventListener('pointerup', e => { if (e.pointerId === this.drag?.id) this.finishDrag(true); });
    this.canvas.addEventListener('pointercancel', e => { if (e.pointerId === this.drag?.id) this.finishDrag(false); });
    this.canvas.addEventListener('lostpointercapture', () => this.finishDrag(false));
    this.canvas.addEventListener('keydown', e => {
      const d: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
      if (d[e.key] && !this.photoMode && !this.placingPin) {
        e.preventDefault(); if (this.movingGuide) this.nudgeGuide(...d[e.key]); else this.nudge(...d[e.key]);
      }
    });
    this.refresh();
  }

  /**
   * What a press at this point of the canvas (-1 to 1 across and up) would take
   * hold of: what shows there, so what you see is what you grab. Snow standing
   * in front of everything comes first; then paper, any exposed back of an open
   * coat, a doll's own card, and last the scenery behind them.
   */
  private pick(x: number, y: number):
    | { kind: 'paper'; id: string; hit: THREE.Intersection } | { kind: 'guide'; id: GuideId } | { kind: 'scenery'; id: string } | undefined {
    const ray = new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2(x, y), this.camera);
    const { x: boardX, y: boardY } = ray.ray.origin;
    const front = this.decor.frontSceneryAt(boardX, boardY); if (front && this.decor.sceneryInfo(front)) return { kind: 'scenery', id: front };
    this.arrangement.updateMatrixWorld(true);
    // An open coat has paper behind the card. Exposed backs can still be
    // picked up, but the neck and any undergarment get the first touch.
    const hit = ray.intersectObjects([...this.groups.values()], true).find(h => h.object instanceof THREE.Mesh) ?? this.decor.visibleBackAt(ray);
    if (hit) {
      let group = hit.object; while (group.parent && !group.userData.boardId) group = group.parent;
      return { kind: 'paper', id: group.userData.boardId as string, hit };
    }
    // No paper here. Card that shows is the figure herself: pick her up with what she is wearing.
    const doll = this.paperFigure ? this.decor.guideAt(boardX, boardY) : undefined;
    if (doll && this.decor.guideInfo(doll)) return { kind: 'guide', id: doll };
    // Neither paper nor doll: scenery behind them can be moved from wherever it shows.
    const piece = this.decor.sceneryAt(boardX, boardY);
    if (piece && this.decor.sceneryInfo(piece)) return { kind: 'scenery', id: piece };
  }

  private activeGuide(): GuideId {
    return this.state.appearance?.guide === 'one' ? 'one' : this.guideTarget.value === 'right' ? 'right' : 'left';
  }
  private get adjustingGuide() { return this.finish.open && this.guideAdjust.open && !this.guideAdjust.hidden; }
  private focusPaper() {
    // Closing the guide controls makes the outline's handoff explicit while
    // preserving every guide pose. Only Move guide changes canvas dragging.
    this.movingGuide = false; this.guideAdjust.open = false; this.sceneryPanel.open = false;
  }
  private writeGuide(id: GuideId, pose: GuideTransform) {
    const appearance = this.state.appearance; if (!appearance) return;
    appearance.guideTransforms = { ...appearance.guideTransforms, [id]: this.decor.constrainGuide(id, pose) };
  }
  /** A picker entry for a scenery piece. What the piece says is its description, so it is announced with its name. */
  private sceneryOption(name: string, value: string, kind: SceneryKind): HTMLOptionElement {
    const option = new Option(name, value), words = SCENERY_WORDS[kind];
    if (words) option.title = words;
    return option;
  }
  private chosenScenery() { return this.state.appearance?.scenery?.find(piece => piece.id === this.sceneryChosen); }
  private get adjustingScenery() { return this.finish.open && this.sceneryPanel.open && !!this.chosenScenery(); }
  /** Pin a scenery piece where the board allows. The stored place is always one it can stand at. */
  private writeScenery(id: string, x: number, y: number) {
    const piece = this.state.appearance?.scenery?.find(other => other.id === id); if (!piece) return;
    this.syncDecor(); Object.assign(piece, this.decor.constrainScenery(piece.kind, x, y));
  }
  private addScenery(kind: SceneryKind) {
    if (!this.state.appearance) return;
    const id = newBoardId();
    this.mutate(() => {
      const a = this.state.appearance!, count = a.scenery?.length ?? 0, { height } = this.layout;
      // The ground is where a doll's feet are when she has not been moved. A stall and a crate stand on it; flags hang near the top.
      let x = count * .12;
      let y = kind === 'bunting' ? height/2 - .5 : kind === 'ticket' ? height/2 - .9 : kind === 'stall' ? .4 : kind === 'twig' ? -.42 : kind === 'fish' ? -.6
        : kind === 'bare-tree' || kind === 'young-tree' || kind === 'doorway' ? -1.6 - SCENERY_SHAPES[kind].minY
        : kind === 'snowfield' || kind === 'garden-ground' ? -1.85 : kind === 'pavement' ? -2.1 : kind === 'paving' ? -1.65 : kind === 'flagstones' ? -1.32
        : FRONT_SCENERY.has(kind) ? -height/2 + .1 - SCENERY_SHAPES[kind].minY : -1.4;
      if (kind === 'proof-line') {
        x = 0;
        y = height / 2 - .43;
      } else if (kind === 'upper-proof' || kind === 'lower-proof') {
        const line = a.scenery?.find(p => p.kind === 'proof-line');
        x = (line?.x ?? 0) + (kind === 'upper-proof' ? -.5 : .5);
        // At either clip the cord sags .073; its pin is .368 above the sheet's centre.
        y = (line?.y ?? height / 2 - .43) - .441;
      }
      a.scenery = [...(a.scenery ?? []), { id, kind, x, y }];
      this.writeScenery(id, x, y);
    }, true);
    this.sceneryChosen = id; this.refresh(); this.render();
    this.status.textContent = `${SCENERY_NAMES[kind]} pinned ${FRONT_SCENERY.has(kind) ? 'in front of' : 'behind'} the dolls.${SCENERY_WORDS[kind] ? ` It reads: ${SCENERY_WORDS[kind]}` : ''} Drag it, or use the scenery arrows.`;
  }
  private get paperFigure() { const a = this.state.appearance; return !!a && a.guide !== 'none' && a.guideStyle === 'paper'; }
  private get carryHint() {
    return this.moveParts.value === 'doll' ? 'Her clothes and held pieces stay on the board.' : 'What she wears and holds comes with her.';
  }
  private look(id: GuideId): Required<FigureLook> {
    return { hair: 'bob', head: 0, left: PAPER_FIGURE_DEFAULT_ARM, right: PAPER_FIGURE_DEFAULT_ARM, ...this.state.appearance?.figures?.[id] };
  }
  private writeLook(id: GuideId, change: FigureLook) {
    const appearance = this.state.appearance; if (!appearance) return;
    appearance.figures = { ...appearance.figures, [id]: { ...appearance.figures?.[id], ...change } };
  }
  /** A doll with what she wears and holds (see `takenBy`), and how far the whole doll may travel before any part meets the board's edge. */
  private dollCarry(id: GuideId): DollCarry | undefined {
    if (!this.paperFigure || this.moveParts.value === 'doll') return;
    this.syncDecor();
    const info = this.decor.guideInfo(id), region = this.decor.guideRegion(id); if (!info || !region) return;
    const { width, height } = this.layout;
    const x: [number, number] = [-width/2 + MARGIN - region.min.x, width/2 - MARGIN - region.max.x];
    const y: [number, number] = [-height/2 + MARGIN - region.min.y, height/2 - MARGIN - region.max.y];
    const items: DollCarry['items'] = [];
    this.position();
    for (const { id: piece, box, held } of takenBy(this.decor, id, this.groups)) {
      const item = this.state.items.find(i => i.id === piece); if (!item) continue;
      items.push({ id: item.id, x: item.x, y: item.y, ...(held ? { held } : {}) });
      // Every part of the doll stays on the board, so she keeps her shape at the edges.
      const lx = -width/2 + MARGIN - box.min.x, hx = width/2 - MARGIN - box.max.x, ly = -height/2 + MARGIN - box.min.y, hy = height/2 - MARGIN - box.max.y;
      if (lx <= hx) { x[0] = Math.max(x[0], lx); x[1] = Math.min(x[1], hx); }
      if (ly <= hy) { y[0] = Math.max(y[0], ly); y[1] = Math.min(y[1], hy); }
    }
    const within = ([low, high]: [number, number], d: number) => Math.max(Math.min(low, 0), Math.min(Math.max(high, 0), d));
    return { start: { ...info.pose }, items, limit: (dx, dy) => [within(x, dx), within(y, dy)] };
  }
  /** What came with her, in a sentence. A piece in her hand is named, so a hand-over can be seen to have happened. */
  private carried(carry: DollCarry): string {
    const held = carry.items.filter(item => item.held), wearing = carry.items.length - held.length;
    const name = (id: string) => this.state.items.find(item => item.id === id)?.title.split(' · ')[0] ?? 'piece';
    const parts = [
      ...(wearing ? [`the ${wearing === 1 ? 'piece' : `${wearing} pieces`} she is wearing`] : []),
      ...(held.length === 1 ? [`the ${name(held[0].id)} in her hand`] : held.length ? [`the ${held.length} pieces in her hands`] : []),
    ];
    return parts.length ? `She moved with ${parts.join(' and ')}. Undo puts ${carry.items.length === 1 ? 'it' : 'them all'} back.` : 'She moved. Nothing is pinned on her yet.';
  }
  /** Move the figure and what she wears by one shared amount. Returns the amount the board allowed. */
  private applyDoll(id: GuideId, carry: DollCarry, dx: number, dy: number): [number, number] {
    const [mx, my] = carry.limit(dx, dy);
    this.writeGuide(id, { ...carry.start, x: carry.start.x + mx, y: carry.start.y + my });
    for (const worn of carry.items) {
      const item = this.state.items.find(i => i.id === worn.id); if (item) { item.x = worn.x + mx; item.y = worn.y + my; }
    }
    this.position();
    return [mx, my];
  }
  private nudgeGuide(x: number, y: number) {
    const id = this.activeGuide(), info = this.decor.guideInfo(id); if (!info) return;
    this.mutate(() => {
      const carry = this.dollCarry(id);
      if (carry) this.applyDoll(id, carry, x*.08, y*.08);
      else this.writeGuide(id, { ...info.pose, x: info.pose.x + x*.08, y: info.pose.y + y*.08 });
    }, true);
  }
  private finishGuideSize() {
    if (!this.guideBefore) return;
    this.checkpoint(this.guideBefore); this.guideBefore = undefined; this.persist(); this.refresh();
  }
  private changeAppearance<K extends keyof BoardAppearance>(key: K, value: BoardAppearance[K]) {
    this.mutate(() => { this.state.appearance = { ...(this.state.appearance ?? defaultAppearance()), [key]: value }; this.placingPin = false; });
  }
  private setPhotoMode(enabled: boolean) {
    if (enabled) this.cancelSceneLoad();
    this.finishDrag(true); this.finishTilt(); this.finishGuideSize(); this.placingPin = false; this.movingGuide = false; this.photoMode = enabled;
    this.dialog.classList.toggle('board-photograph', enabled);
    this.canvas.tabIndex = enabled ? -1 : 0;
    this.refresh(); this.render();
    if (this.dialog.open) (enabled ? this.photoSave : this.photo).focus({ preventScroll: true });
  }
  private syncDecor(photograph = this.photoMode) {
    this.decor.sync(this.state, this.groups, this.layout.width, this.layout.height, photograph);
  }
  private label(text: string, control: HTMLElement, name: string) {
    const label = document.createElement('label'); label.textContent = text; control.setAttribute('aria-label', name); label.append(control); return label;
  }
  private button(label: string, action: () => void) {
    const b = document.createElement('button'); b.className = 'btn btn-quiet'; b.textContent = label;
    b.onclick = () => { if (!this.exporting) action(); }; return b;
  }
  private selectedButton(label: string, action: () => void) { const b = this.button(label, () => { this.focusPaper(); action(); }); this.selectedTools.push(b); return b; }
  private selected() { return this.state.items.find(i => i.id === this.state.selected); }
  /** An example link can preselect a size for its own garment in this tab.
   * refreshSize validates this preference against the available square choices. */
  rememberStartingSquare(key: string, sideCm: number) {
    this.chosenSizes.set(key, sideCm);
  }
  private captureSize(): PaperSizeSource | undefined {
    const source = this.handlers.sources()[Number(this.source.value)];
    if (!source || this.source.value === '') return;
    return source.paperSize ?? { key: source.title, referenceCm: REFERENCE_SQUARE_CM, recommendedCm: REFERENCE_SQUARE_CM };
  }
  private refreshSize() {
    const source = this.captureSize(); this.size.replaceChildren(); this.size.disabled = !source;
    if (!source) { this.sizeNote.textContent = 'Finish a piece to choose its starting square.'; return; }
    const choices = squareChoices(source), chosen = this.chosenSizes.get(source.key);
    const selected = chosen !== undefined && choices.includes(chosen) ? chosen : source.recommendedCm;
    for (const side of choices) this.size.add(new Option(`${side} cm square${side === source.recommendedCm ? ' · suggested' : ''}`, String(side)));
    this.size.value = String(selected);
    this.sizeNote.textContent = `${source.companionCm?.length ? `New capture: ${describePaperSize(startingPaperSize(source, selected))}. ` : ''}Workshop is a close-up; this square size applies to the next capture. Printed features stay aligned. For a piece already pinned, choose it under Selected.`;
  }
  /** Put a prepared scene on the board as one change. It is read under the saved board's own rules, and its pieces get ids of their own. */
  private async openScene(scene: Scene) {
    if (this.exporting) return;
    const request = ++this.sceneRequest;
    this.sceneLoading = true; this.sceneWaiting = undefined;
    this.status.textContent = `Opening ${scene.title}…`;
    this.refresh();
    try {
      const raw = await scene.board();
      if (request !== this.sceneRequest || !this.dialog.open) return;
      // A slow download must not replace work started while it was loading,
      // including an unfinished drag or slider change that is not saved yet.
      if (this.drag?.moved || this.tiltBefore || this.guideBefore) {
        this.cancelSceneLoad();
        this.status.textContent = 'Scene opening cancelled. Your board changes are kept.';
        return;
      }
      const next = this.store.parse(raw);
      next.items = next.items.map(item => ({ ...item, id: newBoardId() })); next.selected = null;
      matchScenePairs(next);
      if (next.appearance?.scenery) next.appearance.scenery = next.appearance.scenery.map(piece => ({ ...piece, id: newBoardId() }));
      const replaced = isArrangement(this.state);
      this.sceneLoading = false;
      this.focusPaper(); this.moveParts.value = 'outfit'; this.mutate(() => { this.state = next; });
      this.status.textContent = `${scene.title} is open. ${scene.story} ${scene.hint}`
        + (replaced ? ' Undo brings your board back.' : '');
    } catch {
      if (request === this.sceneRequest) this.status.textContent = 'This scene could not be opened. Your board is unchanged.';
    } finally {
      if (request === this.sceneRequest) { this.sceneLoading = false; this.sceneWaiting = undefined; this.refresh(); }
    }
  }
  private cancelSceneLoad() {
    if (!this.sceneLoading) return;
    ++this.sceneRequest; this.sceneLoading = false; this.refresh();
  }
  private checkpoint(before: BoardState) { this.history.push(before); if (this.history.length > 20) this.history.shift(); }
  private mutate(action: () => void, keepGuideMode = false) {
    if (this.exporting) return;
    this.placingPin = false; if (!keepGuideMode) this.movingGuide = false;
    this.finishDrag(false); this.finishTilt(); this.finishGuideSize(); this.checkpoint(copyBoard(this.state)); action();
    this.reconcile(); this.persist(); this.refresh(); this.render();
  }
  private persist() {
    if (this.sceneLoading) {
      this.cancelSceneLoad();
      this.status.textContent = 'Scene opening cancelled. Your board changes are kept.';
    }
    try { this.store.save(this.state); this.unsaved = false; this.saveWarning = ''; }
    catch (e) { this.unsaved = true; this.saveWarning = `Board changes are only in this tab. ${e instanceof Error ? e.message : 'Storage is unavailable.'} Keep this tab open; retry saving or save a PNG.`; }
  }
  private finishTilt() {
    if (!this.tiltBefore) return;
    this.checkpoint(this.tiltBefore); this.tiltBefore = undefined; this.persist(); this.refresh();
  }
  private finishDrag(commit: boolean) {
    const d = this.drag; if (!d) return; this.drag = undefined;
    if (this.canvas.hasPointerCapture(d.id)) this.canvas.releasePointerCapture(d.id);
    if (d.moved && commit) { this.checkpoint(d.before); this.persist(); }
    else if (d.moved) this.state = d.before;
    this.position(); this.refresh(); this.render();
    if (d.kind === 'scenery' && d.moved && commit) this.status.textContent = 'Scenery pinned. It stays here when the dolls move.';
    if (d.kind === 'guide' && this.paperFigure && d.moved && commit) {
      this.status.textContent = d.carry ? this.carried(d.carry) : 'Doll moved. Her outfit stayed in place.';
    }
  }
  private nudge(x: number, y: number) {
    if (!this.selected()) return;
    this.focusPaper();
    this.mutate(() => { const i = this.selected()!; i.x += x*.08; i.y += y*.08; this.position(); this.constrain(i.id); });
  }
  private layer(delta: number) {
    const index = this.state.items.findIndex(i => i.id === this.state.selected), next = index + delta;
    if (index < 0 || next < 0 || next >= this.state.items.length) return;
    this.mutate(() => { const [item] = this.state.items.splice(index, 1); this.state.items.splice(next, 0, item); });
  }
  private pin() {
    const source = this.handlers.sources()[Number(this.source.value)];
    if (!source || this.state.items.length >= MAX_PIECES) return;
    this.focusPaper();
    try {
      const sizing = this.captureSize()!, side = Number(this.size.value);
      if (!squareChoices(sizing).includes(side)) throw new Error('Choose a starting square');
      const snapshot = capture(source.objects, source.angle, side / sizing.referenceCm);
      const paperSize = startingPaperSize(sizing, side);
      this.mutate(() => {
        const id = newBoardId(), offset = this.state.items.length * .16;
        this.state.items.push({ id, title: source.title, snapshot, paperSize, ...(source.foldRecipe ? { foldRecipe: source.foldRecipe } : {}), x: offset, y: -offset, tilt: 0 }); this.state.selected = id;
      });
      this.constrain(this.state.selected!); this.persist(); this.refresh(); this.render();
      this.status.textContent = 'Piece pinned. Return to folding to make another; this capture will stay as it is.';
    } catch { this.status.textContent = 'This piece could not be pinned. Your existing board is unchanged.'; }
  }
  /** Old scene pieces have random ids. Match the authored fold by geometry,
   * which is unchanged by a board move, a new paper size or a different pin. */
  private async recoverScenePatterns() {
    const candidates = this.state.items.filter(item => !item.foldRecipe && item.paperSize && !item.paperSize.companionCm?.length);
    if (!candidates.length) return;
    try {
      const originals = (await Promise.all(SCENES.map(scene => scene.board().then(raw => this.store.parse(raw).items)))).flat();
      for (const item of candidates) {
        const geometry = JSON.stringify(item.snapshot.geometries);
        const original = originals.find(other => other.foldRecipe && other.title === item.title
          && other.snapshot.parts.length === item.snapshot.parts.length && JSON.stringify(other.snapshot.geometries) === geometry);
        const recipe = original?.foldRecipe;
        if (recipe) item.foldRecipe = recipe;
      }
      if (this.dialog.open) this.refresh();
    } catch { /* Frozen pieces remain usable if the authored scene cannot be loaded. */ }
  }
  hasArrangement(): boolean { return isArrangement(this.state); }

  chooseScene(scene: Scene): void {
    this.cancelSceneLoad();
    this.open();
    if (!isArrangement(this.state)) { void this.openScene(scene); return; }
    this.sceneWaiting = scene;
    this.sceneList.open = true;
    this.refresh();
    const replace = this.sceneAsk.querySelector('button');
    replace?.focus();
    this.sceneAsk.scrollIntoView({ block: 'nearest' });
  }

  open(): void {
    if (this.dialog.open) return;
    this.init(); this.reconcile(); this.setBackground();
    void this.recoverScenePatterns();
    this.source.replaceChildren();
    this.handlers.sources().forEach((s, i) => this.source.add(new Option(s.title, String(i))));
    if (!this.source.length) this.source.add(new Option('Finish a piece to pin it', ''));
    this.refreshSize();
    this.status.textContent = ''; this.refresh(); this.dialog.showModal();
    this.title.focus({ preventScroll: true }); this.dialog.scrollTop = 0; this.render();
  }
  private refresh() {
    this.sceneAskTitle.textContent = this.sceneWaiting ? `Open ${this.sceneWaiting.title}?` : '';
    this.sceneAsk.hidden = !this.sceneWaiting; this.sceneButtons.forEach(button => button.disabled = this.exporting || this.sceneLoading);
    // One entry at a time: on the board while it is fresh, in the tools once something is arranged.
    const arranged = isArrangement(this.state);
    this.welcome.hidden = arranged || this.photoMode; this.sceneList.hidden = !arranged;
    const scenery = this.state.appearance?.scenery ?? [];
    if (!scenery.some(piece => piece.id === this.sceneryChosen)) this.sceneryChosen = scenery.at(-1)?.id;
    const counts = new Map<SceneryKind, number>();
    this.sceneryPick.replaceChildren(...(scenery.length ? scenery.map(piece => {
      const n = (counts.get(piece.kind) ?? 0) + 1; counts.set(piece.kind, n);
      return this.sceneryOption(scenery.filter(other => other.kind === piece.kind).length > 1 ? `${SCENERY_NAMES[piece.kind]} ${n}` : SCENERY_NAMES[piece.kind], piece.id, piece.kind);
    }) : [new Option('No scenery yet', '')]));
    this.sceneryPick.value = this.sceneryChosen ?? ''; this.sceneryPick.disabled = !scenery.length;
    this.sceneryAdd.value = ''; this.sceneryAdd.disabled = !this.state.appearance || scenery.length >= MAX_SCENERY;
    this.sceneryTools.forEach(button => button.disabled = !scenery.length);
    const chosen = this.chosenScenery(), reads = chosen && SCENERY_WORDS[chosen.kind];
    this.sceneryWords.textContent = reads ? `${SCENERY_NAMES[chosen.kind]} reads: ${reads}` : ''; this.sceneryWords.hidden = !reads;
    const said = (pieces: typeof scenery) => pieces.map(piece => SCENERY_WORDS[piece.kind]
      ? `${SCENERY_NAMES[piece.kind]}, which reads “${SCENERY_WORDS[piece.kind]}”` : `${SCENERY_NAMES[piece.kind]}.`).join(' ');
    const behind = scenery.filter(piece => !FRONT_SCENERY.has(piece.kind)), before = scenery.filter(piece => FRONT_SCENERY.has(piece.kind));
    this.boardDescribed.textContent = [behind.length ? `Pinned behind the dolls: ${said(behind)}` : '', before.length ? `In front of them: ${said(before)}` : ''].filter(Boolean).join(' ');
    if (scenery.length) this.canvas.setAttribute('aria-describedby', this.boardDescribed.id); else this.canvas.removeAttribute('aria-describedby');
    this.title.textContent = `Your pinboard · ${this.state.items.length}/${MAX_PIECES}`;
    this.format.value = this.state.format ?? 'standard';
    this.note.textContent = `${this.state.format === 'roomy' ? 'Roomy gives more arranging space; pieces appear smaller in the overview. ' : ''}PNG · ${this.layout.exportWidth} × ${this.layout.exportHeight}. Board saves on this device. Undo keeps the last 20 changes in this tab.`;
    this.launcher.textContent = `View board (${this.state.items.length}/${MAX_PIECES})${this.unsaved ? ' · unsaved' : ''}`;
    this.pieces.replaceChildren();
    for (const [i, item] of this.state.items.entries()) this.pieces.add(new Option(`${i+1}. ${item.title}`, item.id));
    if (!this.state.items.length) this.pieces.add(new Option('No pinned pieces yet', ''));
    this.pieces.value = this.state.selected ?? '';
    const saved = this.selected();
    const partner = pairCandidate(this.state, saved);
    this.matchPairLabel.hidden = this.pairNote.hidden = !partner;
    this.matchPairInput.checked = !!saved?.pair?.matched && !!partner?.pair?.matched;
    this.pairNote.textContent = partner ? `With ${partner.title}. Matches paper, print placement and size. Move and tilt each piece separately.` : '';
    const pattern = saved?.foldRecipe;
    this.refold.hidden = this.myPapers.hidden = !pattern;
    if (pattern) this.refold.textContent = `Refold this ${refoldName(pattern.design)}`;
    const umbrella = this.chosenUmbrella();
    this.umbrellaToggle.hidden = !umbrella;
    this.umbrellaToggle.textContent = umbrella?.foldRecipe?.umbrella === 'closed' ? 'Open umbrella' : 'Close umbrella';
    this.savedSize.textContent = saved ? saved.paperSize ? `Pinned with ${describePaperSize(saved.paperSize)}.` : 'Earlier capture: kept at its saved size; starting square was not recorded.' : '';
    this.fitPaperForm.hidden = !saved?.paperSize || !!saved.paperSize.companionCm?.length;
    if (saved?.paperSize) this.fittedSquare.value = String(saved.paperSize.sideCm);
    this.pieces.disabled = !this.state.items.length; this.tilt.disabled = !this.selected();
    this.tilt.min = String(-pieceTiltLimit(pattern?.design)); this.tilt.max = String(pieceTiltLimit(pattern?.design));
    this.tilt.value = String(this.selected()?.tilt ?? 0); this.background.value = this.state.background;
    this.selectedTools.forEach(b => b.disabled = !this.selected());
    this.undo.disabled = !this.history.length; this.download.disabled = !this.state.items.length;
    this.photo.disabled = this.photoSave.disabled = !this.state.items.length;
    const appearance = this.state.appearance;
    this.surface.value = visibleSurface(appearance); this.pinStyle.value = appearance?.pins ?? 'none';
    this.guide.value = appearance?.guide ?? 'none'; this.lighting.value = appearance?.lighting ?? 'original';
    this.pinStyle.disabled = this.guide.disabled = this.lighting.disabled = !appearance;
    this.guideInPhoto.checked = appearance?.guideInPhoto ?? false; this.guideInPhoto.disabled = !appearance || appearance.guide === 'none';
    const paperFigure = this.paperFigure;
    this.guideStyle.value = appearance?.guideStyle === 'paper' ? 'paper' : 'outline';
    this.guideStyle.disabled = !appearance || appearance.guide === 'none';
    this.background.disabled = this.surface.value !== 'original';
    this.background.closest('label')!.hidden = this.background.disabled;
    this.placePin.disabled = this.resetPin.disabled = !this.selected() || !appearance || appearance.pins === 'none';
    this.placePin.textContent = this.placingPin ? 'Cancel pin placement' : 'Place pin';
    this.canvas.classList.toggle('placing-pin', this.placingPin);
    this.syncDecor();
    const guideId = this.activeGuide(), info = this.decor.guideInfo(guideId);
    const outer = this.decor.wornPanels.outerLayer(this.state.selected);
    this.tryLayer.hidden = !paperFigure || appearance?.guide !== 'one' || !outer;
    if (outer) this.tryLayer.textContent = `Try the ${outer.cut === 'swing' ? 'coat' : outer.cut} on`;
    this.guideAdjust.hidden = !info;
    const ids: GuideId[] = appearance?.guide === 'one' ? ['one'] : ['left', 'right'];
    this.guideTarget.replaceChildren(...ids.map(id => new Option(paperFigure ? (id === 'one' ? 'Doll' : id === 'left' ? 'Doll 1' : 'Doll 2')
      : id === 'one' ? 'Figure guide' : id === 'left' ? 'Guide 1' : 'Guide 2', id)));
    this.moveParts.closest('label')!.hidden = !paperFigure;
    this.guideTarget.value = guideId; this.guideTarget.disabled = ids.length === 1;
    this.guideSize.disabled = this.guideEdit.disabled = !info;
    this.guideTools.forEach(b => b.disabled = !info);
    if (!info) this.movingGuide = false;
    this.guideEdit.textContent = paperFigure ? (this.movingGuide ? 'Done moving doll' : 'Move doll') : this.movingGuide ? 'Done moving guide' : 'Move guide';
    for (const [node, guide, doll] of this.guideWords) node.textContent = paperFigure ? doll : guide;
    this.guideEdit.setAttribute('aria-pressed', String(this.movingGuide));
    const guideName = paperFigure ? (guideId === 'one' ? 'the doll' : guideId === 'left' ? 'Doll 1' : 'Doll 2')
      : guideId === 'one' ? 'the figure guide' : guideId === 'left' ? 'Guide 1' : 'Guide 2';
    this.guideHint.textContent = paperFigure
      ? this.movingGuide ? `Drag anywhere on the board to move ${guideName}. ${this.carryHint}`
        : `The outline marks ${guideName}. Drag her by her head, a hand or a foot, or use Move doll. ${this.carryHint}`
      : this.movingGuide ? `Drag anywhere on the board to move ${guideName}. Clothes stay in place.`
        : `The outline marks ${guideName}. Use Size or the guide arrows; Move guide enables dragging.`;
    this.caption.textContent = this.movingGuide ? this.guideHint.textContent : this.placingPin
      ? 'Tap visible paper on the selected piece to place its pin.'
      : this.adjustingGuide ? `${this.guideHint.textContent} Select paper to return to arranging it.`
        : paperFigure && info ? `Select paper to move it. Drag a doll by her head, a hand or a foot. ${this.carryHint} The outline stays out of the PNG.`
          : 'Select paper to move it. The outline marks your selection and stays out of the PNG.';
    this.canvas.classList.toggle('moving-guide', this.movingGuide);
    this.canvas.setAttribute('aria-label', this.movingGuide
      ? paperFigure ? `Move selected paper doll. Drag anywhere on this board, or use arrow keys. ${this.carryHint}`
        : 'Move selected figure guide. Drag anywhere on this board, or use arrow keys. Clothes stay in place.'
      : this.adjustingGuide ? `Pinboard front view. The outline marks ${guideName}. Use the guide controls to adjust it. Select paper to return to arranging; arrow keys move the selected paper.`
        : paperFigure && info ? `Pinboard front view. Select and drag paper. Drag a paper doll by her head, a hand or a foot. ${this.carryHint} Arrow keys move the selected piece.`
          : 'Pinboard front view. Select and drag paper. Empty space does not pan. Arrow keys move the selected piece.');
    this.figureTools.hidden = !paperFigure || !info;
    const look = this.look(guideId);
    this.hair.value = look.hair; this.headTilt.value = String(look.head); this.armLeft.value = String(look.left); this.armRight.value = String(look.right);
    this.hair.disabled = this.headTilt.disabled = this.armLeft.disabled = this.armRight.disabled = !paperFigure || !info;
    this.headTilt.setAttribute('aria-valuetext', `${look.head} degrees`);
    this.armLeft.setAttribute('aria-valuetext', `${look.left} degrees`); this.armRight.setAttribute('aria-valuetext', `${look.right} degrees`);
    this.guideSize.max = String(Math.round((info?.maxScale ?? 1.5)*100));
    this.guideSize.value = String(Math.round((info?.pose.scale ?? 1)*100));
    this.guideSize.setAttribute('aria-valuetext', `${this.guideSize.value} percent`);
    this.guideSizeValue.textContent = `${this.guideSize.value}% · ${paperFigure ? 'Clothes keep their paper size.' : 'guide only'}`;
    this.add.disabled = this.state.items.length >= MAX_PIECES || !this.source.length || this.source.value === '';
    this.size.disabled = !this.source.length || this.source.value === '';
    this.add.textContent = this.state.items.length >= MAX_PIECES ? `Board full · ${MAX_PIECES} pieces` : 'Pin current piece';
    this.storageStatus.textContent = this.saveWarning || 'Board saved on this device.';
    this.retry.hidden = !this.unsaved;
    if (this.unsaved && this.dialog.open) this.storageStatus.scrollIntoView({ block: 'nearest' });
  }
  private changeFormat(format: BoardFormat) {
    this.finishDrag(false); this.finishTilt(); this.finishGuideSize();
    if (format === (this.state.format ?? 'standard')) return;
    const { width, height } = BOARD_FORMATS[format];
    this.position();
    const fits = [...this.groups.values()].every(group => {
      const b = new THREE.Box3().setFromObject(group, true);
      return b.min.x >= -width/2 + MARGIN - 1e-6 && b.max.x <= width/2 - MARGIN + 1e-6
        && b.min.y >= -height/2 + MARGIN - 1e-6 && b.max.y <= height/2 - MARGIN + 1e-6;
    });
    if (!fits) {
      this.format.value = this.state.format ?? 'standard';
      this.status.textContent = 'Move the outer pieces closer to the centre before choosing Standard. Your arrangement has stayed in place.';
      this.status.scrollIntoView({ block: 'nearest' }); return;
    }
    this.mutate(() => {
      if (format === 'standard') delete this.state.format;
      else this.state.format = format;
    });
    this.status.textContent = format === 'roomy'
      ? 'More space around your pieces. Their paper sizes and positions are unchanged.'
      : 'Standard board restored. Your pieces have stayed in place.';
  }
  private applyLayout() {
    const { width, height } = this.layout;
    this.camera.left = -width/2; this.camera.right = width/2;
    this.camera.top = height/2; this.camera.bottom = -height/2; this.camera.updateProjectionMatrix();
    this.dialog.style.setProperty('--board-aspect', String(width/height));
    if (this.backing && (this.backing.geometry.parameters.width !== width || this.backing.geometry.parameters.height !== height)) {
      this.backing.geometry.dispose(); this.backing.geometry = new THREE.PlaneGeometry(width, height);
    }
  }

  private reconcile() {
    this.applyLayout();
    for (const [id, group] of this.groups) if (!this.state.items.some(i => i.id === id && i.snapshot === group.userData.snapshot)) {
      this.decor.forgetPiece(id); group.userData.dispose(); group.removeFromParent(); this.groups.delete(id);
    }
    for (const item of this.state.items) if (!this.groups.has(item.id)) {
      const group = restore(item.snapshot); group.userData.boardId = item.id; group.userData.snapshot = item.snapshot; this.groups.set(item.id, group); this.arrangement.add(group);
      group.userData.handheld = item.foldRecipe?.design === 'umbrella';
    }
    this.position(); this.setBackground(); this.renderer?.renderLists.dispose();
  }
  private position() {
    const placed: { box: THREE.Box3; top: number }[] = [];
    for (const item of this.state.items) {
      const g = this.groups.get(item.id); if (!g) continue;
      g.position.set(item.x, item.y, 0); g.rotation.z = -item.tilt * Math.PI / 180; g.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(g, true);
      // Conservative XY bounding-box overlap, including attached accessories.
      // Separate pieces rest on the board; overlapping later pieces clear the
      // entire earlier capture. Decorative pins and guides are outside groups.
      let base = -.10;
      for (const p of placed) if (p.box.min.x < box.max.x && box.min.x < p.box.max.x && p.box.min.y < box.max.y && box.min.y < p.box.max.y) base = Math.max(base, p.top + .025);
      g.position.z = base - box.min.z;
      placed.push({ box, top: base + box.max.z - box.min.z });
      g.updateMatrixWorld(true);
    }
  }
  private fitOuterLayer() {
    const pair = this.decor.wornPanels.outerLayer(this.state.selected), doll = this.decor.guideInfo('one');
    const garment = this.state.items.find(item => item.id === pair?.garment.userData.boardId);
    if (!this.paperFigure || !doll || !pair || !garment) return;
    const neckY = doll.pose.y + PAPER_FIGURE_NECK.y * doll.baseScale * doll.pose.scale;
    const fit = pair.uprightPosition(doll.pose.x, neckY);
    this.focusPaper();
    this.mutate(() => {
      Object.assign(garment, fit, { tilt: 0 });
      this.state.items = this.state.items.filter(item => item !== garment);
      this.state.items.push(garment);
      this.state.selected = garment.id;
      this.position();
      this.constrain(garment.id);
    });
    this.status.textContent = pair.back.visible
      ? `The ${pair.cut === 'swing' ? 'coat' : pair.cut} is on. Pick it up by a front panel, or use Undo to put it back.`
      : 'The board edge limits the fit. Move the doll toward the centre and try again.';
  }

  private chosenUmbrella() {
    const umbrellas = this.state.items.filter(item => item.foldRecipe?.design === 'umbrella');
    return umbrellas.find(item => item.id === this.state.selected) ?? (umbrellas.length === 1 ? umbrellas[0] : undefined);
  }

  private replacementFits(item: BoardItem, snapshot: BoardItem['snapshot'], shift: THREE.Vector3) {
    const preview = restore(snapshot);
    preview.position.set(item.x + shift.x, item.y + shift.y, 0);
    preview.rotation.z = -item.tilt * Math.PI / 180; preview.updateMatrixWorld(true);
    const correction = this.boardCorrection(new THREE.Box3().setFromObject(preview, true));
    preview.userData.dispose();
    return Math.abs(correction.x) + Math.abs(correction.y) <= .001;
  }

  private toggleUmbrella() {
    const item = this.chosenUmbrella(), grip = item && umbrellaGrip(item);
    const paper = item?.snapshot.materials.find(material => material.paper?.side === 'front')?.paper;
    if (!item?.paperSize || !item.foldRecipe || !grip || !paper) return;
    const state = item.foldRecipe.umbrella === 'closed' ? 'open' : 'closed';
    const folded = captureUmbrella(paper, item.paperSize.sideCm, state);
    const shift = new THREE.Vector3(grip.x - folded.grip.x, grip.y - folded.grip.y, 0)
      .applyAxisAngle(new THREE.Vector3(0, 0, 1), -item.tilt * Math.PI / 180);
    if (!this.replacementFits(item, folded.snapshot, shift)) {
      this.status.textContent = `Move the umbrella farther from the board edge to ${state === 'open' ? 'open' : 'close'} it here.`;
      return;
    }
    this.focusPaper();
    this.mutate(() => {
      item.snapshot = folded.snapshot; item.foldRecipe = { ...item.foldRecipe!, umbrella: state };
      item.x += shift.x; item.y += shift.y;
      if (item.pin) item.pin = { x: item.pin.x - grip.x + folded.grip.x, y: item.pin.y - grip.y + folded.grip.y };
      this.state.selected = item.id;
    });
    this.status.textContent = state === 'open' ? 'The umbrella is open. Its handle stays in the same place.' : 'The umbrella is folded for carrying. Undo opens it again.';
  }

  private resizeSelectedSquare() {
    const item = this.selected(), size = item?.paperSize;
    const side = this.fittedSquare.valueAsNumber;
    if (!item || !size || size.companionCm?.length || !Number.isFinite(side) || side < 1 || side > 30 || side === size.sideCm) return;
    const partner = matchedPartner(this.state, item);
    if (partner) {
      const snapshot = resizeSnapshot(item.snapshot, side / size.sideCm);
      if (!snapshot) return;
      const resized = { ...item, snapshot, paperSize: { sideCm: side }, ...(item.pin ? { pin: { x: item.pin.x * side / size.sideCm, y: item.pin.y * side / size.sideCm } } : {}) };
      const other = matchPair(resized, partner);
      if (!other || (resized.pin && Math.max(Math.abs(resized.pin.x), Math.abs(resized.pin.y)) > 8)
        || !this.replacementFits(item, snapshot, new THREE.Vector3()) || !this.replacementFits(partner, other.snapshot, new THREE.Vector3())) {
        this.status.textContent = 'The matching size needs more room. Move the pieces away from the edge first.'; return;
      }
      this.mutate(() => { Object.assign(item, resized); Object.assign(partner, other); });
      this.status.textContent = `Both pieces fitted from ${side} cm squares. Undo restores both.`;
      return;
    }
    const group = this.groups.get(item.id);
    if (!group) return;
    const ratio = side / size.sideCm, snapshot = resizeSnapshot(item.snapshot, ratio);
    if (!snapshot || (item.pin && Math.max(Math.abs(item.pin.x * ratio), Math.abs(item.pin.y * ratio)) > 8)) {
      this.status.textContent = 'Choose a closer paper size for this piece.';
      return;
    }
    group.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(group, true);
    // A placed pin holds its spot. Otherwise preserve the top of the piece so
    // a skirt still meets its waistband or a top still meets the shoulders.
    const anchor = item.pin ? group.localToWorld(new THREE.Vector3(item.pin.x, item.pin.y, 0))
      : new THREE.Vector3(item.x, box.max.y, 0);
    const aboutAnchor = (point: THREE.Vector3) => point.sub(anchor).multiplyScalar(ratio).add(anchor);
    aboutAnchor(box.min); aboutAnchor(box.max);
    const move = this.boardCorrection(box);
    this.mutate(() => {
      item.x = anchor.x + (item.x - anchor.x) * ratio + move.x;
      item.y = anchor.y + (item.y - anchor.y) * ratio + move.y;
      if (item.pin) item.pin = { x: item.pin.x * ratio, y: item.pin.y * ratio };
      item.paperSize = { sideCm: side };
      item.snapshot = snapshot;
    });
    this.status.textContent = `Fitted ${item.title} from a ${side} cm square. Undo restores its previous size.`;
  }
  private boardCorrection(box: THREE.Box3) {
    const clamp = (lo: number, hi: number, extent: number) => hi-lo > 2*(extent-MARGIN) ? -(lo+hi)/2 : Math.max(-extent+MARGIN-lo, Math.min(extent-MARGIN-hi, 0));
    return { x: clamp(box.min.x, box.max.x, this.layout.width/2), y: clamp(box.min.y, box.max.y, this.layout.height/2) };
  }
  private constrain(id: string) {
    const item = this.state.items.find(i => i.id === id), group = this.groups.get(id); if (!item || !group) return;
    group.updateMatrixWorld(true);
    const move = this.boardCorrection(new THREE.Box3().setFromObject(group, true));
    item.x += move.x; item.y += move.y; this.position();
  }
  private render() {
    if (!this.renderer || !this.dialog.open || this.exporting) return;
    this.syncDecor();
    const doll = this.paperFigure && this.drag?.kind === 'guide' ? this.drag : undefined;
    const scenery = this.drag?.kind === 'scenery' ? this.drag.piece : !this.drag && !this.adjustingGuide && this.adjustingScenery ? this.sceneryChosen : undefined;
    const group = doll ? this.decor.guideInfo(doll.guide)?.object
      : scenery ? this.decor.sceneryInfo(scenery)?.object
      : this.adjustingGuide ? this.decor.guideInfo(this.activeGuide())?.object : this.state.selected && this.groups.get(this.state.selected);
    this.selection.visible = !!group && !this.photoMode && !this.placingPin;
    if (group) {
      this.selection.box.setFromObject(group, true);
      // While she is carried, the outline takes in everything that travels with her.
      if (doll?.carry) for (const worn of doll.carry.items) { const paper = this.groups.get(worn.id); if (paper) this.selection.box.expandByObject(paper, true); }
      this.selection.updateMatrixWorld(true);
    }
    const w = Math.max(1, Math.round(this.canvas.clientWidth * Math.min(devicePixelRatio, 2)));
    this.renderer.setSize(w, Math.round(w*this.layout.height/this.layout.width), false); this.renderer.render(this.scene, this.camera);
  }

  private init() {
    if (this.renderer) return;
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, preserveDrawingBuffer: true });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NeutralToneMapping; this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.camera.position.set(0, 0, 8);
    this.scene.add(this.fillLight);
    const key = this.keyLight; key.position.set(-2.6, 5.2, 5);
    key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.camera.near = .1; key.shadow.camera.far = 15;
    key.shadow.bias = -.0002; key.shadow.normalBias = .004;
    this.scene.add(key, this.arrangement, this.decor.root);
    this.backing = new THREE.Mesh(new THREE.PlaneGeometry(this.layout.width, this.layout.height), new THREE.MeshStandardMaterial({ roughness: 1 }));
    this.backing.position.z = -.15; this.backing.receiveShadow = true; this.scene.add(this.backing);
    this.setBackground();
  }
  private setBackground() {
    if (!this.backing) return;
    const a = this.state.appearance, light = a?.lighting;
    this.keyLight.position.set(...(light ? [-1, 1.4, 12] : [-2.6, 5.2, 5]) as [number, number, number]);
    this.keyLight.intensity = light === 'clear' ? 2 : light ? 1.6 : 2.1;
    this.keyLight.color.set(light === 'warm' ? '#ffe0b4' : light ? '#fff9ef' : '#fff3e2');
    this.fillLight.intensity = light === 'clear' ? 1.3 : light ? 1.65 : 1.25;
    this.fillLight.color.set(light === 'warm' ? '#fff1da' : '#fff6ea');
    this.keyLight.shadow.camera.far = light ? 30 : 15; this.keyLight.shadow.camera.updateProjectionMatrix();
    const surface = visibleSurface(a);
    const signature = `${surface}:${this.state.background}:${this.layout.width}:${this.layout.height}`;
    if (this.surfaceKey === signature) return;
    this.surfaceKey = signature;
    if (surface !== 'original' && surface !== 'linen') {
      this.backing.material.map?.dispose();
      this.backing.material.map = createCorkTexture(surface, this.layout.width, this.layout.height);
      this.backing.material.needsUpdate = true; return;
    }
    const c = document.createElement('canvas'); c.width = c.height = 256; const ctx = c.getContext('2d')!;
    ctx.fillStyle = BACKGROUNDS[surface === 'original' ? this.state.background : 'Linen']; ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 256; i += 3) {
      ctx.fillStyle = '#ffffff09'; ctx.fillRect(0, i, 256, 1);
      ctx.fillStyle = '#29231d0c'; ctx.fillRect(i, 0, 1, 256);
    }
    const texture = new THREE.CanvasTexture(c); texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping; texture.repeat.set(4, 4*this.layout.height/this.layout.width);
    this.backing.material.map?.dispose(); this.backing.material.map = texture; this.backing.material.needsUpdate = true;
  }

  private async exportPNG() {
    if (!this.renderer || this.exporting) return;
    this.cancelSceneLoad();
    const focusBefore = document.activeElement;
    this.finishDrag(true); this.finishTilt(); this.finishGuideSize(); this.selection.visible = false; this.syncDecor(true); this.exporting = true;
    this.dialog.querySelectorAll<HTMLButtonElement | HTMLInputElement | HTMLSelectElement>('button,input,select').forEach(e => e.disabled = true);
    this.status.textContent = 'Preparing PNG…';
    try {
      this.renderer.setSize(this.layout.exportWidth, this.layout.exportHeight, false); this.renderer.render(this.scene, this.camera);
      const blob = await new Promise<Blob>((resolve, reject) => this.canvas.toBlob(b => b ? resolve(b) : reject(new Error('PNG unavailable')), 'image/png'));
      const url = URL.createObjectURL(blob), link = document.createElement('a');
      link.href = url; link.download = 'paper-couture-pinboard.png'; link.hidden = true;
      this.dialog.append(link); link.click(); link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      this.status.textContent = 'PNG ready. Your browser handles the download.';
    } catch {
      this.status.textContent = 'The PNG could not be prepared. Try Save PNG again.';
    } finally {
      this.exporting = false;
      this.dialog.querySelectorAll<HTMLButtonElement | HTMLInputElement | HTMLSelectElement>('button,input,select').forEach(e => e.disabled = false);
      this.refresh(); this.render();
      if (focusBefore instanceof HTMLElement && this.dialog.open && focusBefore.isConnected) focusBefore.focus({ preventScroll: true });
    }
  }
}
