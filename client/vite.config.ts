import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  server: {
    // Em desenvolvimento, /agent passa por este proxy e o navegador fala só com o Vite.
    proxy: { '/agent': 'http://127.0.0.1:8000' },
  },
})
