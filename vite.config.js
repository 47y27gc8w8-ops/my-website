import { defineConfig } from 'vite';
import { renderReading } from './src/render.js';

// Pre-renders the reading view into index.html so it works without JavaScript and without WebGL.
const readingView = () => ({
  name: 'reading-view',
  transformIndexHtml(html) {
    return html.replace('<!--READING-->', renderReading());
  },
});

export default defineConfig({
  plugins: [readingView()],
  publicDir: 'public',
  build: {
    target: 'es2020',
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 900,
  },
  server: { port: 5173, strictPort: true },
});
