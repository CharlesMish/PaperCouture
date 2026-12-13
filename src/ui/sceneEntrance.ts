import { appLink } from '../app/links';
import './sceneEntrance.css';
import { bookshopCard, studioNav } from '../../studies/atelier/entrance';
import { MAIN_SCENES, type Scene } from '../scenes';

const photographs: Record<string, string> = {
  'fish-market-saturday': new URL('../assets/scenes/fish-market-saturday.webp', import.meta.url).href,
  'before-the-recital': new URL('../assets/scenes/before-the-recital.webp', import.meta.url).href,
  'the-first-plum-blossom': new URL('../assets/scenes/the-first-plum-blossom.webp', import.meta.url).href,
  'at-the-print-fair': new URL('../assets/scenes/at-the-print-fair.webp', import.meta.url).href,
  'first-tracks': new URL('../assets/scenes/first-tracks.webp', import.meta.url).href,
  'a-little-rain': new URL('../assets/scenes/a-little-rain.webp', import.meta.url).href,
};
const invitations: Record<string, string> = {
  'fish-market-saturday': 'Two friends, one little gift. Who takes the clutch home?',
  'before-the-recital': 'Try the coat over her gown, then choose a paper of your own.',
  'the-first-plum-blossom': 'A blossom at her hip. Try the capelet for another at her chest.',
  'at-the-print-fair': 'Choose where the waves land on a folded apron.',
  'first-tracks': 'Find her other mitten and take a walk through the snow.',
  'a-little-rain': 'Open her umbrella and take a walk past the puddle.',
};

export class SceneEntrance {
  readonly dialog = document.createElement('dialog');
  readonly button = document.createElement('button');
  private resume = document.createElement('button');
  private saved = document.createElement('div');
  private title = document.createElement('h1');

  constructor(parent: HTMLElement, private handlers: {
    hasBoard(): boolean;
    papers(applied: () => void): void;
    board(): void;
    scene(scene: Scene): void;
    fold(): void;
  }) {
    this.button.className = 'scene-entrance-button';
    this.button.textContent = 'Scenes';
    this.button.onclick = () => this.open();
    this.dialog.className = 'scene-entrance';
    this.dialog.setAttribute('aria-labelledby', 'scene-entrance-title');
    this.title.id = 'scene-entrance-title';
    this.title.tabIndex = -1;
    this.title.textContent = 'Choose a scene';
    const page = document.createElement('div'); page.className = 'scene-entrance-page';
    const header = document.createElement('header'); header.className = 'scene-entrance-header';
    const brand = document.createElement('span'); brand.className = 'scene-entrance-brand'; brand.textContent = 'Paper Couture';
    const fold = document.createElement('button'); fold.className = 'scene-fold-button'; fold.textContent = 'Fold a piece';
    fold.onclick = () => { this.close(); handlers.fold(); };
    const nav = studioNav();
    const papers = document.createElement('button');
    papers.type = 'button';
    papers.textContent = 'My papers';
    papers.onclick = () => handlers.papers(() => { this.close(); handlers.fold(); });
    nav.prepend(papers);
    header.append(brand, nav, fold);
    const intro = document.createElement('div'); intro.className = 'scene-entrance-intro';
    const hint = document.createElement('p'); hint.textContent = 'Dress the dolls, change their papers, and make the scene your own.';
    intro.append(this.title, hint);
    this.saved.className = 'scene-saved-board';
    const savedWords = document.createElement('span'); savedWords.textContent = 'Your arrangement is saved on this device.';
    this.resume.className = 'scene-continue-button'; this.resume.textContent = 'Continue my board';
    this.resume.onclick = () => { this.close(); handlers.board(); };
    this.saved.append(savedWords, this.resume);
    const grid = document.createElement('div'); grid.className = 'scene-entrance-grid';
    for (const scene of MAIN_SCENES) {
      const card = document.createElement('button'); card.className = 'scene-card';
      card.setAttribute('aria-label', `Open ${scene.title}`);
      const image = document.createElement('img');
      image.src = photographs[scene.id] ?? '';
      image.alt = ''; image.width = 600; image.height = 700;
      image.decoding = 'async';
      const words = document.createElement('span'); words.className = 'scene-card-words';
      const title = document.createElement('span'); title.className = 'scene-card-title'; title.textContent = scene.title;
      const invitation = document.createElement('span'); invitation.className = 'scene-card-invitation';
      invitation.id = `scene-card-${scene.id}`; invitation.textContent = invitations[scene.id] ?? scene.story;
      card.setAttribute('aria-describedby', invitation.id);
      words.append(title, invitation); card.append(image, words);
      card.onclick = () => { this.close(); handlers.scene(scene); };
      grid.append(card);
    }
    const studies = document.createElement('a'); studies.href = appLink('studies/index.html');
    studies.className = 'scene-studies-link'; studies.textContent = 'Paper studies';
    const editable = document.createElement('section'); editable.className = 'editable-scenes';
    editable.setAttribute('aria-labelledby', 'editable-scenes-title');
    const heading = document.createElement('h2'); heading.id = 'editable-scenes-title'; heading.textContent = 'Editable dioramas';
    const note = document.createElement('p'); note.textContent = 'Dress, refold and walk through a little paper world. Each scene keeps its own arrangement on this device.';
    const featured = document.createElement('div'); featured.className = 'scene-entrance-grid';
    const scenes = [
      ['rain-diorama', 'A Little Rain', 'Open her umbrella and walk beneath the lanterns.', new URL('../assets/studies/illustrated-rain-diorama.webp', import.meta.url).href],
      ['pavilion', 'The First Plum Blossom', 'Try her capelet and walk beneath the falling blossoms.', new URL('../assets/studies/illustrated-pavilion.webp', import.meta.url).href],
      ['recital', 'Before the Recital', 'Try the gown and coat in the last light before the recital.', new URL('../assets/studies/illustrated-recital.webp', import.meta.url).href],
      ['tracks', 'First Tracks', 'Find her other mitten and follow the bootprints.', new URL('../assets/studies/illustrated-tracks.webp', import.meta.url).href],
    ];
    for (const [path, title, invitation, source] of scenes) {
      const a = document.createElement('a'); a.className = 'diorama-card'; a.href = appLink(`studies/${path}/index.html?lighting=on`);
      const image = document.createElement('img'); image.src = source; image.alt = ''; image.width = 1200; image.height = 900;
      const words = document.createElement('span'); words.className = 'scene-card-words';
      const label = document.createElement('strong'); label.className = 'scene-card-title'; label.textContent = title;
      const hint = document.createElement('span'); hint.className = 'scene-card-invitation'; hint.textContent = invitation;
      words.append(label, hint); a.append(image, words); featured.append(a);
    }
    editable.append(heading, note, featured);
    const pinboards = document.createElement('h2'); pinboards.className = 'pinboard-heading'; pinboards.textContent = 'Pinboard scenes';
    const feature = bookshopCard();
    page.append(header, this.saved, feature, intro, editable, pinboards, grid, studies);
    this.dialog.append(page); parent.append(this.dialog);
    this.dialog.addEventListener('cancel', () => handlers.fold());
  }

  open() {
    if (this.dialog.open) return;
    this.saved.hidden = !this.handlers.hasBoard();
    this.dialog.showModal();
    this.dialog.scrollTop = 0;
    this.title.focus({ preventScroll: true });
  }

  private close() { this.dialog.close(); }
}
