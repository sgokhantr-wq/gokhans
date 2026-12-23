/**
 * Photographs the 3D scenes: the town at night, the blocks, one picture per demo, and the link preview.
 *   npm run stills            all of them
 *   npm run stills night og   only these
 * The pictures are committed, so building the site does not need a browser.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'

const CHROME = process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const DEMO = { w: 1200, h: 800 }
const BLOCKS = { w: 940, h: 700, run: blocks }

/** Each runs in a blank page that has one canvas, `c`. */
const SHOTS = {
  day: { w: 2000, h: 1000, run: town, hour: 6, clear: [0.45, 0.8] },
  night: { w: 2000, h: 1000, run: town, hour: 20.4, clear: [0.5, 0.97] },
  'night-tall': { w: 900, h: 1300, run: town, hour: 20.4, clear: [0.6, 0.93] },
  ...Object.fromEntries(['mess', 'system', 'tools', 'workflow', 'growth'].map((id, step) => [id, { ...BLOCKS, step }])),
  plan: {
    ...DEMO,
    async run(c) {
      const [{ mountStacks }, p] = await Promise.all([import('/src/demos/capacity/scene.ts'), import('/src/demos/capacity/plan.ts')])
      const label = () => document.createElement('i')
      const plan = Object.fromEntries(p.TASKS.map((t) => [t.id, t.due]))
      mountStacks(c, { days: new Map(), over: new Map(), glass: label(), tip: label() }, true).show(p.TASKS, plan, 32)
    },
  },
  build: {
    ...DEMO,
    async run(c) {
      const { mountConnector } = await import('/src/demos/connector/scene.ts')
      mountConnector(c, new Map(), true).pull(1)
    },
  },
  field: {
    ...DEMO,
    async run(c) {
      const { mountRoof } = await import('/src/demos/rooftop/scene.ts')
      mountRoof(c, () => 0, true).go(2.5)
    },
  },
  pay: {
    ...DEMO,
    async run(c) {
      const [{ mountLedger }, l] = await Promise.all([import('/src/demos/ledger/scene.ts'), import('/src/demos/ledger/ledger.ts')])
      mountLedger(c, true).show(l.papersOf(l.next(l.next(l.newDeal()))), false)
    },
  },
  ask: {
    ...DEMO,
    async run(c) {
      const [{ mountAudience }, r] = await Promise.all([import('/src/demos/records/scene.ts'), import('/src/demos/records/records.ts')])
      mountAudience(c, document.createElement('i'), true).ask(r.ask(r.QUESTIONS[1]).found.map((e) => e.id))
    },
  },
  og: { w: 1200, h: 630, run: town, hour: 18.05, clear: [0.55, 1.02], words: true, type: 'jpeg' },
}

async function blocks(c, { step }) {
  const { mountBlocks } = await import('/src/strengths/scene.ts')
  mountBlocks({ canvas: c, labels: [], still: true, covered: () => 0 }).go(step)
}

async function town(c, { hour, clear, words }) {
  const [{ mountDay }, { timetable, PLANNED }] = await Promise.all([import('/src/demos/day/scene.ts'), import('/src/demos/day/plan.ts')])
  const day = mountDay({
    canvas: c,
    pins: new Map(),
    day: timetable(PLANNED),
    clear: () => clear.map((part) => part * innerHeight),
    on: { hour() {}, ready() {} },
  })
  day.setHour(hour, { glide: false })
  if (words) {
    document.body.insertAdjacentHTML(
      'beforeend',
      `<div style="position:absolute;inset:0;padding:64px 72px;color:#fff;background:linear-gradient(#14306b 0,rgb(20 48 107/.55) 45%,transparent 62%)">
        <div style="font-size:78px;font-weight:640;letter-spacing:-.03em;line-height:1">Gokhan Sahin</div>
        <div style="margin-top:20px;font-size:35px;line-height:1.25">I design the systems and tools growing companies run on.</div>
      </div>`,
    )
  }
}

const wanted = process.argv.slice(2)
const names = Object.keys(SHOTS).filter((n) => !wanted.length || wanted.includes(n))
mkdirSync('public/stills', { recursive: true })
const server = await createServer({ server: { host: '127.0.0.1', port: 5198, strictPort: true }, logLevel: 'error' })
await server.listen()
const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--enable-gpu', '--ignore-gpu-blocklist'] })
try {
  const shoot = async (name) => {
    const { w, h, run, type = 'webp', ...rest } = SHOTS[name]
    const page = await browser.newPage({ viewport: { width: w, height: h } })
    page.on('pageerror', (e) => console.error(name, e.message))
    await page.route('**/__still', (r) =>
      r.fulfill({
        contentType: 'text/html',
        body: `<!doctype html><html data-still="${type === 'jpeg' ? 1 : 1.5}"><body style="margin:0;background:none!important"><canvas style="display:block;width:100vw;height:100vh"></canvas></body></html>`,
      }),
    )
    await page.goto('http://127.0.0.1:5198/__still')
    await page.evaluate(
      async ([source, options]) => {
        await import('/src/styles/index.css')
        document.body.style.setProperty('background', 'none', 'important')
        await document.fonts.load('640 40px "Schibsted Grotesk Variable"', 'Order 12')
        // A method (`async run(c) {…}`) only parses inside an object, a function also on its own.
        const run = source.startsWith('async function') ? new Function(`return ${source}`)() : new Function(`return ({${source}}).run`)()
        await run(document.querySelector('canvas'), options)
      },
      [run.toString(), rest],
    )
    await page.waitForTimeout(3200)
    const png = await page.screenshot({ type: 'png', omitBackground: type === 'webp' })
    const encoded = await page.evaluate(
      async ([data, kind]) => {
        const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${data}`)).blob())
        const canvas = new OffscreenCanvas(image.width, image.height)
        canvas.getContext('2d').drawImage(image, 0, 0)
        const bytes = new Uint8Array(await (await canvas.convertToBlob({ type: `image/${kind}`, quality: 0.86 })).arrayBuffer())
        let text = ''
        for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
        return btoa(text)
      },
      [png.toString('base64'), type],
    )
    const file = name === 'og' ? 'public/og.jpg' : `public/stills/${name}.webp`
    const bytes = Buffer.from(encoded, 'base64')
    writeFileSync(file, bytes)
    console.log(`${file}  ${(bytes.length / 1024).toFixed(0)} kB`)
    await page.close()
  }
  // Three at a time: quick, without starving the graphics card.
  for (let i = 0; i < names.length; i += 3) await Promise.all(names.slice(i, i + 3).map(shoot))
} finally {
  await browser.close()
  await server.close()
}
