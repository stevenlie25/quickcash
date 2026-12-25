import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
import { quickCashPwa } from './build/pwa.ts'

export default defineConfig(({ mode }) => ({
  base: mode === 'pages' ? '/quickcash/' : '/',
  plugins: [react(), tailwindcss(), quickCashPwa()],
}))
