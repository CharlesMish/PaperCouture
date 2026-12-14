import type { AccessoryId } from './accessories';
import { buildSilhouette, SilhouetteId } from './silhouettes';
import { buildJacket } from './jacket';
import { buildWrapSkirt } from './wrapSkirt';
import { buildLapelVest } from './lapelVest';
import { buildPleatedSkirt } from './pleatedSkirt';
import { DEFAULT_OPTIONS, GarmentOptions } from './garmentOptions';
import { buildApron, buildClutch } from './experimental';
import { oneShoulder } from './oneShoulder';
import { buildPointedTabard } from './pointedTabard';
import { buildBoatNeckTop, buildCrossWrapTop, buildFoldedHat } from './outfitCollection';
import { buildOpenFrontCapelet, buildAnkleBoot } from './companionFolds';
import { buildFramedBrooch } from './framedBrooch';
import { buildNecktie } from './necktie';
import { buildCampShirt } from './campShirt';
import { buildJeogori } from './jeogori';
import { buildChima } from './chima';
import { buildBlouse } from './blouse';
import { buildSwingCoat } from './swingCoat';
import { buildFitFlare } from './fitFlare';
import { buildMitten } from './mitten';
import { buildUmbrellaCanopy } from './umbrella';

import { buildCoatDress, DEFAULT_COAT_DRESS } from './coatDress';
import { buildGown, DEFAULT_GOWN } from './gown';
import { buildKimono, DEFAULT_KIMONO, kimonoAnchors } from './kimono';
import { buildZori, DEFAULT_ZORI } from './zori';
import { buildSensu, DEFAULT_SENSU } from './sensu';

export type GarmentId = 'dress' | 'jacket' | 'skirt' | 'vest' | 'pleats' | 'apron' | 'clutch' | 'tunic' | 'tabard' | 'boat-top' | 'wrap-top' | 'hat' | 'capelet' | 'boot-left' | 'boot-right' | 'framed-brooch' | 'necktie' | 'camp-shirt' | 'blouse' | 'chima' | 'jeogori' | 'fit-flare' | 'swing-coat' | 'coat-dress' | 'gown' | 'kimono' | 'zori' | 'sensu' | 'mitten-left' | 'mitten-right' | 'umbrella';
export type AttachmentPosition = 'neckline' | 'chest-left' | 'chest-right' | 'waist-left' | 'waist' | 'waist-right'
  // Positions the newer silhouettes add. Each names the accessories it accepts (`only`):
  // a collar, shoulder or clasp takes the pin; a hip takes the pin or the patch pocket.
  | 'collar-left' | 'collar-right' | 'shoulder' | 'hip-left' | 'hip-right' | 'clasp';
