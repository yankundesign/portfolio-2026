import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    rolldownOptions: {
      output: {
        // Not Vite's own 'index-': on 2026-12-21 Cloudflare's San Jose edge
        // cached the page shell under index-BD9p_iwh.js for a year. A build
        // from the same source must never ask for that address again.
        entryFileNames: 'assets/site-[hash].js',
      },
    },
  },
})
