/**
 * The same 384 blocks in five arrangements: a mess, a system, two tools, one workflow and a growing company.
 * Half of them are paper: white or ink, whatever the arrangement needs. The other half keep their colour for good,
 * 48 of each.
 */
import { seeded } from '../three/random.ts'
import { HEAPS, HEAP_TOPS } from './heaps.ts'

export const BLOCKS = 384
export const PAPER = 192
export const PER_COLOR = 48
/** Blocks sit on a grid of whole units, a little smaller than their cell. */
export const SIZE = 0.92

export type Point = [x: number, y: number, z: number]
export type Turn = [x: number, y: number, z: number, w: number]
export type Tint = 'white' | 'ink' | 'wall' | 0 | 1 | 2 | 3

export interface Slot {
  at: Point
  tint: Tint
  turn: Turn
  /** Height of the block as a share of its full size. */
  tall: number
  /** How much light it gives off by itself. */
  glow: number
  /** Travels along the belt. */
  rides: boolean
}

/** Where a label is pinned. `rise` is how much of its own height it sits above that point. */
export interface Spot {
  at: Point
  rise: number
  /** Another place for it on narrow screens, where its neighbours come too close. */
  narrow?: Point
}

/** How to look at an arrangement: what to centre, and how much room it needs across and up. */
export interface View {
  center: Point
  across: number
  high: number
  yaw: number
  pitch: number
}

export interface Formation {
  id: 'mess' | 'system' | 'tools' | 'workflow' | 'growth'
  /** One slot per block, by block number. */
  slots: Slot[]
  /** One per label in content/strengths.ts, in the same order. */
  spots: Spot[]
  view: View
}

const UPRIGHT: Turn = [0, 0, 0, 1]
const slot = (x: number, y: number, z: number, tint: Tint, more: Partial<Slot> = {}): Slot => ({
  at: [x, y, z],
  tint,
  turn: UPRIGHT,
  tall: 1,
  glow: 0,
  rides: false,
  ...more,
})

/** A solid of blocks standing on `base`, centred on x and z. */
function solid(wide: number, high: number, deep: number, x: number, base: number, z: number, tint: Tint): Slot[] {
  const list: Slot[] = []
  for (let j = 0; j < high; j++)
    for (let i = 0; i < wide; i++)
      for (let k = 0; k < deep; k++) list.push(slot(x + i - (wide - 1) / 2, base + j + 0.5, z + k - (deep - 1) / 2, tint))
  return list
}

/** Turns a flat picture around its lower middle and sets it down somewhere. */
function stand(list: Slot[], at: Point, yaw: number, lean: number): Slot[] {
  const [sx, cx, sy, cy] = [Math.sin(lean / 2), Math.cos(lean / 2), Math.sin(yaw / 2), Math.cos(yaw / 2)]
  const turn: Turn = [sx * cy, sy * cx, -sx * sy, cx * cy]
  return list.map((s) => {
    const [x, y, z] = s.at
    const y1 = y * Math.cos(lean) - z * Math.sin(lean)
    const z1 = y * Math.sin(lean) + z * Math.cos(lean)
    return { ...s, turn, at: [at[0] + x * Math.cos(yaw) + z1 * Math.sin(yaw), at[1] + y1, at[2] - x * Math.sin(yaw) + z1 * Math.cos(yaw)] }
  })
}

function readHeaps(): { at: Point; turn: Turn }[] {
  const bytes = Uint8Array.from(atob(HEAPS), (c) => c.charCodeAt(0))
  const n = new Int16Array(bytes.buffer)
  return Array.from({ length: n.length / 7 }, (_, i) => {
    const [x, y, z, ...q] = n.subarray(i * 7, i * 7 + 7)
    return { at: [x / 1000, y / 1000, z / 1000], turn: q.map((v) => v / (2 ** 15 - 1)) as Turn }
  })
}

