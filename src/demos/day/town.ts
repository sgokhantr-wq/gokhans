/** The miniature town: ground, streets, buildings, trees, lamps and the crane. All shapes are built here. */
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  ConeGeometry,
  DoubleSide,
  DynamicDrawUsage,
  ExtrudeGeometry,
  Group,
  IcosahedronGeometry,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  PlaneGeometry,
  Quaternion,
  Shape,
  Vector3,
  type Texture,
} from 'three'
import { Mold, glowTexture, painted, seeded, smooth } from '../../three/kit.ts'
import { AVENUES, CROSS_STREETS, PLACES, ROAD } from './roads.ts'
import type { Sky } from './sky.ts'

const X = { from: -72, to: 72 }
const Z = { from: -46, to: 26 }

const C = {
  land: '#c3b68f',
  grass: '#8fab68',
  lawn: '#9dba74',
  walk: '#d6d8d6',
  lot: '#8d97a3',
  road: '#5d6876',
  dirt: '#c7a679',
  white: '#f2f3f1',
  glass: '#3c5878',
}

type Footprint = [x: number, z: number, w: number, d: number]

function ground(prints: Footprint[], detail: number): Texture {
  const W = 4096 * detail
  const H = W / 2
  const s = W / (X.to - X.from)
  const px = (x: number) => (x - X.from) * s
  const pz = (z: number) => (z - Z.from) * s
  return painted(
    W,
    H,
    (c) => {
      const box = (x: number, z: number, w: number, d: number, color: string, r = 0) => {
        c.fillStyle = color
        c.beginPath()
        c.roundRect(px(x - w / 2), pz(z - d / 2), w * s, d * s, r * s)
        c.fill()
      }
      c.fillStyle = C.land
      c.fillRect(0, 0, W, H)
      // Large soft patches keep the open land from looking like one flat sheet.
      const rnd = seeded(4)
      for (let i = 0; i < 60; i++) {
        const [x, y, r] = [rnd() * W, rnd() * H, (3 + rnd() * 9) * s]
        const g = c.createRadialGradient(x, y, 0, x, y, r)
        g.addColorStop(0, i % 2 ? 'rgba(160,165,105,.28)' : 'rgba(225,208,165,.3)')
        g.addColorStop(1, 'rgba(0,0,0,0)')
        c.fillStyle = g
        c.fillRect(x - r, y - r, r * 2, r * 2)
      }
      // Blocks between the streets
      const [front, back] = AVENUES
      const edges = [-72, ...CROSS_STREETS, 72]
      for (let i = 1; i < edges.length; i++) {
        const a = edges[i - 1] + ROAD.width / 2
        const b = edges[i] - ROAD.width / 2
        box((a + b) / 2, (front + back) / 2, b - a, front - back - ROAD.width, C.walk, 0.9)
        box((a + b) / 2, back - ROAD.width / 2 - 17, b - a, 34, C.walk, 0.9)
        box((a + b) / 2, (front + back) / 2, b - a - 1.3, front - back - ROAD.width - 1.3, C.lawn, 0.5)
        box((a + b) / 2, back - ROAD.width / 2 - 17, b - a - 1.3, 32.7, C.grass, 0.5)
      }
      box(0, front + ROAD.width / 2 + 0.65, 144, 1.3, C.walk)
      box(0, front + ROAD.width / 2 + 9.5, 144, 16.4, C.lawn)
      // Paved lots, dirt, a pool
      box(-28, 2.7, 25.5, 6.4, C.lot, 0.3)
      box(-0.6, 3.6, 7.4, 4.8, C.lot, 0.3)
      box(7.9, 3.6, 7.6, 4.8, C.lot, 0.3)
      box(21.6, -2, 14.8, 15, C.dirt, 0.6)
      box(17.5, 3.6, 7.6, 4.8, '#a99f92', 0.3)
      box(45, 2.8, 23, 6.4, C.lot, 0.3)
      box(5.8, -15.6, 8.6, 4.6, C.lot, 0.3)
      box(-10, -17.4, 3.4, 2.4, '#e7e2d6', 1.1)
      box(-10, -17.4, 2.6, 1.6, '#45b8cf', 0.8)
      box(-9.4, 3.8, 4.4, 3.2, '#c98a5e', 0.4)
      // Streets
      const road = (x: number, z: number, w: number, d: number) => box(x, z, w, d, C.road)
      for (const z of AVENUES) road(0, z, 144, ROAD.width)
      for (const x of CROSS_STREETS) road(x, (front + Z.from) / 2, ROAD.width, front - Z.from)
      for (const p of Object.values(PLACES)) {
        const up = p.gate.z - ROAD.width / 2
        road(p.gate.x, (up + p.aisle) / 2, 1.9, up - p.aisle + 1.2)
      }
      c.strokeStyle = 'rgba(255,255,255,.75)'
      c.lineWidth = 0.09 * s
      c.setLineDash([1.1 * s, 0.9 * s])
      for (const z of AVENUES) {
        c.beginPath()
        for (let i = 1; i < edges.length; i++) {
          c.moveTo(px(edges[i - 1] + 2.6), pz(z))
          c.lineTo(px(edges[i] - 2.6), pz(z))
        }
        c.stroke()
      }
      for (const x of CROSS_STREETS) {
        c.beginPath()
        c.moveTo(px(x), pz(front - 2.6))
        c.lineTo(px(x), pz(back + 2.6))
        c.moveTo(px(x), pz(back - 2.6))
        c.lineTo(px(x), pz(Z.from))
        c.stroke()
      }
      c.setLineDash([])
      // Crosswalks
      c.fillStyle = 'rgba(255,255,255,.8)'
      for (const z of AVENUES) {
        for (const x of CROSS_STREETS) {
          for (let i = -1.25; i <= 1.3; i += 0.5) {
            for (const side of [-1, 1]) {
              c.fillRect(px(x + side * 2.2 - 0.32), pz(z + i - 0.12), 0.64 * s, 0.24 * s)
              if (side < 0 || z !== front) c.fillRect(px(x + i - 0.12), pz(z + side * 2.2 - 0.32), 0.24 * s, 0.64 * s)
            }
          }
        }
      }
      // Parking lines
      c.fillStyle = 'rgba(255,255,255,.65)'
      for (const p of Object.values(PLACES)) {
        const step = p.slots[1].x - p.slots[0].x
        for (let i = 0; i <= 4; i++) {
          c.fillRect(px(p.slots[0].x + (i - 0.5) * step) - 0.04 * s, pz(p.slots[0].z - 1), 0.08 * s, 2 * s)
        }
      }
      // Soft contact shadows around every building
      c.fillStyle = c.shadowColor = 'rgba(28,34,62,.5)'
      c.shadowBlur = 1.5 * s
      for (const [x, z, w, d] of prints) c.fillRect(px(x - w / 2), pz(z - d / 2), w * s, d * s)
      c.shadowBlur = 0
    },
    8,
  )
}

