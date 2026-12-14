import { appLink } from '../../src/app/links';
import './entrance.css';

function link(path: string, root: string, title: string) {
  const a = document.createElement('a');
  a.textContent = title;
  a.href = appLink('studies/' + path + '/index.html', root);
  return a;
}

export function studioNav(root = './') {
  const nav = document.createElement('nav');
  nav.setAttribute('aria-label', 'Atelier');
  nav.className = 'atelier-nav';
  nav.append(link('fitting', root, 'Fitting room'), link('lookbook', root, 'Lookbook'));
  return nav;
}

export function bookshopCard(root = './') {
  const card = link('bookshop', root, '');
  card.className = 'bookshop-feature';
  card.setAttribute('aria-label', 'Visit Rain at the Bookshop');
  const cover = new Image(1200, 900);
  cover.src = new URL('../../src/assets/studies/bookshop.webp', import.meta.url).href;
  cover.alt =
    'A doll with a persimmon umbrella and a flowered skirt outside a bookshop. A ginger cat watches from the window.';
  const text = document.createElement('div');
  text.innerHTML = `<span class="volume">The print collection &nbsp; / &nbsp; 01</span>
    <b>Rain <i>at the</i><br> Bookshop</b>
    <span class="invitation">Bring your own print. Fold flowers into her skirt, dress her for the rain and watch the lights come on.</span>
    <span class="visit">Enter the bookshop <span aria-hidden="true">→</span></span>`;
  card.append(cover, text);
  return card;
}
