import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
// `base` matches the GitHub Pages project path: https://sgokhantr-wq.github.io/gokhans/
export default defineConfig({
  base: '/gokhans/',
  plugins: [react()],
})
