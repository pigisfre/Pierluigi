import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// La V3 è pubblicata come anteprima su /Pierluigi/v3/ accanto alle altre versioni.
export default defineConfig({
  base: process.env.V3_BASE ?? '/Pierluigi/v3/',
  plugins: [react()],
  build: { target: 'es2020', chunkSizeWarningLimit: 1500 },
});
