import './refoldTable.css';
import { PAPERS } from '../papers';
import { loadPersonalPapers } from '../papers/personal';
import type { BoardItem, FrozenPiece, RefoldPattern } from '../board/model';
import { completePattern, garmentDecisions, type DecisionId } from '../fold/garmentOptions';
import { GARMENTS, type GarmentId } from '../fold/garments';
import { positionToParams } from '../papers/printPosition';

interface RefoldFrame extends HTMLIFrameElement {
  finishRefold?(title: string, snapshot: FrozenPiece, pattern: RefoldPattern): void;
  tableReady?(jump: (id: DecisionId) => void, finish: () => void): void;
}

/** The table in this frame can finish one replacement without navigating the board
 * or interrupting the garment that was already on the main workshop table. */
export function activeRefoldFrame(): RefoldFrame | undefined {
  const frame = window.frameElement as RefoldFrame | null;
  return frame?.finishRefold ? frame : undefined;
}

export function refoldName(design: GarmentId) {
  if (design === 'apron' || design === 'skirt') return design;
  return GARMENTS.find(g => g.id === design)!.name.toLowerCase();
}

export function openRefoldTable(item: BoardItem, pattern: RefoldPattern, apply: (title: string, snapshot: FrozenPiece, pattern: RefoldPattern) => string | void, tableUrl?: string) {
  const paper = item.snapshot.materials.find(m => m.paper?.side === 'front')?.paper;
  if (!paper || !item.paperSize) return;
  // A path can start with two slashes when a preview server joins URLs.
  // Stay on this host and discard the parent garment's choices.
  const url = new URL(tableUrl ?? location.href, location.origin);
  if (!tableUrl) { url.search = ''; url.hash = ''; }
  const params = url.searchParams;
  for (const [key, value] of Object.entries(completePattern(pattern))) params.set(key, value);
  params.set('paper', paper.id);
  params.set('turn', String(paper.turns));
  positionToParams(paper.position, params);
  params.set('square', String(item.paperSize.sideCm));

  const dialog = document.createElement('dialog');
  dialog.className = 'refold-table';
  const header = document.createElement('header');
  const title = document.createElement('strong');
  title.id = 'refold-title';
  title.textContent = `Refold this ${refoldName(pattern.design)}`;
  dialog.setAttribute('aria-labelledby', title.id);
  const cancel = document.createElement('button');
  cancel.type = 'button';
  cancel.className = 'btn btn-quiet';
  cancel.textContent = 'Cancel refold';
  cancel.onclick = () => dialog.close();
  const frame: RefoldFrame = document.createElement('iframe');
  frame.title = title.textContent;
  const notice = document.createElement('p');
  notice.className = 'editor-readout'; notice.setAttribute('role', 'status'); notice.hidden = true;
  frame.finishRefold = async (name, snapshot, updated) => {
    if (!dialog.open) return;
    const personal = snapshot.materials.find(m => m.paper?.id.startsWith('personal-'))?.paper;
    if (personal && !PAPERS.some(p => p.id === personal.id)) {
      finish.disabled = true;
      await loadPersonalPapers(true);
      if (!dialog.open) return;
      finish.disabled = false;
      if (!PAPERS.some(p => p.id === personal.id)) {
        notice.textContent = 'Could not reopen the new paper. Your original piece is still in place.';
        notice.hidden = false;
        return;
      }
    }
    // Unchanged choices keep the saved pattern exactly, so a piece saved before
    // a decision existed is not rewritten by an unchanged Refold.
    const same = JSON.stringify(updated) === JSON.stringify(completePattern(pattern));
    const problem = apply(name, structuredClone(snapshot), structuredClone(same ? pattern : updated));
    if (problem) { notice.textContent = problem; notice.hidden = false; return; }
    dialog.close();
  };
  const finish = document.createElement('button');
  finish.type = 'button'; finish.className = 'btn btn-primary'; finish.textContent = 'Fold and return'; finish.disabled = true;
  const choices = document.createElement('select');
  choices.setAttribute('aria-label', 'Jump to a fold choice');
  choices.add(new Option('Change a fold…', ''));
  const decisions = garmentDecisions(pattern.design);
  for (const decision of decisions) choices.add(new Option(decision.label, decision.id));
  choices.disabled = true;
  frame.tableReady = (jump, complete) => {
    finish.disabled = choices.disabled = false;
    finish.onclick = complete;
    choices.onchange = () => {
      const decision = decisions.find(d => d.id === choices.value);
      if (decision) jump(decision.id);
      choices.value = '';
    };
  };
  frame.src = url.href;
  header.append(title);
  if (decisions.length) header.append(choices);
  header.append(finish, cancel);
  dialog.append(header, notice, frame);
  dialog.addEventListener('close', () => {
    delete frame.finishRefold; delete frame.tableReady;
    finish.onclick = choices.onchange = null;
    dialog.remove();
  }, { once: true });
  document.body.append(dialog);
  dialog.showModal();
}
