import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

// Alias the SDK to its TS source so Vite transpiles it as first-party code
// (avoids the "deps in node_modules aren't transpiled" workspace pitfall).
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@pdf-viewer/core': fileURLToPath(
        new URL('../../packages/pdf-viewer/src/index.ts', import.meta.url),
      ),
    },
  },
  server: { port: 5173, open: true },
});