const shuffled = <T>(list: T[], seed: number): T[] => {
  const random = seeded(seed)
  const out = [...list]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/** The colour block number `i` was born with. Paper has none. */
export const colorOf = (i: number): 0 | 1 | 2 | 3 | null => (i < PAPER ? null : (Math.floor((i - PAPER) / PER_COLOR) as 0 | 1 | 2 | 3))

/** Gives every block a slot of its own colour, near the side of the picture it is already on. */
function assign(slots: Slot[]): Slot[] {
  const order = (s: Slot) => s.at[0] + s.at[2] * 0.02 + s.at[1] * 0.01
  const paper = slots.filter((s) => typeof s.tint === 'string').sort((a, b) => order(a) - order(b))
  const color = [0, 1, 2, 3].map((c) => slots.filter((s) => s.tint === c).sort((a, b) => order(a) - order(b)))
  return [...paper, ...color.flat()]
}

function mess(): Slot[] {
  const tints: Tint[] = Array.from({ length: BLOCKS }, (_, i) => colorOf(i) ?? 'white')
  const mixed = shuffled(tints, 5)
  return readHeaps().map(({ at, turn }, i) => slot(...at, mixed[i], { turn }))
}

const LEGS = [2, 4, 2, 4]
const LEG_X = [-6, -2, 2, 6]

/** One shared base, with four departments standing on it. */
function system(): Slot[] {
  return [
    ...solid(16, 1, 9, 0, 0, 0, 'white'),
    ...LEGS.flatMap((high, i) => solid(2, high, 2, LEG_X[i], 1, 0, 'ink')),
    ...LEGS.flatMap((high, i) => solid(3, 4, 4, LEG_X[i], 1 + high, 0, i as Tint)),
  ]
}

const PHONE = { wide: 9, high: 17, at: [11.6, 0, 5.4] as Point, yaw: -0.3, lean: -0.09 }
const SCREEN = { wide: 24, high: 15, at: [-3.6, 3, -3.4] as Point, yaw: 0.16, lean: -0.04 }
/** Colour, first column and first row of each message on the phone. The last one is the button. */
const CHAT: [tint: 0 | 1 | 2 | 3, column: number, row: number][] = [
  [3, 1, 13],
  [1, 2, 10],
  [0, 1, 7],
  [2, 1, 2],
]
/** Bars on the planning board: where each begins, and how long it is. */
const BARS: [from: number, long: number][][] = [
  [[0.5, 7], [8.5, 5], [15.5, 6]],
  [[2, 9], [12.5, 9]],
  [[0.5, 4], [5.5, 8], [15, 6]],
  [[1.5, 6], [8.5, 4], [13.5, 8]],
]

/** A phone for the crew and a planning board for the office. */
function tools(): Slot[] {
  const phone: Slot[] = []
  const middle = (PHONE.wide - 1) / 2
  for (let c = 0; c < PHONE.wide; c++) {
    for (let r = 0; r < PHONE.high; r++) {
      const edge = c === 0 || r === 0 || c === PHONE.wide - 1 || r === PHONE.high - 1
      // Messages lie on top of the screen, so the blocks they take leave no hole behind them.
      const said = CHAT.some(([, column, row]) => c >= column && c < column + 6 && r >= row && r < row + 2)
      if (!said) phone.push(slot(c - middle, r + 0.5, edge ? 0.12 : 0, edge ? 'ink' : 'white'))
    }
  }
  for (const [tint, column, row] of CHAT)
    for (let c = 0; c < 6; c++) for (const r of [0, 1]) phone.push(slot(column + c - middle, row + r + 0.5, tint === 2 ? 0.7 : 0.42, tint))

  const screen: Slot[] = []
  const half = (SCREEN.wide - 1) / 2
  for (let r = 1; r < SCREEN.high - 1; r++) for (const x of [-half, half]) screen.push(slot(x, r + 0.5, 0, 'ink'))
  for (let c = 0; c < SCREEN.wide; c++) for (const r of [0, SCREEN.high - 1]) screen.push(slot(c - half, r + 0.5, 0, 'ink'))
  BARS.forEach((bars, lane) => {
    for (const [from, long] of bars)
      for (let c = 0; c < long; c++)
        for (const r of [0, 1]) screen.push(slot(from + c - half + 1, SCREEN.high - 3.5 - lane * 3 + r, 0, lane as Tint))
  })
  const foot = [
    ...[1, 2].flatMap((r) => [-0.5, 0.5].map((x) => slot(x, r + 0.5, 0, 'ink'))),
    ...Array.from({ length: 9 }, (_, i) => slot(i - 4, 0.5, 0, 'ink')),
  ]
  const [x, , z] = SCREEN.at
  return [...stand(phone, PHONE.at, PHONE.yaw, PHONE.lean), ...stand(screen, SCREEN.at, SCREEN.yaw, SCREEN.lean), ...stand(foot, [x, 0, z], SCREEN.yaw, 0)]
}

/** Length of the belt, and the pitch between two pairs of blocks on it. */
export const BELT = 16
const PITCH = 2
const LANES = [-3.75, -1.25, 1.25, 3.75]
const GATES = [-6, -2, 2, 6]
const TILE = 0.32

/** A heap goes in, four identical lanes pass the same four gates, tidy stacks come out. */
function workflow(): Slot[] {
  const list: Slot[] = []
  for (const z of LANES)
    for (let c = 0; c < BELT; c++) for (const side of [-0.5, 0.5]) list.push(slot(c - (BELT - 1) / 2, (TILE * SIZE) / 2, z + side, 'white', { tall: TILE }))
  for (const x of GATES) {
    for (const z of [-5.5, 5.5]) for (let r = 0; r < 3; r++) list.push(slot(x, r + 0.5, z, 'ink'))
    for (let k = 0; k < 10; k++) list.push(slot(x, 2.5, k - 4.5, 'ink'))
  }
  LANES.forEach((z, lane) => {
    for (let c = 0; c < BELT / PITCH; c++)
      for (const side of [-0.5, 0.5]) list.push(slot(c * PITCH - BELT / 2 + 0.5, TILE + 0.48, z + side, lane as Tint, { rides: true }))
    list.push(...solid(2, 4, 2, BELT / 2 + 2.2, 0, z, lane as Tint))
  })
  // The fourth heap holds 64 blocks: the 16 of each colour that are still waiting.
  const [cx, , cz] = HEAP_TOPS[3]
  const waiting = readHeaps().slice(88 + 100 + 78, 88 + 100 + 78 + 64)
  const mixed = shuffled(Array.from({ length: 64 }, (_, i) => (i % 4) as Tint), 3)
  waiting.forEach(({ at, turn }, i) => list.push(slot(at[0] - cx - BELT / 2 - 6, at[1], at[2] - cz, mixed[i], { turn })))
  return list
}

const FLOORS = [1, 2, 4, 6, 11]
/** Every floor has this plan: two blocks of each colour in the windows, structure everywhere else. */
const FLOOR_PLAN: Tint[][] = [
  ['wall', 2, 0, 'wall'],
  [3, 'wall', 'wall', 1],
  [1, 'wall', 'wall', 3],
  ['wall', 0, 2, 'wall'],
]

/** Five towers, each higher than the last, all built from one floor plan. */
function growth(): Slot[] {
  return FLOORS.flatMap((high, t) =>
    Array.from({ length: high }, (_, r) =>
      FLOOR_PLAN.flatMap((row, k) => row.map((tint, i) => slot((t - 2) * 6 + i - 1.5, r + 0.5, k - 1.5, tint, { glow: tint === 'wall' ? 0 : 1 }))),
    ).flat(),
  )
}

const above = (...at: Point): Spot => ({ at, rise: 1 })
const over = (...at: Point): Spot => ({ at, rise: 0.5 })

export const FORMATIONS: Formation[] = [
  {
    id: 'mess',
    slots: assign(mess()),
    spots: HEAP_TOPS.map((at) => above(...at)),
    view: { center: [-1, 0.6, -0.4], across: 33.5, high: 17, yaw: -0.2, pitch: 0.52 },
  },
  {
    id: 'system',
    slots: assign(system()),
    spots: [...LEGS.map((high, i) => above(LEG_X[i], high + 5.3, 0)), over(0, 0.5, 4.6)],
    view: { center: [0, 3.9, 0], across: 21.5, high: 15.6, yaw: -0.5, pitch: 0.36 },
  },
  {
    id: 'tools',
    slots: assign(tools()),
    spots: [
      above(PHONE.at[0] + 0.4, PHONE.high + 0.4, PHONE.at[2] - 1.6),
      above(SCREEN.at[0], SCREEN.at[1] + SCREEN.high + 0.6, SCREEN.at[2]),
      over(PHONE.at[0] - 0.6, 3, PHONE.at[2] + 1),
    ],
    view: { center: [1.7, 8.8, 0], across: 37, high: 23.5, yaw: 0.08, pitch: 0.13 },
  },
  {
    id: 'workflow',
    slots: assign(workflow()),
    spots: GATES.map((x, i) => ({ ...above(x, 3.4, -4.4), narrow: i % 2 ? [x, 3.2, 5.5] : undefined })),
    view: { center: [-3.9, 0.6, 0], across: 33, high: 15, yaw: -0.42, pitch: 0.5 },
  },
  {
    id: 'growth',
    slots: assign(growth()),
    spots: [above(-0.6, 4.9, 0)],
    view: { center: [0.2, 5, 0], across: 31, high: 15, yaw: -0.42, pitch: 0.24 },
  },
]
