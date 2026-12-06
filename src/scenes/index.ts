import market from './fish-market-saturday.recipe.json';
import recital from './before-the-recital.recipe.json';
import winter from './first-tracks.recipe.json';
import fair from './at-the-print-fair.recipe.json';
import plum from './the-first-plum-blossom.recipe.json';
import rain from './a-little-rain.recipe.json';
import tracksBehind from './first-tracks-behind.recipe.json';
import tracksInFront from './first-tracks-in-front.recipe.json';
import rainShelter from './rain-shelter.recipe.json';
import rainShelterPlanter from './rain-shelter-planter.recipe.json';
import marketCorner from './market-corner.recipe.json';
import marketCornerLemons from './market-corner-lemons.recipe.json';
import plumGarden from './plum-garden.recipe.json';
import plumGardenEdge from './plum-garden-edge.recipe.json';

/**
 * A scene is an ordinary saved board with a title: dolls, clothes and a small
 * story, ready to be changed. Each is written as a readable recipe beside this
 * file and prepared into its board by `scripts/build-scene.cjs`, which also
 * checks that the board is what the recipe describes. The board is fetched only
 * when someone opens the scene.
 */
export interface Scene {
  id: string; title: string;
  /** One line shown with the title, and said again when the scene opens. */
  story: string;
  /** What to try first, said once when the scene opens. */
  hint: string;
  board(): Promise<string>;
  study?: boolean;
}

export const SCENES: readonly Scene[] = [
  { id: market.id, title: market.title, story: market.story, hint: market.hint, board: () => import('./fish-market-saturday.board.json?raw').then(file => file.default) },
  { id: recital.id, title: recital.title, story: recital.story, hint: recital.hint, board: () => import('./before-the-recital.board.json?raw').then(file => file.default) },
  { id: plum.id, title: plum.title, story: plum.story, hint: plum.hint, board: () => import('./the-first-plum-blossom.board.json?raw').then(file => file.default) },
  { id: fair.id, title: fair.title, story: fair.story, hint: fair.hint, board: () => import('./at-the-print-fair.board.json?raw').then(file => file.default) },
  { id: winter.id, title: winter.title, story: winter.story, hint: winter.hint, board: () => import('./first-tracks.board.json?raw').then(file => file.default) },
  { study: true, id: rain.id, title: rain.title, story: rain.story, hint: rain.hint, board: () => import('./a-little-rain.board.json?raw').then(file => file.default) },
  // Two trials of First Tracks with the same doll, clothes and board: scenery behind her, and the same with snow in front.
  { study: true, id: tracksBehind.id, title: tracksBehind.title, story: tracksBehind.story, hint: tracksBehind.hint, board: () => import('./first-tracks-behind.board.json?raw').then(file => file.default) },
  { study: true, id: tracksInFront.id, title: tracksInFront.title, story: tracksInFront.story, hint: tracksInFront.hint, board: () => import('./first-tracks-in-front.board.json?raw').then(file => file.default) },
  // Diorama studies: each scene with a setting, spare and with one piece in front. Same dolls and clothes in each pair.
  { study: true, id: rainShelter.id, title: rainShelter.title, story: rainShelter.story, hint: rainShelter.hint, board: () => import('./rain-shelter.board.json?raw').then(file => file.default) },
  { study: true, id: rainShelterPlanter.id, title: rainShelterPlanter.title, story: rainShelterPlanter.story, hint: rainShelterPlanter.hint, board: () => import('./rain-shelter-planter.board.json?raw').then(file => file.default) },
  { study: true, id: marketCorner.id, title: marketCorner.title, story: marketCorner.story, hint: marketCorner.hint, board: () => import('./market-corner.board.json?raw').then(file => file.default) },
  { study: true, id: marketCornerLemons.id, title: marketCornerLemons.title, story: marketCornerLemons.story, hint: marketCornerLemons.hint, board: () => import('./market-corner-lemons.board.json?raw').then(file => file.default) },
  { study: true, id: plumGarden.id, title: plumGarden.title, story: plumGarden.story, hint: plumGarden.hint, board: () => import('./plum-garden.board.json?raw').then(file => file.default) },
  { study: true, id: plumGardenEdge.id, title: plumGardenEdge.title, story: plumGardenEdge.story, hint: plumGardenEdge.hint, board: () => import('./plum-garden-edge.board.json?raw').then(file => file.default) },
];

/** Studies remain loadable for saved boards and explicit study links. */
export const MAIN_SCENES = SCENES.filter(scene => !scene.study);
