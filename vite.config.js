import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

export default defineConfig({
  root: 'Front',
  plugins: [
    react(),
    tailwindcss(),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './Front/src'),
    },
  },
  server: {
    host: '0.0.0.0',
    port: 8443,
    strictPort: false,
  },
  preview: {
    host: '0.0.0.0',
    port: 8443,
  },
  manifest: {
    name:'fauvicons',
    short_name:'fauv',
    description:'fauvicons',
    icons:[
      {
        src: './public/favicon_io/android-chrome-192x192.png',
        sizes:'192x192',
        type: 'image/png'
      },
      {
        src: './public/favicon_io/android-chrome-512x512.png',
        sizes:'512x512',
        type: 'image/png',
        purpose: 'any'
      },{
        src: './public/favicon_io/android-chrome-512x512.png',
        sizes:'512x512',
        type: 'image/png',
        purpose: 'maskable'
      },

    ]
  }
})
