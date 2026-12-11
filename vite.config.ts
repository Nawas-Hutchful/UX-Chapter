/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// GitHub Pages serves the site from /UX-Chapter/ (SPEC.md section 6).
export default defineConfig({
  base: '/UX-Chapter/',
  plugins: [react()],
  build: {
    // three + R3F is one ~290 KB gzipped chunk; the total stays under the 600 KB budget.
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      output: {
        manualChunks(id: string) {
          if (id.includes('node_modules/three/')) return 'three'
          if (/node_modules\/(@react-three|postprocessing)/.test(id)) return 'r3f'
        },
      },
    },
  },
  test: { environment: 'node' },
})
