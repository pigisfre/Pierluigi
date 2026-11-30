import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Il museo è pubblicato come anteprima su /Pierluigi/v2/ accanto al sito v1.
// Al lancio basterà cambiare `base` in '/Pierluigi/' (o '/' con un dominio proprio).
export default defineConfig({
  base: process.env.MUSEUM_BASE ?? '/Pierluigi/v2/',
  plugins: [react()],
  build: { target: 'es2020', chunkSizeWarningLimit: 1500 },
});
