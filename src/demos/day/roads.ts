/**
 * The street grid of the miniature town, and the paths vans drive along it.
 * Units are the scene's own (one unit is about three metres). x runs east, z runs south.
 */

export type PlaceId = 'yard' | 'school' | 'clinic' | 'tower' | 'depot' | 'hotel'

export interface Point {
  x: number
  z: number
}

export interface Place {
  id: PlaceId
  name: string
  /** Where the driveway meets the street. */
  gate: Point
  /** z of the lane inside the lot that runs along the parking slots. */
  aisle: number
  /** One parking slot per crew. */
  slots: Point[]
}

export const ROAD = { width: 3.2, lane: 0.8 }
/** Streets that run east to west, by z. */
export const AVENUES = [8, -12]
/** Streets that run north to south, by x. */
export const CROSS_STREETS = [-14, 12, 31]

const slots = (from: number, step: number, z: number): Point[] =>
  [0, 1, 2, 3].map((i) => ({ x: from + i * step, z }))

export const PLACES: Record<PlaceId, Place> = {
  yard: { id: 'yard', name: 'Yard', gate: { x: -21, z: 8 }, aisle: 4.3, slots: slots(-31.2, 1.8, 1.7) },
  school: { id: 'school', name: 'School', gate: { x: -1, z: 8 }, aisle: 4.9, slots: slots(-3.2, 1.45, 2.8) },
  clinic: { id: 'clinic', name: 'Clinic', gate: { x: 7.6, z: 8 }, aisle: 4.9, slots: slots(5.4, 1.45, 2.8) },
  tower: { id: 'tower', name: 'Tower', gate: { x: 17.4, z: 8 }, aisle: 4.9, slots: slots(15.2, 1.45, 2.8) },
  depot: { id: 'depot', name: 'Depot', gate: { x: 37.5, z: 8 }, aisle: 4.9, slots: slots(35.3, 1.45, 2.8) },
  hotel: { id: 'hotel', name: 'Hotel', gate: { x: 5.6, z: -12 }, aisle: -14.8, slots: slots(3.4, 1.45, -16.8) },
}

/** A drivable path, sampled finely enough to interpolate in a straight line between samples. */
export interface Track {
  length: number
  points: Point[]
  /** Distance from the start at each point. */
  at: number[]
}

interface Node extends Point {
  key: string
  links: Node[]
}

function buildNetwork(): Map<string, Node> {
  const nodes = new Map<string, Node>()
  const add = (key: string, x: number, z: number) => nodes.set(key, { key, x, z, links: [] })
  for (const z of AVENUES) for (const x of CROSS_STREETS) add(`${x}/${z}`, x, z)
  for (const p of Object.values(PLACES)) add(p.id, p.gate.x, p.gate.z)
  const chain = (list: Node[]) => {
    for (let i = 1; i < list.length; i++) {
      list[i - 1].links.push(list[i])
      list[i].links.push(list[i - 1])
    }
  }
  const all = [...nodes.values()]
  for (const z of AVENUES) chain(all.filter((n) => n.z === z).sort((a, b) => a.x - b.x))
  for (const x of CROSS_STREETS) chain(all.filter((n) => n.x === x && n.key.includes('/')).sort((a, b) => a.z - b.z))
  return nodes
}

const network = buildNetwork()
const gap = (a: Point, b: Point) => Math.abs(a.x - b.x) + Math.abs(a.z - b.z)

/** Shortest way along the streets from one gate to another. */
function streets(from: PlaceId, to: PlaceId): Point[] {
  const start = network.get(from)!
  const goal = network.get(to)!
  const best = new Map<Node, { cost: number; prev: Node | null }>([[start, { cost: 0, prev: null }]])
  const open = [start]
  while (open.length) {
    open.sort((a, b) => best.get(a)!.cost - best.get(b)!.cost)
    const node = open.shift()!
    if (node === goal) break
    for (const next of node.links) {
      const cost = best.get(node)!.cost + gap(node, next)
      if (cost < (best.get(next)?.cost ?? Infinity)) {
        best.set(next, { cost, prev: node })
        open.push(next)
      }
    }
  }
  const way: Node[] = []
  for (let n: Node | null = goal; n; n = best.get(n)!.prev) way.unshift(n)
  return way.map(({ x, z }) => ({ x, z }))
}

