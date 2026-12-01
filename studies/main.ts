import { appLink } from '../src/app/links';
for (const link of document.querySelectorAll<HTMLAnchorElement>('a[data-app-path]')) {
  link.href = appLink(link.dataset.appPath!, '../');
}