export interface AttachmentAnchor {
  id: AttachmentPosition; label: string; x: number; y: number;
  /** If set, only these accessories may sit here, whatever positions they list for themselves. */
  only?: readonly AccessoryId[];
}
export const GARMENTS: { id: GarmentId; name: string; experiment?: string }[] = [
  { id: 'dress', name: 'Dress' }, { id: 'jacket', name: 'Box jacket' },
  { id: 'skirt', name: 'Wrap skirt' }, { id: 'vest', name: 'Lapel vest' },
  { id: 'pleats', name: 'Pleated skirt' },
  { id: 'clutch', name: 'Envelope clutch', experiment: 'One square · flat envelope, no locking closure' },
  { id: 'apron', name: 'Bib apron', experiment: 'One square · apron silhouette without ties' },
  { id: 'tunic', name: 'One-shoulder tunic', experiment: 'One square · asymmetric silhouette, no cut neckline' },
  { id: 'tabard', name: 'Pointed tabard', experiment: 'One square · pointed silhouette, no neck opening or ties' },
  { id: 'boat-top', name: 'Boat-neck top', experiment: 'One square · short top silhouette, no neck opening or armholes' },
  { id: 'wrap-top', name: 'Cross-wrap top', experiment: 'One square · crossed panels on continuous backing, no locking closure' },
  { id: 'hat', name: 'Folded hat', experiment: 'One square · separate flat crown and brim silhouette, not an opened wearable hat' },
  { id: 'kimono', name: 'Kimono', experiment: 'One square · the traditional paper kimono: square sleeves from one rigid squash, a collar of the other colour down the front; an obi folds from a separate small square' },
  { id: 'gown', name: 'One-shoulder gown', experiment: 'One square · floor-length column with a sash of the other colour from one shoulder, an empire waist from one rigid collapse and one cap sleeve; no armholes, neck opening or fastening' },
  { id: 'coat-dress', name: 'Coat-dress', experiment: 'One square · collar, fronts and short sleeves from one rigid shoulder collapse, waist from a second; no neck opening, armholes or fastening' },
  { id: 'swing-coat', name: 'Swing coat', experiment: 'One square · long front panels and folded facings over continuous lining, no through-opening or fastening' },
  { id: 'fit-flare', name: 'Fit-and-flare dress', experiment: 'One square · nipped waist from a pleat and hidden gussets folded in one rigid move; sleeveless, no armholes or neck opening' },
  { id: 'camp-shirt', name: 'Camp-collar shirt', experiment: 'One square · folded collar and cuffs on a flat shirt, no neck opening or locking tuck' },
  { id: 'jeogori', name: 'Jeogori jacket', experiment: 'Moon Garden · One uncut square for a short jacket inspired by hanbok. A flat silhouette for a paper doll. Hand fold still to try.' },
  { id: 'chima', name: 'Chima skirt', experiment: 'Moon Garden · A paper interpretation of a full skirt. Two returning pleats and a high band from one square. Hand fold still to try.' },
  { id: 'blouse', name: 'Short-sleeved blouse', experiment: 'One square · short sleeves from the panel corners, with wide edge strips folded behind and a plain band at the neck; no neck opening, armholes or lock. A flat blouse for the rain doll. Match the neckline corners by eye before pressing the final crease.' },
  { id: 'necktie', name: 'Folded necktie', experiment: 'Small intact square · flat tie with a folded knot pleat; no neck loop and nothing is tied' },
  { id: 'capelet', name: 'Open-front capelet', experiment: 'One square · separate front panels over continuous lining, no through-opening or fastening' },
  { id: 'boot-left', name: 'Ankle boot · toe left', experiment: 'One square · flat boot silhouette; pin the other direction separately for a pair' },
  { id: 'boot-right', name: 'Ankle boot · toe right', experiment: 'One square · flat boot silhouette; pin the other direction separately for a pair' },
  { id: 'zori', name: 'Zori', experiment: 'Small square · flat sandal with a thong of the other colour; zori are not left and right, so fold two the same for a pair' },
  { id: 'sensu', name: 'Folding fan', experiment: 'Small square · open fan of eleven panels from five rigid pleats a side; flat, it does not close' },
  { id: 'framed-brooch', name: 'Framed brooch', experiment: 'Small intact square · printed centre and folded border, no opening or fastening' },
  { id: 'mitten-left', name: 'Left mitten', experiment: 'Small intact square · flat ornament with a low wrist-root thumb, no hand opening; pin each hand separately for a pair' },
  { id: 'mitten-right', name: 'Right mitten', experiment: 'Small intact square · flat ornament with a low wrist-root thumb, no hand opening; pin each hand separately for a pair' },
  { id: 'umbrella', name: 'Paper umbrella', experiment: 'Umbrella study · two folded squares. Open and closed are separate arrangements; the construction has not had a physical paper trial.' },
];
export function garmentExperiment(id: GarmentId) { return GARMENTS.find(g => g.id === id)?.experiment; }
export function garmentDisplayAngle(id: GarmentId) { return id === 'clutch' ? -Math.PI / 4 : id === 'necktie' ? Math.PI / 4 : 0; }
export function garmentIdFrom(value: string | null): GarmentId {
  return GARMENTS.find(g => g.id === value)?.id ?? 'dress';
}
export function buildGarment(id: GarmentId, selection: SilhouetteId | GarmentOptions = DEFAULT_OPTIONS) {
  const options = typeof selection === 'string' ? { ...DEFAULT_OPTIONS, silhouette: selection } : selection;
  switch (id) {
    case 'umbrella': return buildUmbrellaCanopy(options.umbrellaState);
    case 'mitten-left': return buildMitten('left');
    case 'mitten-right': return buildMitten('right');
    case 'coat-dress': return buildCoatDress({ ...DEFAULT_COAT_DRESS, coat: options.coatSide });
    case 'kimono': return buildKimono({ ...DEFAULT_KIMONO, side: options.kimonoSide });
    case 'zori': return buildZori({ ...DEFAULT_ZORI, side: options.zoriSide });
    case 'sensu': return buildSensu({ ...DEFAULT_SENSU, side: options.sensuSide });
    case 'gown': return buildGown({ ...DEFAULT_GOWN, side: options.gownSide });
    case 'swing-coat': return buildSwingCoat();
    case 'camp-shirt': return buildCampShirt();
    case 'jeogori': return buildJeogori();
    case 'chima': return buildChima();
    case 'blouse': return buildBlouse();
    case 'fit-flare': return buildFitFlare();
    case 'necktie': return buildNecktie();
    case 'capelet': return buildOpenFrontCapelet();
    case 'boot-left': return buildAnkleBoot('left');
    case 'boot-right': return buildAnkleBoot('right');
    case 'framed-brooch': return buildFramedBrooch(options.broochShape);
    case 'boat-top': return buildBoatNeckTop();
    case 'wrap-top': return buildCrossWrapTop(options.wrapShoulder);
    case 'hat': return buildFoldedHat();
    case 'apron': return buildApron();
    case 'clutch': return buildClutch();
    case 'tunic': return oneShoulder();
    case 'tabard': return buildPointedTabard();
    case 'jacket': return buildJacket(options.jacketLength, options.cuffs);
    case 'skirt': return buildWrapSkirt({ wrap: options.wrap, band: options.band, length: options.skirtLength });
    case 'vest': return buildLapelVest(options.vestLength);
    case 'pleats': return buildPleatedSkirt(options.pleatDepth);
    default: return buildSilhouette(options.silhouette, options.sleeves);
  }
}
const PIN = ['pin'] as const, PIN_OR_POCKET = ['pin', 'pocket'] as const;
/** Positions on the newer silhouettes, in the finished model's own coordinates
 * (left and right as viewed). Neither colourway moves them. */
