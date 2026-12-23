/**
 * Drops 384 blocks into five heaps, lets them settle, and writes down where each one came to rest.
 * The result is committed (src/strengths/heaps.ts), so this only runs again if the heaps should change:
 *   npm install --no-save @dimforge/rapier3d-compat
 *   node scripts/heaps.mjs
 */
import { writeFileSync } from 'node:fs'
import RAPIER from '@dimforge/rapier3d-compat'

const HEAPS = [
  { x: -9.6, z: -3.6, blocks: 88 },
  { x: 0.4, z: -5.2, blocks: 100 },
  { x: 10, z: -2.8, blocks: 78 },
  { x: -4.6, z: 5, blocks: 64 },
  { x: 6.2, z: 5.6, blocks: 54 },
]
const SIZE = 0.92
/** What 1 becomes when a turn is stored in 16 bits. */
const ONE = 2 ** 15 - 1

let seed = 7
const random = () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

await RAPIER.init()
const world = new RAPIER.World({ x: 0, y: -22, z: 0 })
world.createCollider(RAPIER.ColliderDesc.cuboid(80, 0.5, 80).setTranslation(0, -0.5, 0).setFriction(1))
const half = SIZE / 2 - 0.05
const heaps = HEAPS.map(() => [])
for (let step = 0; step < 60 * 16; step++) {
  if (step % 6 === 0) {
    HEAPS.forEach((heap, h) => {
      if (heaps[h].length >= heap.blocks) return
      const [u, v, w] = [random(), random() * Math.PI * 2, random() * Math.PI * 2]
      const turn = { x: Math.sqrt(1 - u) * Math.sin(v), y: Math.sqrt(1 - u) * Math.cos(v), z: Math.sqrt(u) * Math.sin(w), w: Math.sqrt(u) * Math.cos(w) }
      const body = world.createRigidBody(
        RAPIER.RigidBodyDesc.dynamic()
          .setTranslation(heap.x + (random() - 0.5) * 2.2, 7.5, heap.z + (random() - 0.5) * 2.2)
          .setRotation(turn)
          .setAngularDamping(0.8),
      )
      world.createCollider(RAPIER.ColliderDesc.roundCuboid(half, half, half, 0.05).setFriction(0.85).setRestitution(0.02), body)
      heaps[h].push(body)
    })
  }
  world.step()
}

const all = heaps.flat()
const out = new Int16Array(all.length * 7)
let fast = 0
all.forEach((body, i) => {
  const p = body.translation()
  const q = body.rotation()
  const v = body.linvel()
  if (Math.hypot(v.x, v.y, v.z) > 0.05) fast++
  out.set([p.x * 1000, p.y * 1000, p.z * 1000, q.x * ONE, q.y * ONE, q.z * ONE, q.w * ONE].map(Math.round), i * 7)
})
const tops = heaps.map((heap, h) => [HEAPS[h].x, +(Math.max(...heap.map((b) => b.translation().y)) + 0.6).toFixed(2), HEAPS[h].z])
const xs = all.map((b) => b.translation().x)
const zs = all.map((b) => b.translation().z)
console.log({ blocks: all.length, moving: fast, tops, x: [Math.min(...xs), Math.max(...xs)], z: [Math.min(...zs), Math.max(...zs)] })

const text = Buffer.from(out.buffer).toString('base64')
writeFileSync(
  'src/strengths/heaps.ts',
  `/** Written by scripts/heaps.mjs. Where ${all.length} dropped blocks came to rest: x, y, z in thousandths, then the turn as a quaternion. */
export const HEAP_TOPS: [number, number, number][] = ${JSON.stringify(tops)}

export const HEAPS =
  '${text}'
`,
)
