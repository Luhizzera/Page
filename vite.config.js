import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  // Caminhos relativos: o build funciona em qualquer subpasta
  // (ex.: GitHub Pages em /Page/) sem reconfigurar.
  base: './',
  build: {
    target: 'es2020',
    // three.js sozinho tem ~600 kB minificado (~175 kB gzip). É esperado numa
    // página cuja razão de existir é a cena 3D; o limite documenta essa decisão.
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      output: {
        // three e gsap mudam pouco: ficam num chunk próprio, com cache longo.
        manualChunks: (id) => (id.includes('node_modules/three') || id.includes('node_modules/gsap') ? 'vendor' : undefined),
      },
    },
  },
  test: {
    environment: 'node',
  },
})
