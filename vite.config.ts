import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: { open: true },
  build: {
    // three.js + R3F make the main chunk ~1.3 MB, and the /apply lanyard chunk is ~2.3 MB
    // because Rapier ships its physics WASM inlined. Both are lazy where possible, so
    // the default 500 kB warning is just noise here.
    chunkSizeWarningLimit: 2500,
  },
})
