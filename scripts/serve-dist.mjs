/**
 * A tiny static server over dist/, behaving like the real hosts: folders have an index, unknown addresses get 404.html.
 *   node scripts/serve-dist.mjs 5191            the site at the root, as on Vercel
 *   node scripts/serve-dist.mjs 5191 /gokhans/  under a folder, as on GitHub Pages
 */
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join, normalize, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const DIST = fileURLToPath(new URL('../dist', import.meta.url))
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml',
  '.pdf': 'application/pdf',
}

export function serveDist(port, base = '/') {
  const server = createServer(async (req, res) => {
    const send = (code, file, body) =>
      res.writeHead(code, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(body)
    const { pathname } = new URL(req.url, 'http://localhost')
    const path = decodeURIComponent(pathname)
    if (path.startsWith(base)) {
      const file = normalize(join(DIST, path.slice(base.length)))
      if (file === DIST || resolve(file).startsWith(DIST + sep)) {
        const target = path.endsWith('/') ? join(file, 'index.html') : file
        try {
          return send(200, target, await readFile(target))
        } catch (e) {
          if (e.code === 'EISDIR') return res.writeHead(308, { location: `${pathname}/` }).end()
        }
      }
    }
    send(404, '404.html', await readFile(join(DIST, '404.html')).catch(() => 'not found'))
  })
  return new Promise((done, fail) => server.once('error', fail).listen(port, '127.0.0.1', () => done(server)))
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [port = '5191', base] = process.argv.slice(2)
  await serveDist(Number(port), base)
  console.log(`http://127.0.0.1:${port}${base ?? '/'}`)
}
