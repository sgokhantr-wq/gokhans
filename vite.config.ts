import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
// The site deploys to two hosts from the same `main` branch:
//  - GitHub Pages serves it under the project path https://sgokhantr-wq.github.io/gokhans/
//  - Vercel (and local dev/preview) serve it at the domain root.
// GitHub Actions sets GITHUB_ACTIONS=true, so only that build gets the /gokhans/ base.
// src/lib/assets.ts reads import.meta.env.BASE_URL, so public/ links follow whichever base is active.
export default defineConfig({
  base: process.env.GITHUB_ACTIONS ? '/gokhans/' : '/',
  plugins: [react()],
})
