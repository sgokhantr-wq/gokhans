/**
 * Opens a running copy of the site in a real browser, walks down every page and reports anything wrong:
 * errors, missing files, sideways scrolling, 3D that did not start, and old addresses that lead nowhere.
 *   node scripts/check-live.mjs                          the published site
 *   node scripts/check-live.mjs http://127.0.0.1:5191/   a local copy
 */
import { chromium } from 'playwright-core'

const BASE = process.argv[2] ?? 'https://gokhans.vercel.app/'
const CHROME = process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const SIZES = [
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
]
const PAGES = ['', 'demos/', 'work/', 'about/', 'no-such-page']
/** Addresses from earlier versions of the site, and where they should lead now. */
const MOVED = {
  '#/fieldops': 'work/',
  '#/portfolio': 'work/',
  '#/centaurus': 'work/#assistant',
  '#/live-demo': 'demos/#plan',
  '#/skills': 'about/#skills',
  '#/contact': '#contact',
  '#ask': 'demos/#ask',
}

/** Some hosts add a closing slash, so an address counts as the same with or without one. */
const same = (a, b) => a.replace(/\/$/, '') === b.replace(/\/$/, '')

const problems = []
const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--enable-gpu', '--ignore-gpu-blocklist'] })

async function walk(path, viewport) {
  const name = `${path || 'home'} at ${viewport.width}px`
  const page = await browser.newPage({ viewport })
  page.on('pageerror', (e) => problems.push(`${name}: ${e.message}`))
  page.on('console', (m) => {
    if (m.type() === 'error' && path !== 'no-such-page') problems.push(`${name}: ${m.text()}`)
  })
  page.on('response', (r) => {
    if (r.status() >= 400 && !(path === 'no-such-page' && same(r.url(), BASE + path))) problems.push(`${name}: ${r.status()} ${r.url()}`)
  })
  const answer = await page.goto(BASE + path, { waitUntil: 'load' })
  const expected = path === 'no-such-page' ? 404 : 200
  if (answer.status() !== expected) problems.push(`${name}: answered ${answer.status()}, expected ${expected}`)
  const seen = await page.evaluate(async () => {
    document.documentElement.style.scrollBehavior = 'auto'
    for (let y = 0; y < document.body.scrollHeight; y += 500) {
      scrollTo(0, y)
      await new Promise((r) => setTimeout(r, 150))
    }
    const started = Date.now()
    const waiting = () => [...document.querySelectorAll('canvas')].filter((c) => !('live' in c.dataset))
    while (waiting().length && Date.now() - started < 15000) await new Promise((r) => setTimeout(r, 200))
    return {
      canvases: document.querySelectorAll('canvas').length,
      asleep: waiting().length,
      sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      broken: [...document.images].filter((i) => i.complete && !i.naturalWidth).map((i) => i.src),
    }
  })
  if (seen.asleep) problems.push(`${name}: ${seen.asleep} of ${seen.canvases} 3D scenes did not start`)
  if (seen.sideways > 0) problems.push(`${name}: scrolls sideways by ${seen.sideways}px`)
  for (const src of seen.broken) problems.push(`${name}: picture missing, ${src}`)
  console.log(`${name}: ${seen.canvases} scenes`)
  await page.close()
}

async function follow(from, to) {
  const page = await browser.newPage()
  await page.goto(BASE + from, { waitUntil: 'load' })
  await page.waitForURL(BASE + to, { timeout: 5000 }).catch(() => problems.push(`${from} led to ${page.url()}, expected ${BASE + to}`))
  await page.close()
}

try {
  // The demos page runs six scenes, so its two sizes take turns. The rest is lighter.
  await Promise.all([
    (async () => {
      for (const size of SIZES) await walk('demos/', size)
    })(),
    ...PAGES.filter((path) => path !== 'demos/').flatMap((path) => SIZES.map((size) => walk(path, size))),
    ...Object.entries(MOVED).map(([from, to]) => follow(from, to)),
  ])
} finally {
  await browser.close()
}
console.log(problems.length ? `\n${problems.length} problems\n${problems.join('\n')}` : '\nNo problems.')
process.exitCode = problems.length ? 1 : 0
