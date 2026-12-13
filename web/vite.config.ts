import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// The dev server proxies /api to the FastAPI mock (MOCK_MODE=1), so the browser
// sees one origin in development too. Production is same-origin by design:
// FastAPI serves web/dist (ADR 0001).
export default defineConfig({
  plugins: [react(), tailwindcss()],
  // One .env at the repo root serves the API and the SPA, so VITE_* and MOCK_MODE
  // never drift between two files.
  envDir: '..',
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: true,
  },
  // .glb is not in Vite's default asset list; the bottle model is imported as a URL.
  assetsInclude: ['**/*.glb'],
});