const PLACED_ANCHORS: Partial<Record<GarmentId, readonly AttachmentAnchor[]>> = {
  'camp-shirt': [
    { id: 'neckline', label: 'Collar', x: 0, y: 0.70 },
    { id: 'chest-left', label: 'Left chest', x: -0.26, y: 0.39 },
    { id: 'chest-right', label: 'Right chest', x: 0.26, y: 0.39 },
  ],
  'coat-dress': [
    { id: 'neckline', label: 'Collar point', x: 0, y: 0.06 },
    { id: 'collar-left', label: 'Left collar', x: -0.38, y: 0.22, only: PIN },
    { id: 'collar-right', label: 'Right collar', x: 0.38, y: 0.22, only: PIN },
    { id: 'waist-left', label: 'Left waist', x: -0.23, y: -0.30 },
    { id: 'waist', label: 'Centre waist', x: 0, y: -0.30 },
    { id: 'waist-right', label: 'Right waist', x: 0.23, y: -0.30 },
    { id: 'hip-left', label: 'Left pocket', x: -0.34, y: -0.62, only: PIN_OR_POCKET },
    { id: 'hip-right', label: 'Right pocket', x: 0.34, y: -0.62, only: PIN_OR_POCKET },
  ],
  'fit-flare': [
    { id: 'neckline', label: 'Neckline', x: 0, y: 0.36 },
    { id: 'chest-left', label: 'Left chest', x: -0.20, y: 0.16 },
    { id: 'chest-right', label: 'Right chest', x: 0.20, y: 0.16 },
    { id: 'waist-left', label: 'Left waist', x: -0.19, y: -0.04 },
    { id: 'waist', label: 'Centre waist', x: 0, y: -0.04 },
    { id: 'waist-right', label: 'Right waist', x: 0.19, y: -0.04 },
  ],
  gown: [
    { id: 'shoulder', label: 'Shoulder', x: 0.15, y: 0.66, only: PIN },
    { id: 'waist', label: 'Empire waist', x: 0, y: 0.33 },
  ],
  'swing-coat': [
    { id: 'neckline', label: 'Closure', x: 0, y: 0.24 },
    { id: 'collar-left', label: 'Left lapel', x: -0.36, y: 0.66, only: PIN },
    { id: 'collar-right', label: 'Right lapel', x: 0.36, y: 0.66, only: PIN },
    { id: 'hip-left', label: 'Left pocket', x: -0.33, y: -0.35, only: PIN_OR_POCKET },
    { id: 'hip-right', label: 'Right pocket', x: 0.33, y: -0.35, only: PIN_OR_POCKET },
  ],
  capelet: [
    { id: 'neckline', label: 'Clasp', x: 0, y: 0.82 },
  ],
  'wrap-top': [
    { id: 'neckline', label: 'Wrap closure', x: 0, y: 0.24 },
    { id: 'waist', label: 'Waist', x: 0, y: 0.02 },
  ],
  // The apron is the whole width of the square, so its accessories are folded larger (attachmentSize).
  apron: [
    { id: 'neckline', label: 'Bib', x: 0, y: 0.55 },
    { id: 'waist', label: 'Waist', x: 0, y: 0.10 },
    { id: 'hip-left', label: 'Left pocket', x: -0.42, y: -0.22, only: PIN_OR_POCKET },
    { id: 'hip-right', label: 'Right pocket', x: 0.42, y: -0.22, only: PIN_OR_POCKET },
  ],
  // In the clutch's own coordinates; it is shown turned an eighth, so this is the point of the flap.
  clutch: [
    { id: 'clasp', label: 'Flap point', x: -0.1, y: 0.1, only: PIN },
  ],
};
/** Garment-specific points in the resting model, rather than generic body labels.
 * The skirt's waistband is asymmetric, and the vest has two narrow front panels. */
