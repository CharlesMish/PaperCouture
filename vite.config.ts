import { defineConfig } from 'vite';

// Relative base so the static build can be served from any sub-path.
export default defineConfig({
  base: './',
  build: { target: 'es2020', chunkSizeWarningLimit: 900,
    rollupOptions: { input: ['index.html', 'experiments/bookmark/index.html', 'studies/index.html', 'studies/pavilion/index.html', 'studies/gate/index.html', 'studies/rain/index.html', 'studies/recital/index.html', 'studies/plum-fit/index.html', 'studies/plum-shoulder/index.html', 'studies/rain-blouse/index.html', 'studies/rain-bottom/index.html', 'studies/rain-diorama/index.html', 'studies/tracks/index.html'] } },
});
