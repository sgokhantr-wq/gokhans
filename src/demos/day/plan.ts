/**
 * One day of work for four crews: which jobs, in what order, and where every van is at any minute.
 * Nothing here is recorded. Times follow from the order of jobs and the length of the drive,
 * so moving a job, or making one run long, changes the whole day.
 */
import { along, track, type PlaceId, type Pose, type Track } from './roads.ts'

export interface Job {
  id: string
  place: PlaceId
  name: string
  hours: number
  /** Not before this hour, for example when a crane is booked. */
  from?: number
  /** Finished by this hour at the latest. */
  by: number
}

export const DAY = { open: 5.5, close: 19, start: 6.25, end: 17 }

export const JOBS: Job[] = [
  { id: 'school-unit', place: 'school', name: 'Swap the rooftop unit', hours: 3.5, by: 17 },
  { id: 'clinic-filters', place: 'clinic', name: 'Change the filters', hours: 1.5, by: 14 },
  { id: 'hotel-leak', place: 'hotel', name: 'Repair a leak', hours: 1.75, by: 15.5 },
  { id: 'tower-duct', place: 'tower', name: 'Hang the ductwork', hours: 5.25, by: 13 },
  { id: 'tower-lift', place: 'tower', name: 'Crane lift', hours: 2.5, from: 13, by: 16 },
  { id: 'clinic-start', place: 'clinic', name: 'Start up the chiller', hours: 2.5, by: 10 },
  { id: 'school-controls', place: 'school', name: 'Set the controls', hours: 1.5, by: 17 },
  { id: 'depot-units', place: 'depot', name: 'Install two units', hours: 4, by: 13 },
  { id: 'hotel-service', place: 'hotel', name: 'Yearly service', hours: 1.75, by: 17 },
]

const job = new Map(JOBS.map((j) => [j.id, j]))

/** Job ids in working order, one list per crew. */
export type Orders = string[][]

export const PLANNED: Orders = [
  ['school-unit', 'clinic-filters', 'hotel-leak'],
  ['tower-duct', 'tower-lift'],
  ['clinic-start', 'school-controls', 'hotel-service'],
  ['depot-units'],
]

/** The setback a visitor can cause: one job takes this many hours longer. */
export const SETBACK = { job: 'school-unit', hours: 3, knownAt: 9.75 }

const DRIVE_SPEED = 95

export interface Leg {
  kind: 'drive' | 'work' | 'wait'
  from: number
  to: number
  place: PlaceId
  job?: Job
  late?: boolean
  track?: Track
}

export type Day = Leg[][]

/** Works out the clock times of a set of orders. `extra` adds hours to single jobs. */
export function timetable(orders: Orders, extra: Record<string, number> = {}): Day {
  return orders.map((list, crew) => {
    const legs: Leg[] = []
    let now = DAY.start
    let here: PlaceId = 'yard'
    const drive = (to: PlaceId) => {
      if (to === here) return
      const t = track(here, to, crew)
      legs.push({ kind: 'drive', from: now, to: now + t.length / DRIVE_SPEED, place: to, track: t })
      now += t.length / DRIVE_SPEED
      here = to
    }
    for (const id of list) {
      const j = job.get(id)!
      drive(j.place)
      if (j.from && now < j.from) {
        legs.push({ kind: 'wait', from: now, to: j.from, place: here })
        now = j.from
      }
      const end = now + j.hours + (extra[id] ?? 0)
      legs.push({ kind: 'work', from: now, to: end, place: here, job: j, late: end > j.by + 1e-9 })
      now = end
    }
    drive('yard')
    return legs
  })
}

/** Jobs that miss their deadline. */
export const lateJobs = (day: Day): Job[] =>
  day.flatMap((legs) => legs.filter((l) => l.late).map((l) => l.job!))

/** Lower is better: lateness first, then overtime, then driving, then how long the day takes. */
export function cost(day: Day): number {
  let sum = 0
  for (const legs of day) {
    const home = legs.length ? legs[legs.length - 1].to : DAY.start
    sum += Math.max(0, home - DAY.end) * 10 + home * 0.02
    for (const l of legs) {
      if (l.kind === 'drive') sum += l.to - l.from
      if (l.late) sum += 50 + (l.to - l.job!.by) * 20
    }
  }
  return sum
}

/**
 * Replans the rest of the day. Jobs already started stay where they are. Every other job may move to
 * any crew and any position; the best single move is taken until no move helps.
 */
export function replan(orders: Orders, now: number, extra: Record<string, number>): Orders {
  const started = new Set(
    timetable(orders, extra).flatMap((legs) =>
      legs.filter((l) => l.kind === 'work' && l.from <= now).map((l) => l.job!.id),
    ),
  )
  let best = orders.map((list) => [...list])
  let bestCost = cost(timetable(best, extra))
  for (;;) {
    let found: Orders | null = null
    for (const id of best.flat().filter((j) => !started.has(j))) {
      const without = best.map((list) => list.filter((j) => j !== id))
      for (let crew = 0; crew < without.length; crew++) {
        const first = without[crew].filter((j) => started.has(j)).length
        for (let at = first; at <= without[crew].length; at++) {
          const tryOrders = without.map((list, i) => (i === crew ? [...list.slice(0, at), id, ...list.slice(at)] : list))
          const c = cost(timetable(tryOrders, extra))
          if (c < bestCost - 1e-6) {
            bestCost = c
            found = tryOrders
          }
        }
      }
    }
    if (!found) return best
    best = found
  }
}

const TURN = 0.16
const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2)

function turn(a: number, b: number, t: number): number {
  let d = b - a
  while (d > Math.PI) d -= 2 * Math.PI
  while (d < -Math.PI) d += 2 * Math.PI
  return a + d * t
}

export interface VanPose extends Pose {
  driving: boolean
}

/** Where a crew's van is at a given hour. */
export function vanAt(legs: Leg[], hour: number): VanPose {
  const drives = legs.filter((l) => l.track)
  const current = drives.find((l) => hour >= l.from && hour < l.to)
  if (current) {
    const f = ease((hour - current.from) / (current.to - current.from))
    return { ...along(current.track!, f * current.track!.length), driving: true }
  }
  const before = [...drives].reverse().find((l) => hour >= l.to)
  const after = drives.find((l) => hour < l.from)
  const parked = before ? along(before.track!, before.track!.length) : along(after!.track!, 0)
  if (!after) return { ...parked, driving: false }
  // Vans turn around in the lot shortly before they leave.
  const leaving = along(after.track!, 0).heading
  const f = before ? Math.min(1, Math.max(0, (hour - (after.from - TURN)) / TURN)) : 1
  return { ...parked, heading: turn(parked.heading, leaving, ease(f)), driving: false }
}

/** Share of a job done at a given hour, from 0 to 1. */
export const progress = (leg: Leg, hour: number): number =>
  Math.min(1, Math.max(0, (hour - leg.from) / (leg.to - leg.from)))

/** How bright the sky is, 0 to 1. The brighter it gets, the deeper the blue the headline needs behind it. */
export const daylight = (hour: number): number => Math.min(1, Math.max(0, (hour - 6.1) / 1.6), Math.max(0, (18.6 - hour) / 1.6))

/** "10:20 AM" */
export function clock(hour: number): string {
  const minutes = Math.round(hour * 60)
  const h = Math.floor(minutes / 60) % 24
  const m = minutes % 60
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`
}
