import { defineConfig } from 'vite';

// Supports GitHub Pages deployment at /Christmas-2k26/ or dynamic repo name in CI
const base = process.env.VITE_BASE_PATH || '/Christmas-2k26/';

export default defineConfig({
  base,
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three'],
          gsap: ['gsap'],
          lucide: ['lucide']
        }
      }
    }
  },
  server: {
    host: true,
    port: 5173
  }
});
