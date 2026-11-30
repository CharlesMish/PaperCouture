import './refoldTable.css';
import type { BoardItem, FrozenPiece, RefoldPattern } from '../board/model';
import { positionToParams } from '../papers/printPosition';

interface RefoldFrame extends HTMLIFrameElement {
  finishRefold?(title: string, snapshot: FrozenPiece): void;
}

/** The table in this frame can finish one replacement without navigating the board
 * or interrupting the garment that was already on the main workshop table. */
export function activeRefoldFrame(): RefoldFrame | undefined {
  const frame = window.frameElement as RefoldFrame | null;
  return frame?.finishRefold ? frame : undefined;
}

export function openRefoldTable(item: BoardItem, pattern: RefoldPattern, apply: (title: string, snapshot: FrozenPiece) => void) {
  const paper = item.snapshot.materials.find(m => m.paper?.side === 'front')?.paper;
  if (!paper || !item.paperSize) return;
  const url = new URL(location.pathname, location.origin);
  const params = url.searchParams;
  for (const [key, value] of Object.entries(pattern)) params.set(key, value);
  params.set('paper', paper.id);
  params.set('turn', String(paper.turns));
  positionToParams(paper.position, params);
  params.set('square', String(item.paperSize.sideCm));

  const dialog = document.createElement('dialog');
  dialog.className = 'refold-table';
  const header = document.createElement('header');
  const title = document.createElement('strong');
  title.id = 'refold-title';
  title.textContent = `Refold this ${pattern.design}`;
  dialog.setAttribute('aria-labelledby', title.id);
  const cancel = document.createElement('button');
  cancel.type = 'button';
  cancel.className = 'btn btn-quiet';
  cancel.textContent = 'Cancel refold';
  cancel.onclick = () => dialog.close();
  const frame: RefoldFrame = document.createElement('iframe');
  frame.title = title.textContent;
  frame.finishRefold = (name, snapshot) => {
    if (!dialog.open) return;
    apply(name, structuredClone(snapshot));
    dialog.close();
  };
  frame.src = url.href;
  header.append(title, cancel);
  dialog.append(header, frame);
  dialog.addEventListener('close', () => {
    delete frame.finishRefold;
    dialog.remove();
  }, { once: true });
  document.body.append(dialog);
  dialog.showModal();
}