/** Thin leaves on a slightly bent trunk. */
function palm(): BufferGeometry {
  const m = new Mold()
  for (let i = 0; i < 5; i++) {
    m.rod(0.1 - i * 0.008, 0.95, '#9c8465', 0.05 * i * i * 0.35, i * 0.9, 0, { rz: -0.05 * i * 0.4 }, 7, 0.092 - i * 0.008)
  }
  const top = { x: 0.3, y: 4.5 }
  for (let k = 0; k < 11; k++) {
    const angle = (k / 11) * Math.PI * 2 + (k % 2) * 0.2
    const droop = 0.7 + (k % 3) * 0.22
    const verts: number[] = []
    const at = (t: number) => {
      const reach = 1.75 * t
      return [reach, 0.62 * Math.sin(t * 1.5) - droop * t * t * 1.35, 0.17 * Math.sin(Math.min(1, t * 1.05) * Math.PI) + 0.02]
    }
    for (let i = 0; i < 5; i++) {
      const [x0, y0, w0] = at(i / 5)
      const [x1, y1, w1] = at((i + 1) / 5)
      verts.push(x0, y0, -w0, x1, y1, -w1, x1, y1, w1, x0, y0, -w0, x1, y1, w1, x0, y0, w0)
    }
    const leaf = new BufferGeometry()
    leaf.setAttribute('position', new BufferAttribute(new Float32Array(verts), 3))
    leaf.computeVertexNormals()
    m.add(leaf, k % 2 ? '#6d9a58' : '#5b8a50', { x: top.x, y: top.y, ry: angle })
  }
  return m.geometry()
}

function tree(): BufferGeometry {
  const m = new Mold()
  m.rod(0.09, 0.8, '#8a6d50', 0, 0, 0, {}, 7)
  const blob = (r: number, x: number, y: number, z: number, color: string) => {
    const g = new IcosahedronGeometry(r, 2)
    m.add(g, color, { x, y, z, scale: [1, 0.92, 1] })
  }
  blob(0.78, 0, 1.4, 0, '#7da163')
  blob(0.55, 0.45, 1.15, 0.2, '#739858')
  blob(0.5, -0.42, 1.2, -0.12, '#88ac6b')
  return m.geometry()
}

