import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Using a relative base so the built app also works when served from a
// sub-folder (e.g. GitHub Pages / Netlify drop) — handy for QR-code hosting.
export default defineConfig({
  base: './',
  plugins: [react()],
  server: {
    host: true,
    port: 5173,
  },
  preview: {
    host: true,
    port: 4173,
  },
  build: {
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom'],
          charts: ['recharts'],
          motion: ['framer-motion'],
        },
      },
    },
  },
})
