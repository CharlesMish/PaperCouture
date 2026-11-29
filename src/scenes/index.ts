import recipe from './fish-market-saturday.recipe.json';

/**
 * A scene is an ordinary saved board with a title: dolls, clothes and a small
 * story, ready to be changed. Each is written as a readable recipe beside this
 * file and prepared into its board by `scripts/build-scene.cjs`, which also
 * checks that the board is what the recipe describes. The board is fetched only
 * when someone opens the scene.
 */
export interface Scene { id: string; title: string; story: string; board(): Promise<string> }

export const SCENES: readonly Scene[] = [
  { id: recipe.id, title: recipe.title, story: recipe.story, board: () => import('./fish-market-saturday.board.json?raw').then(file => file.default) },
];