/** One rooftop air conditioner, the thing half the crews are here for. */
export function rooftopUnit(m: Mold, x: number, y: number, z: number, scale = 1, ry = 0, body = '#e3e8ea') {
  const s = scale
  const cos = Math.cos(ry)
  const sin = Math.sin(ry)
  const at = (dx: number, dz: number) => [x + (dx * cos + dz * sin) * s, z + (-dx * sin + dz * cos) * s] as const
  m.box(1.5 * s, 0.1 * s, 0.95 * s, '#8b949c', x, y, z, { ry })
  m.box(1.42 * s, 0.62 * s, 0.88 * s, body, x, y + 0.1 * s, z, { ry })
  for (const dx of [-0.34, 0.34]) {
    const [fx, fz] = at(dx, 0)
    m.rod(0.27 * s, 0.07 * s, '#4b5663', fx, y + 0.72 * s, fz, {}, 14)
  }
  const [vx, vz] = at(0.36, 0.445)
  m.box(0.55 * s, 0.4 * s, 0.02 * s, '#9aa5ae', vx, y + 0.2 * s, vz, { ry })
}

/** Everything about the crane that depends on the time of day. */
const LIFT = {
  base: { x: 26.6, z: -9 },
  height: 16.5,
  // Turn is measured from east, towards the south. Reach is the trolley's distance from the mast.
  staged: { turn: 1.72, reach: 9.3, drop: 0.95 },
  placed: { turn: 2.72, reach: 8.6, drop: 11.4 },
}

export interface Town {
  root: Group
  /** Matches lamps, windows, glass and the crane to the hour. */
  update: (hour: number, sky: Sky) => void
}

