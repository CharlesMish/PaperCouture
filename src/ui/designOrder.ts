import { GARMENTS } from '../fold/garments';

// Presentation order only: stable design IDs and construction defaults stay intact.
const featured = ['kimono', 'coat-dress', 'gown', 'sensu', 'zori', 'swing-coat', 'fit-flare', 'camp-shirt', 'capelet', 'pleats',
  'wrap-top', 'mitten-left', 'mitten-right', 'boot-left', 'boot-right', 'necktie',
  'framed-brooch', 'clutch', 'hat', 'tunic', 'boat-top', 'vest', 'skirt', 'dress',
  'jacket', 'apron', 'tabard'];
/** Studies folded through a scene and Refold, not offered in the general
 * chooser: the two-square umbrella, and the Short-sleeved blouse while it
 * awaits a paper trial. The label is shown while one of them is on the table. */
export const STUDY_DESIGNS: Readonly<Record<string, string>> = { umbrella: 'Paper umbrella study', blouse: 'Short-sleeved blouse study' };
export const BROWSE_GARMENTS = GARMENTS.filter(garment => !(garment.id in STUDY_DESIGNS)).sort((a, b) => {
  const rank = (id: string) => featured.includes(id) ? featured.indexOf(id) : featured.length;
  return rank(a.id) - rank(b.id);
});
