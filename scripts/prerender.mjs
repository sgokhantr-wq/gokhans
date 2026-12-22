/**
 * Turns the built app into finished HTML pages: one folder per route, plus 404, sitemap and robots.
 * Runs last in `npm run build`, after the browser bundle (dist) and the server bundle (dist-ssr).
 */
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { pathToFileURL } from 'node:url'

const { ROUTES, headFor, render } = await import(pathToFileURL(join('dist-ssr', 'entry-server.js')).href)
const template = readFileSync('dist/index.html', 'utf8')
const base = template.match(/<script type="module"[^>]* src="(.*?)assets\//)?.[1] ?? '/'

// The one font file every page paints with first.
const font = readdirSync('dist/assets').find((f) => /schibsted-grotesk-latin-wght-normal.*\.woff2$/.test(f))
const preload = font ? `<link rel="preload" href="${base}assets/${font}" as="font" type="font/woff2" crossorigin />` : ''

for (const route of ROUTES) {
  const html = template
    .replace('<!--head-->', () => [headFor(route), preload].filter(Boolean).join('\n    '))
    .replace('<!--app-->', () => render(route))
  const file = join('dist', route.path.endsWith('.html') ? route.path : join(route.path, 'index.html'))
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, html)
  console.log(`${file}  ${(html.length / 1024).toFixed(1)} kB`)
}

const pages = ROUTES.filter((r) => r.id !== 'missing')
const site = headFor(pages[0]).match(/rel="canonical" href="([^"]+)"/)[1]
writeFileSync(
  'dist/sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map((r) => `  <url><loc>${site}${r.path}</loc></url>`).join('\n')}\n</urlset>\n`,
)
writeFileSync('dist/robots.txt', `User-agent: *\nAllow: /\nSitemap: ${site}sitemap.xml\n`)
rmSync('dist-ssr', { recursive: true, force: true })
