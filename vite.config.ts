import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Rutas relativas: el mismo build sirve en GitHub Pages (/coffeepage/) y en la raíz de Vercel.
export default defineConfig({ base: './', plugins: [react()], build: { chunkSizeWarningLimit: 800 } })
