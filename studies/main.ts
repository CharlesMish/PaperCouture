import { appLink } from '../src/app/links';
import { bookshopCard, studioNav } from './atelier/entrance';
import './atelier/type.css';
document.querySelector('header')!.append(studioNav('../'));
document.querySelector('.editable-scenes')!.before(bookshopCard('../'));
for (const link of document.querySelectorAll<HTMLAnchorElement>('a[data-app-path]')) {
  link.href = appLink(link.dataset.appPath!, '../');
}
