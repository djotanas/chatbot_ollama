import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  server: {
    // O FastAPI não libera CORS: em desenvolvimento, /chat passa por este proxy.
    proxy: { '/chat': 'http://127.0.0.1:8000' },
  },
})
