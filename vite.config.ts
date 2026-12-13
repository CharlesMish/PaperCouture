import { defineConfig } from 'vite';

// Relative base so the static build can be served from any sub-path.
export default defineConfig({
  base: './',
  build: { target: 'es2020', chunkSizeWarningLimit: 900,
    rollupOptions: { input: ['index.html', 'experiments/bookmark/index.html', 'studies/index.html',
      ...['moon-garden', 'bookshop', 'lookbook', 'fitting', 'pavilion', 'gate', 'rain', 'recital', 'plum-fit', 'plum-shoulder',
        'rain-blouse', 'rain-bottom', 'rain-diorama', 'tracks'].map(name => 'studies/' + name + '/index.html')] } },
});
