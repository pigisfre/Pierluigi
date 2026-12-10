import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// La V4 (sala giochi) è pubblicata come anteprima su /Pierluigi/v4/ accanto alle altre versioni.
export default defineConfig({
  base: process.env.V4_BASE ?? '/Pierluigi/v4/',
  plugins: [react()],
  build: { target: 'es2020', chunkSizeWarningLimit: 1500 },
});
