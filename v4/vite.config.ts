import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Identità della build: finisce nel codice e in version.json, così la pagina si accorge
// se il browser le ha servito una copia vecchia dalla cache e si ricarica da sola.
const BUILD = new Date().toISOString();

// La V4 (sala giochi) è pubblicata come anteprima su /Pierluigi/v4/ accanto alle altre versioni.
export default defineConfig({
  base: process.env.V4_BASE ?? '/Pierluigi/v4/',
  define: { __BUILD__: JSON.stringify(BUILD) },
  plugins: [
    react(),
    {
      name: 'version-json',
      generateBundle() {
        this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ build: BUILD }) });
      },
    },
  ],
  build: { target: 'es2020', chunkSizeWarningLimit: 1500 },
});
