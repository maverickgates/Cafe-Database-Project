import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('.', import.meta.url))

export default defineConfig({
  plugins: [react()],
  build: { rollupOptions: { input: { index: resolve(root, 'index.html'), customer: resolve(root, 'customer.html') } } },
  server: { proxy: { '/api': 'http://127.0.0.1:8000' } },
})
