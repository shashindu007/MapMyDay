import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Keep every font as its own file. Vite puts files under 4 kB into the CSS as data: addresses,
  // and the Content-Security-Policy (public/_headers) does not allow fonts from data:.
  build: { assetsInlineLimit: 0 },
})