/** Drops points that lie on a straight line between their neighbours. */
function corners(points: Point[]): Point[] {
  return points.filter((p, i) => {
    const a = points[i - 1]
    const b = points[i + 1]
    if (!a || !b) return true
    return !((a.x === p.x && p.x === b.x) || (a.z === p.z && p.z === b.z))
  })
}

const cache = new Map<string, Track>()

/** The path a crew's van takes between two places, keeping to the right-hand lane. */
export function track(from: PlaceId, to: PlaceId, crew: number): Track {
  const key = `${from}>${to}#${crew}`
  const known = cache.get(key)
  if (known) return known

  const a = PLACES[from]
  const b = PLACES[to]
  const inside = (p: Place): Point[] => [p.slots[crew], { x: p.slots[crew].x, z: p.aisle }, { x: p.gate.x, z: p.aisle }]
  const line = corners([...inside(a), ...streets(from, to), ...inside(b).reverse()])

  // Shift every street segment into its right-hand lane. Lots have no lanes.
  const onStreet = (p: Point, q: Point) =>
    (p.z === q.z && AVENUES.includes(p.z)) || (p.x === q.x && CROSS_STREETS.includes(p.x))
  const shifted = line.map((p) => ({ ...p }))
  for (let i = 1; i < line.length; i++) {
    const p = line[i - 1]
    const q = line[i]
    if (!onStreet(p, q)) continue
    if (p.z === q.z) {
      const side = q.x > p.x ? 1 : -1
      shifted[i - 1].z = shifted[i].z = p.z + side * ROAD.lane
    } else {
      const side = q.z > p.z ? -1 : 1
      shifted[i - 1].x = shifted[i].x = p.x + side * ROAD.lane
    }
  }

  // Round the corners.
  const points: Point[] = [shifted[0]]
  for (let i = 1; i < shifted.length - 1; i++) {
    const [p, c, q] = [shifted[i - 1], shifted[i], shifted[i + 1]]
    const inLen = gap(p, c)
    const outLen = gap(c, q)
    const r = Math.min(1.5, inLen / 2, outLen / 2)
    if (r < 0.01) continue
    const s = { x: c.x + ((p.x - c.x) / inLen) * r, z: c.z + ((p.z - c.z) / inLen) * r }
    const e = { x: c.x + ((q.x - c.x) / outLen) * r, z: c.z + ((q.z - c.z) / outLen) * r }
    for (let k = 0; k <= 8; k++) {
      const t = k / 8
      const u = 1 - t
      points.push({ x: u * u * s.x + 2 * u * t * c.x + t * t * e.x, z: u * u * s.z + 2 * u * t * c.z + t * t * e.z })
    }
  }
  points.push(shifted[shifted.length - 1])

  const at = [0]
  for (let i = 1; i < points.length; i++) {
    at.push(at[i - 1] + Math.hypot(points[i].x - points[i - 1].x, points[i].z - points[i - 1].z))
  }
  const made: Track = { length: at[at.length - 1], points, at }
  cache.set(key, made)
  return made
}

export interface Pose extends Point {
  /** Heading in radians, 0 facing south (+z), growing towards east (+x). */
  heading: number
}

/** Position and heading at a distance along a track. */
export function along(t: Track, distance: number): Pose {
  const d = Math.min(Math.max(distance, 0), t.length)
  let lo = 0
  let hi = t.at.length - 1
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1
    if (t.at[mid] <= d) lo = mid
    else hi = mid
  }
  const a = t.points[lo]
  const b = t.points[hi]
  const span = t.at[hi] - t.at[lo] || 1
  const f = (d - t.at[lo]) / span
  return { x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f, heading: Math.atan2(b.x - a.x, b.z - a.z) }
}