export function attachmentAnchors(id: GarmentId, top: number, bottom: number, options: GarmentOptions = DEFAULT_OPTIONS): AttachmentAnchor[] {
  // The kimono's one position is the waist, for the obi.
  if (id === 'kimono') return kimonoAnchors({ ...DEFAULT_KIMONO, side: options.kimonoSide });
  // Placed by eye on each finished piece (Claude, 2026-11-24, at Charlie's request) and
  // audited by check-attachments: every accessory allowed at a position lies wholly on paper.
  const placed = PLACED_ANCHORS[id];
  if (placed) return placed.map(a => ({ ...a }));
  // The other new silhouettes have no reviewed attachment positions yet.
  if (garmentExperiment(id)) return [];
  if (id === 'skirt') return [
    { id: 'waist-left', label: 'Left waistband', x: -0.10, y: 0.57 },
    { id: 'waist', label: 'Centre waistband', x: 0.13, y: 0.57 },
    { id: 'waist-right', label: 'Right waistband', x: 0.35, y: 0.57 },
  ].map(a => ({ ...a, id: a.id as AttachmentPosition, x: options.wrap === 'opposite' ? -a.x : a.x, y: a.y + top - .72 }))
    .sort((a, b) => a.x - b.x).map((a, i) => ({ ...a, id: (['waist-left', 'waist', 'waist-right'] as const)[i], label: ['Left waistband', 'Centre waistband', 'Right waistband'][i] }));
  if (id === 'vest') return [
    { id: 'neckline', label: 'Centre clasp', x: 0, y: 0.50 },
    { id: 'chest-left', label: 'Left lapel', x: -0.22, y: 0.76 },
    { id: 'chest-right', label: 'Right lapel', x: 0.22, y: 0.76 },
    { id: 'waist-left', label: 'Left panel', x: -0.29, y: options.vestLength === 'longline' ? -.14 : .05 },
    { id: 'waist-right', label: 'Right panel', x: 0.29, y: options.vestLength === 'longline' ? -.14 : .05 },
  ];
  if (id === 'pleats') return [
    { id: 'waist-left', label: 'Left waistband', x: -.34, y: .635 },
    { id: 'waist', label: 'Centre waistband', x: 0, y: .635 },
    { id: 'waist-right', label: 'Right waistband', x: .34, y: .635 },
  ];
  return [
    { id: 'neckline', label: 'Neckline', x: 0, y: top - 0.18 },
    { id: 'chest-left', label: 'Left chest', x: -0.25, y: top - 0.42 },
    { id: 'chest-right', label: 'Right chest', x: 0.25, y: top - 0.42 },
    { id: 'waist-left', label: 'Left waist', x: -0.25, y: bottom + (top - bottom) * 0.4 },
    { id: 'waist', label: 'Centre waist', x: 0, y: bottom + (top - bottom) * 0.4 },
    { id: 'waist-right', label: 'Right waist', x: 0.25, y: bottom + (top - bottom) * 0.4 },
  ];
}
export function attachmentSize(id: GarmentId): number {
  // The gown's bodice and the fit-and-flare's waist are narrow, and the capelet is short; accessories are folded smaller for them.
  return id === 'skirt' || id === 'vest' || id === 'pleats' || id === 'gown' ? 0.75 : id === 'fit-flare' || id === 'capelet' ? 0.8 : id === 'apron' ? 1.4 : 1;
}