export function buildTown(detail: number): Town {
  const root = new Group()
  const matte = new MeshLambertMaterial({ vertexColors: true })
  const leafy = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide })
  const m = new Mold()
  const prints: Footprint[] = []
  const rnd = seeded(11)

  /* Windows are one instanced plane. Each has its own moment to switch on. */
  const panes: { at: Matrix4; seed: number }[] = []
  const face = { south: 0, east: Math.PI / 2, west: -Math.PI / 2 }
  const pane = (x: number, y: number, z: number, w: number, h: number, dir: keyof typeof face, seed = rnd()) => {
    const at = new Matrix4().compose(
      new Vector3(x, y, z),
      new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), face[dir]),
      new Vector3(w, h, 1),
    )
    panes.push({ at, seed })
  }
  const facade = (
    x: number, z: number, w: number, d: number,
    o: { from?: number; floors: number; rise: number; gap?: number; wide?: number; tall?: number; seed?: () => number },
  ) => {
    const { from = 0.35, floors, rise, gap = 0.95, wide = 0.55, tall = 0.7 } = o
    for (let f = 0; f < floors; f++) {
      const y = from + f * rise + (rise * tall) / 2
      const run = (len: number, put: (offset: number) => void) => {
        const n = Math.max(1, Math.floor((len - 0.5) / gap))
        for (let i = 0; i < n; i++) put((i - (n - 1) / 2) * gap)
      }
      run(w, (k) => pane(x + k, y, z + d / 2 + 0.015, wide, rise * tall, 'south', o.seed?.()))
      run(d, (k) => pane(x + w / 2 + 0.015, y, z + k, wide, rise * tall, 'east', o.seed?.()))
      run(d, (k) => pane(x - w / 2 - 0.015, y, z + k, wide, rise * tall, 'west', o.seed?.()))
    }
  }
  const block = (x: number, z: number, w: number, d: number, h: number, wall: string, roof = '#d5d9dc') => {
    m.box(w, h, d, wall, x, 0, z, { grounded: true })
    m.box(w + 0.12, 0.16, d + 0.12, wall, x, h, z)
    m.box(w - 0.3, 0.02, d - 0.3, roof, x, h + 0.16, z)
    prints.push([x, z, w, d])
  }

  /* Headquarters: a workshop with a sawtooth roof, and the office beside it */
  {
    const [x, z, w, d, h] = [-31.4, -4.9, 12, 8, 2.7]
    m.box(w, h, d, '#eceef0', x, 0, z, { grounded: true })
    prints.push([x, z, w, d])
    for (let i = 0; i < 4; i++) {
      const tooth = new Shape()
      tooth.moveTo(0, 0)
      tooth.lineTo(3, 0)
      tooth.lineTo(3, 1.35)
      tooth.closePath()
      m.add(new ExtrudeGeometry(tooth, { depth: d, bevelEnabled: false }), i % 2 ? '#cfd6dc' : '#d8dee3', {
        x: x - w / 2 + i * 3, y: h, z: z - d / 2,
      })
      for (let k = 0; k < 4; k++) pane(x - w / 2 + (i + 1) * 3 + 0.02, h + 0.72, z - 3 + k * 2, 1.6, 0.9, 'east', 0.05)
      const dx = x - w / 2 + 1.5 + i * 3
      m.box(2.05, 2, 0.08, '#f7f8f8', dx, 0.02, z + d / 2)
      for (let k = 1; k < 7; k++) m.box(1.9, 0.03, 0.02, '#c5ccd2', dx, k * 0.28, z + d / 2 + 0.05)
      if (i === 1) {
        m.box(1.85, 1.75, 0.03, '#2b3444', dx, 0.02, z + d / 2 + 0.06)
        pane(dx, 0.85, z + d / 2 + 0.09, 1.7, 1.55, 'south', 0.02)
      }
    }
    block(-19.6, -5.2, 5.8, 6.2, 4.2, '#f4f1ea')
    facade(-19.6, -5.2, 5.8, 6.2, { floors: 3, rise: 1.35, gap: 0.82, wide: 0.62, seed: () => 0.03 + rnd() * 0.5 })
    m.box(1.9, 0.1, 1.1, '#5b6cf0', -19.6, 1.42, -1.7)
    rooftopUnit(m, -20.6, 4.38, -5.6)
    rooftopUnit(m, -18.4, 4.38, -5.4)
    // Things that collect in every yard
    for (const [px, pz, n] of [[-36.6, 0.3, 3], [-35.4, 0.2, 2], [-24.6, 0.4, 4], [-23.4, 0.3, 2]]) {
      for (let k = 0; k < n; k++) {
        m.box(0.95, 0.05, 0.8, '#b98f5c', px, k * 0.42, pz)
        m.box(0.85, 0.32, 0.7, k % 2 ? '#d9c39b' : '#c4d0d8', px, k * 0.42 + 0.06, pz)
      }
    }
  }

  /* School */
  block(-5.4, -6.4, 12.6, 5, 2, '#c97c5d', '#dcd7cf')
  block(-10, -0.9, 3.5, 6, 2, '#c97c5d', '#dcd7cf')
  facade(-5.4, -6.4, 12.6, 5, { floors: 1, rise: 1.5, gap: 1.05, wide: 0.75 })
  facade(-10, -0.9, 3.5, 6, { floors: 1, rise: 1.5, gap: 1.05, wide: 0.75 })
  m.box(2.2, 0.12, 1.3, C.white, -3, 1.5, -3.4).rod(0.05, 1.5, C.white, -3.9, 0, -2.9).rod(0.05, 1.5, C.white, -2.1, 0, -2.9)
  rooftopUnit(m, -8, 2.18, -6.4)
  rooftopUnit(m, -4.6, 2.18, -6.7)
  rooftopUnit(m, -1.2, 2.18, -6.2)
  rooftopUnit(m, -10, 2.18, -1.4, 1, Math.PI / 2)
  m.rod(0.045, 4.4, '#e8ecef', -6.6, 0, 0.4)
  m.box(0.95, 0.58, 0.03, '#f0523d', -6.1, 3.7, 0.4)
  for (const [bx, bz, color] of [[-9.9, 3.4, '#f9b522'], [-9, 4.2, '#5b6cf0'], [-10.3, 4.5, '#12a594']] as const) {
    m.add(new ConeGeometry(0.34, 0.6, 5), color, { x: bx, y: 0.3, z: bz })
  }

  /* Clinic */
  block(7.4, -3.4, 7.2, 6.6, 4.9, C.white)
  facade(7.4, -3.4, 7.2, 6.6, { floors: 4, rise: 1.18, gap: 0.86, wide: 0.6, tall: 0.62 })
  m.box(1.5, 5.6, 0.5, '#2f9c93', 5.1, 0, 0, { grounded: true })
  m.box(0.75, 0.2, 0.06, C.white, 5.1, 4.72, 0.27).box(0.2, 0.75, 0.06, C.white, 5.1, 4.45, 0.27)
  m.box(2.6, 0.12, 1.2, '#2f9c93', 8.2, 1.35, 0.4)
  rooftopUnit(m, 6.4, 5.08, -4.4, 1.1)
  rooftopUnit(m, 9, 5.08, -3.2, 1.1)

  /* Tower going up: three finished floors, four open ones */
  {
    const [x, z, w, d, rise] = [19.6, -5.4, 8.6, 7.4, 1.42]
    prints.push([x, z, w, d])
    for (let f = 0; f <= 7; f++) m.box(w, 0.2, d, '#d0d1cf', x, f * rise, z)
    for (let f = 0; f < 7; f++) {
      for (const cx of [-1, -0.34, 0.34, 1]) {
        for (const cz of [-1, 0, 1]) m.box(0.26, rise - 0.2, 0.26, '#bfc1c0', x + cx * (w / 2 - 0.35), f * rise + 0.2, z + cz * (d / 2 - 0.35))
      }
      m.box(1.6, rise - 0.2, 1.6, '#a9adb0', x - 1, f * rise + 0.2, z - 1.2)
    }
    m.box(w - 0.1, rise * 3, d - 0.1, '#6f8ba6', x, 0.02, z, { grounded: true })
    facade(x, z, w - 0.08, d - 0.08, { from: 0.28, floors: 3, rise, gap: 0.98, wide: 0.86, tall: 0.78, seed: () => 0.2 + rnd() * 0.75 })
    // Bright duct runs under the open floors
    for (let f = 3; f < 6; f++) {
      m.box(w - 1.2, 0.3, 0.42, '#e6eaec', x, f * rise + rise - 0.42, z + 2.2)
      m.box(0.42, 0.3, 3.4, '#e6eaec', x + 2.4, f * rise + rise - 0.42, z + 0.6)
    }
    for (let k = 0; k < 5; k++) m.rod(0.13, 3.2, k % 2 ? '#aeb6bd' : '#c9ced2', 27.4 + (k % 3) * 0.3, 0.14 + Math.floor(k / 3) * 0.24, 1.2, { rx: Math.PI / 2, y: 0.14 + Math.floor(k / 3) * 0.24 })
    m.box(1.7, 1.1, 0.95, '#f9b522', 23.4, 0, 3.7)
    m.box(2.5, 1.15, 1.2, '#f2f3f1', 27.3, 0, -3.3)
    pane(27.3, 0.7, -2.68, 0.7, 0.5, 'south', 0.1)
  }

  /* Depot */
  block(44.2, -4.6, 19.4, 8.6, 3.1, '#d6dfe6')
  m.box(19.45, 0.5, 8.65, '#3f5fa8', 44.2, 2.3, -4.6)
  for (let i = 0; i < 6; i++) {
    const dx = 36.4 + i * 3.1
    m.box(1.75, 1.7, 0.1, '#f7f8f8', dx, 0.25, -0.26)
    if (i > 1 && i % 2) {
      m.box(1.35, 1.55, 3.6, '#f2f3f1', dx, 0.5, 1.7).box(1.2, 0.35, 3.3, '#4a5563', dx, 0.15, 1.7)
    }
  }
  for (let i = 0; i < 5; i++) rooftopUnit(m, 36.4 + i * 3.9, 3.28, -5.2 + (i % 2) * 1.6)

  /* Hotel */
  block(-2.6, -21, 11, 5, 8.2, '#ecd9b6')
  facade(-2.6, -21, 11, 5, { from: 0.4, floors: 6, rise: 1.3, gap: 0.98, wide: 0.58, tall: 0.62 })
  for (let f = 1; f < 6; f++) for (let k = 0; k < 10; k++) m.box(0.76, 0.05, 0.3, '#fbf7ee', -2.6 + (k - 4.5) * 0.98, 0.38 + f * 1.3, -18.4)
  m.box(3.2, 0.14, 1.5, '#b5533c', -2.6, 1.6, -17.8)
  rooftopUnit(m, -5, 8.38, -21.2, 1.15)
  rooftopUnit(m, -1.6, 8.38, -21, 1.15)
  m.rod(0.9, 1.2, '#e2e5e6', 1.5, 8.38, -21, {}, 18)

  /* The rest of town, plainer the further away it is */
  const near: [number, number, number, number, number, string][] = [
    [-22.5, -19.5, 8.6, 7, 3.3, '#e7ded0'], [-34, -20.5, 9.5, 8, 5.4, '#dbe1e5'], [-46, -20, 9, 7, 3, '#d9b79c'],
    [-46.5, -4.5, 8.5, 8, 3.8, '#e9e4d8'], [-58, -5, 9, 8, 5.2, '#d5dce2'],
    [17.8, -20, 6.8, 7, 6.8, '#dfe5e8'], [25.2, -20.5, 6.4, 8, 3.6, '#dcb08c'], [36.2, -20.4, 5.4, 6.4, 4.4, '#d7dee2'], [44.6, -20, 9, 7, 5.6, '#eee9de'],
    [55, -20, 9, 7, 3.4, '#d4dade'], [67.5, -4.5, 8, 8, 4.4, '#e6dccb'],
  ]
  for (const [x, z, w, d, h, wall] of near) {
    block(x, z, w, d, h, wall)
    facade(x, z, w, d, { floors: Math.max(1, Math.floor(h / 1.35)), rise: 1.3, gap: 1.05, wide: 0.58, tall: 0.6 })
    rooftopUnit(m, x - w * 0.2, h + 0.18, z - 0.5)
    if (w > 8.2) rooftopUnit(m, x + w * 0.22, h + 0.18, z + 0.4)
  }
  const walls = ['#e6e1d6', '#d9dfe3', '#dcc0a5', '#eceae4', '#cfd8dd', '#e4d3b8']
  for (let row = 0; row < 3; row++) {
    for (let x = -66 + row * 3; x < 70; x += 8.6 + rnd() * 3) {
      if (CROSS_STREETS.some((s) => Math.abs(s - x) < 5)) continue
      const [w, d] = [5 + rnd() * 3, 4.5 + rnd() * 2]
      const h = 2 + rnd() * rnd() * (Math.abs(x - 8) < 26 ? 11 : 5)
      const z = -31 - row * 8 - rnd() * 2
      block(x, z, w, d, h, walls[Math.floor(rnd() * walls.length)])
      if (row < 2) facade(x, z, w, d, { floors: Math.max(1, Math.floor(h / 1.4)), rise: 1.35, gap: 1.25, wide: 0.6, tall: 0.55 })
    }
  }
  root.add(m.mesh(matte))

  /* Crane */
  const crane = new Group()
  crane.position.set(LIFT.base.x, 0, LIFT.base.z)
  const jib = new Group()
  const trolley = new Group()
  const yellow = '#f2a71b'
  {
    const mast = new Mold()
    mast.box(2.2, 0.35, 2.2, '#b8bcbd')
    const h = LIFT.height
    for (const sx of [-0.32, 0.32]) for (const sz of [-0.32, 0.32]) mast.box(0.11, h, 0.11, yellow, sx, 0.3, sz)
    for (let y = 0.6; y < h; y += 0.72) {
      const lean = (Math.round(y / 0.72) % 2 ? 1 : -1) * 0.78
      mast.box(0.06, 0.95, 0.06, yellow, 0, y - 0.1, 0.32, { rz: lean }).box(0.06, 0.95, 0.06, yellow, 0.32, y - 0.1, 0, { rx: lean })
    }
    mast.box(0.95, 0.4, 0.95, '#d9dcdc', 0, h + 0.1, 0)
    crane.add(mast.mesh(matte))

    const arm = new Mold()
    arm.box(0.62, 0.85, 0.75, C.white, 0.2, 0.25, 0.75)
    arm.box(0.1, 2.3, 0.1, yellow, 0, 0.4, 0)
    const lattice = (from: number, to: number) => {
      const len = to - from
      arm.box(len, 0.09, 0.09, yellow, from + len / 2, 0.3, -0.24).box(len, 0.09, 0.09, yellow, from + len / 2, 0.3, 0.24)
      arm.box(len, 0.09, 0.09, yellow, from + len / 2, 0.95, 0)
      for (let x = from + 0.35; x < to; x += 0.7) {
        const lean = Math.round(x / 0.7) % 2 ? 0.62 : -0.62
        arm.box(0.05, 0.85, 0.05, yellow, x, 0.25, 0.12, { rz: lean, rx: -0.33 }).box(0.05, 0.85, 0.05, yellow, x, 0.25, -0.12, { rz: lean, rx: 0.33 })
      }
    }
    lattice(-4.2, 13.5)
    arm.box(1.5, 1, 0.8, '#9aa3aa', -3.7, -0.45, 0)
    arm.box(8.9, 0.05, 0.05, '#7f8890', 4.35, 1.75, 0, { rz: -0.2 }).box(4.5, 0.05, 0.05, '#7f8890', -2.1, 1.78, 0, { rz: 0.42 })
    jib.add(arm.mesh(matte))
    jib.position.y = LIFT.height + 0.4
    crane.add(jib)
    trolley.add(new Mold().box(0.5, 0.16, 0.62, '#5d6876', 0, 0.1, 0).mesh(matte))
    jib.add(trolley)
  }
  const cable = new Mesh(new PlaneGeometry(0.06, 1).translate(0, -0.5, 0), new MeshBasicMaterial({ color: '#39424e', side: DoubleSide }))
  trolley.add(cable)
  root.add(crane)
  const cargo = new Mold()
  rooftopUnit(cargo, 0, 0, 0, 1.35)
  const unit = cargo.mesh(matte)
  root.add(unit)

  /* Palms, trees and street lamps */
  const plant = (shape: BufferGeometry, spots: [number, number, number][]) => {
    const mesh = new InstancedMesh(shape, leafy, spots.length)
    const q = new Quaternion()
    const up = new Vector3(0, 1, 0)
    spots.forEach(([x, z, s], i) => {
      mesh.setMatrixAt(i, new Matrix4().compose(new Vector3(x, 0, z), q.setFromAxisAngle(up, rnd() * 6.3), new Vector3(s, s * (0.92 + rnd() * 0.2), s)))
    })
    mesh.castShadow = mesh.receiveShadow = true
    root.add(mesh)
  }
  const palms: [number, number, number][] = []
  for (let x = -58; x < 66; x += 6.9) palms.push([x + rnd() * 0.8, 10.9, 0.95 + rnd() * 0.25])
  palms.push([-8.6, -15.4, 0.85], [-11.8, -16.2, 0.95], [-11.9, -19.4, 0.8], [2, -15, 0.8], [-15.8 - 1.2, -0.6, 0.8], [-22.6, -0.7, 0.75])
  plant(palm(), palms)
  const trees: [number, number, number][] = [
    [-12.1, 5.2, 0.9], [-7.3, 5.4, 0.8], [-5.2, 4.9, 0.7], [3.6, 5.3, 0.75], [11, -7.4, 0.9], [3.1, -8.3, 0.9], [2.4, -5.9, 0.75],
    [-16.6, 4.9, 0.9], [-15.9, -8.6, 1], [-24.4, -9, 0.95], [-38.6, -8.6, 1.1], [-39, -2, 0.9], [33.7, -8.4, 0.9], [33.7, 5.6, 0.8], [55.6, -9.2, 1], [56.6, 5.3, 0.9],
    [-15.9, -14.8, 1], [-17, -23.6, 1.1], [-28.4, -15.6, 0.9], [-40, -15.4, 1.1], [10.2, -20.4, 1], [10.4, -24, 0.9], [23.8, -15.2, 0.8], [34, -15.4, 1], [38.4, -15, 0.9], [49.4, -15.2, 1],
  ]
  // The park across the street. Nothing tall in front of the driveways, where the vans turn in.
  for (let i = 0; i < 90; i++) {
    const [x, z] = [-60 + rnd() * 124, 14.5 + rnd() * 24]
    const inTheWay = Object.values(PLACES).some((p) => p.gate.z === AVENUES[0] && Math.abs(p.gate.x - x) < 5.5)
    if (!inTheWay || z > 20) trees.push([x, z, 0.75 + rnd() * 0.45])
  }
  plant(tree(), trees)

  const lamps: [number, number, number][] = []
  for (let x = -54; x <= 62; x += 7.2) lamps.push([x, AVENUES[0] - ROAD.width / 2 - 0.45, 1])
  for (let x = -50; x <= 60; x += 9) lamps.push([x, AVENUES[1] + ROAD.width / 2 + 0.4, -1])
  for (const x of CROSS_STREETS) for (const z of [1.8, -4.6]) lamps.push([x + ROAD.width / 2 + 0.4, z, 0])
  const poles = new Mold()
  for (const [x, z, dir] of lamps) {
    poles.rod(0.045, 2.5, '#7a8592', x, 0, z, {}, 6)
    if (dir) poles.box(0.07, 0.06, 0.75, '#7a8592', x, 2.47, z + dir * 0.34)
    else poles.box(0.75, 0.06, 0.07, '#7a8592', x - 0.34, 2.47, z)
  }
  root.add(poles.mesh(matte, { cast: false }))

  const glow = glowTexture()
  const pool = new MeshBasicMaterial({ map: glow, color: '#ffbe6b', blending: AdditiveBlending, depthWrite: false, transparent: true, fog: false })
  const halo = pool.clone()
  const pools = new InstancedMesh(new PlaneGeometry(6.4, 6.4).rotateX(-Math.PI / 2), pool, lamps.length)
  const halos = new InstancedMesh(new PlaneGeometry(1.15, 1.15), halo, lamps.length)
  lamps.forEach(([x, z, dir], i) => {
    const [lx, lz] = dir ? [x, z + dir * 0.7] : [x - 0.7, z]
    pools.setMatrixAt(i, new Matrix4().makeTranslation(lx, 0.05, lz))
    halos.setMatrixAt(i, new Matrix4().makeTranslation(lx, 2.45, lz + 0.1))
  })
  pools.renderOrder = 1
  root.add(pools, halos)

  /* Windows */
  const night = { value: 0 }
  const paneMaterial = new MeshLambertMaterial({ color: C.glass })
  paneMaterial.onBeforeCompile = (shader) => {
    shader.uniforms.uNight = night
    shader.vertexShader = `attribute float aSeed;\nvarying float vSeed;\n${shader.vertexShader}`.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n  vSeed = aSeed;',
    )
    shader.fragmentShader = `uniform float uNight;\nvarying float vSeed;\n${shader.fragmentShader}`.replace(
      '#include <emissivemap_fragment>',
      `float lit = smoothstep(vSeed - 0.05, vSeed + 0.05, uNight * 0.5);
      vec3 warm = mix(vec3(1.0, 0.66, 0.30), vec3(1.0, 0.84, 0.58), fract(vSeed * 17.0));
      totalEmissiveRadiance += warm * lit * (0.75 + 0.45 * fract(vSeed * 41.0));`,
    )
  }
  const glassy = new InstancedMesh(new PlaneGeometry(1, 1), paneMaterial, panes.length)
  panes.forEach((p, i) => glassy.setMatrixAt(i, p.at))
  glassy.geometry.setAttribute('aSeed', new InstancedBufferAttribute(new Float32Array(panes.map((p) => p.seed)), 1))
  root.add(glassy)

  /* Ground */
  const floor = new Mesh(
    new PlaneGeometry(X.to - X.from, Z.to - Z.from).rotateX(-Math.PI / 2),
    new MeshLambertMaterial({ map: ground(prints, detail) }),
  )
  floor.position.set((X.from + X.to) / 2, 0, (Z.from + Z.to) / 2)
  floor.receiveShadow = true
  const land = new Mesh(new PlaneGeometry(700, 400).rotateX(-Math.PI / 2), new MeshLambertMaterial({ color: C.land }))
  land.position.set(0, -0.06, -90)
  const park = new Mesh(new PlaneGeometry(300, 80).rotateX(-Math.PI / 2), new MeshLambertMaterial({ color: C.lawn }))
  park.position.set(0, -0.03, Z.to + 38)
  park.receiveShadow = true
  root.add(floor, land, park)

  /* Cars that just pass through */
  const traffic = [
    { z: 8.8, speed: 30, phase: 4, color: '#e9ecee' }, { z: 8.8, speed: 30, phase: 47, color: '#9fb0bf' }, { z: 8.8, speed: 30, phase: 96, color: '#c4583f' },
    { z: 7.2, speed: -27, phase: 20, color: '#5d7f9e' }, { z: 7.2, speed: -27, phase: 78, color: '#f0eee7' }, { z: 7.2, speed: -27, phase: 118, color: '#3d4a5c' },
    { z: -11.2, speed: 24, phase: 33, color: '#d8c9a6' }, { z: -11.2, speed: 24, phase: 104, color: '#e9ecee' }, { z: -12.8, speed: -24, phase: 61, color: '#7f8f7c' }, { z: -12.8, speed: -24, phase: 8, color: '#c9ced2' },
  ]
  const car = new Mold()
  car.soft(1.45, 0.34, 0.62, 0.1, '#ffffff', 0, 0.14, 0).soft(0.82, 0.3, 0.54, 0.1, '#45566b', -0.08, 0.42, 0)
  for (const sx of [-0.45, 0.45]) for (const sz of [-0.27, 0.27]) car.rod(0.13, 0.1, '#20262f', sx, 0.08, sz, { rx: Math.PI / 2, y: 0.13 }, 10)
  const cars = new InstancedMesh(car.geometry(), new MeshLambertMaterial({ vertexColors: true }), traffic.length)
  cars.instanceMatrix.setUsage(DynamicDrawUsage)
  cars.castShadow = true
  cars.frustumCulled = false
  traffic.forEach((t, i) => cars.setColorAt(i, new Color(t.color)))
  root.add(cars)

  const place = new Matrix4()
  const flip = new Matrix4().makeRotationY(Math.PI)
  const baseGlass = new Color(C.glass)
  return {
    root,
    update(hour, sky) {
      night.value = sky.night
      pool.opacity = sky.night * 0.5
      halo.opacity = sky.night
      pools.visible = halos.visible = sky.night > 0.01
      paneMaterial.color.copy(baseGlass).lerp(sky.horizon, 0.35 * (1 - sky.night))

      traffic.forEach((t, i) => {
        const x = ((((t.phase + hour * t.speed) % 144) + 144) % 144) - 72
        place.makeTranslation(x, 0, t.z)
        if (t.speed < 0) place.multiply(flip)
        cars.setMatrixAt(i, place)
      })
      cars.instanceMatrix.needsUpdate = true

      /* The lift: hook on, up, across, down, hook off, swing away. */
      const { staged, placed, base } = LIFT
      const up = smooth(13.25, 13.75, hour)
      const over = smooth(13.6, 14.5, hour)
      const down = smooth(14.4, 14.9, hour)
      const away = smooth(15.1, 15.8, hour)
      const ready = smooth(12.6, 13.05, hour)
      const idle = 0.75
      const angle = hour < 13.25 ? mixAngle(idle, staged.turn, ready) : mixAngle(mixAngle(staged.turn, placed.turn, over), idle, away)
      const reach = staged.reach + (placed.reach - staged.reach) * over
      const high = LIFT.height - 1.6
      const hook = hour < 13.25
        ? high + (staged.drop + 0.95 - high) * smooth(12.95, 13.2, hour)
        : Math.max(staged.drop + 0.95 + (high - staged.drop - 0.95) * up - (high - placed.drop) * down, 0) + (high - placed.drop) * smooth(15, 15.3, hour)
      jib.rotation.y = -angle
      trolley.position.x = reach
      cable.scale.y = Math.max(0.1, LIFT.height + 0.4 - hook)
      const held = hour >= 13.22 && hour < 15
      const a = held ? angle : hour < 13.22 ? staged.turn : placed.turn
      const r = held ? reach : hour < 13.22 ? staged.reach : placed.reach
      unit.position.set(base.x + Math.cos(a) * r, held ? hook - 1.1 : hour < 13.22 ? staged.drop - 0.15 - 0.8 : placed.drop - 1.1, base.z + Math.sin(a) * r)
      unit.rotation.y = -a + staged.turn
    },
  }
}

const mixAngle = (a: number, b: number, t: number) => a + (b - a) * t
