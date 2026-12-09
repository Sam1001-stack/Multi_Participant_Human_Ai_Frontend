import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    host: '0.0.0.0',
    port: 3000,
    strictPort: true,
    // v0 preview proxies requests through these sandbox hostnames.
    allowedHosts: ['sb-6bwgenhfjwgf.vercel.run', '.v0.build', 'localhost'],
  },
})
