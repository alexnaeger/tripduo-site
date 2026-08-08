import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  server: {
    host: true,
    port: 5174,
  },
  build: {
    outDir: 'dist',
    // The three.js/cannon-es chunk is lazily loaded on first game open (see
    // src/hub/registry.ts), not part of the initial hub bundle, so its size
    // is expected and not worth the default warning.
    chunkSizeWarningLimit: 700,
  },
});
