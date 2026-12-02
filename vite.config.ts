import { defineConfig } from 'vite';

// Publicado em https://<usuario>.github.io/str/ (GitHub Pages).
export default defineConfig({
  base: '/str/',
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 2000,
  },
  server: { port: 5173 },
  preview: { port: 4173 },
});
