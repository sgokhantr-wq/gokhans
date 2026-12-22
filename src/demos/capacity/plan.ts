/** Two weeks of work against the hours the crews really have. */

export interface Task {
  id: string
  name: string
  hours: number
  /** Index of the working day it is promised for. */
  due: number
  rush?: boolean
}

export const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']
export const HOURS_PER_CREW = 8

const list: [name: string, hours: number, due: number][] = [
  ['School, duct cleaning', 6, 0],
  ['Clinic, new thermostat', 4, 0],
  ['Office, filter change', 5, 0],
  ['Hotel, pump repair', 8, 1],
  ['Bakery, exhaust fan', 7, 1],
  ['Library, yearly service', 6, 1],
  ['Gym, rooftop unit', 10, 2],
  ['Clinic, water leak', 6, 2],
  ['Theater, controls', 8, 2],
  ['School, two rooftop units', 16, 3],
  ['Hotel, chiller start-up', 12, 3],
  ['Market, walk-in cooler', 9, 3],
  ['Office, duct run', 8, 3],
  ['Bank, yearly service', 5, 3],
  ['Garage, exhaust system', 10, 4],
  ['Library, balancing', 8, 4],
  ['Hotel, room units', 7, 4],
  ['Gym, duct cleaning', 6, 5],
  ['School, controls', 9, 5],
  ['Clinic, air handler', 14, 6],
  ['Tower, crane lift', 12, 6],
  ['Bakery, new hood', 8, 6],
  ['Bank, rooftop unit', 7, 6],
  ['Office, warranty visit', 4, 6],
  ['Theater, boiler', 10, 7],
  ['Market, leak search', 6, 7],
  ['Tower, duct risers', 12, 8],
  ['Garage, fans', 6, 8],
  ['Hotel, final check', 5, 8],
  ['School, handover', 6, 9],
  ['Library, new pump', 9, 9],
]

export const TASKS: Task[] = list.map(([name, hours, due], i) => ({ id: `t${i}`, name, hours, due }))

const RUSH: [string, number, number][] = [
  ['Clinic, no cooling', 8, 3],
  ['Hotel, burst pipe', 7, 2],
  ['Bakery, oven fan', 10, 7],
  ['School, no heat', 9, 1],
  ['Tower, inspection', 14, 4],
]
export const RUSH_LIMIT = RUSH.length

export function rushJob(n: number): Task {
  const [name, hours, due] = RUSH[n]
  return { id: `rush${n}`, name, hours, due, rush: true }
}

/** Which day each task is planned on. */
export type Plan = Record<string, number>

export const asPromised = (tasks: Task[]): Plan => Object.fromEntries(tasks.map((t) => [t.id, t.due]))

/** Hours planned on each day. */
export function load(tasks: Task[], plan: Plan): number[] {
  const hours = DAYS.map(() => 0)
  for (const t of tasks) hours[plan[t.id]] += t.hours
  return hours
}

/**
 * Moves work earlier until no day holds more than `capacity` hours. Nothing moves past the day it was
 * promised for. Works back from the last day, so each task stays as close to its own date as it can.
 * `short` is how many hours the first day is left with that nobody has.
 */
export function level(tasks: Task[], capacity: number): { plan: Plan; short: number } {
  const plan: Plan = {}
  let waiting: Task[] = []
  for (let day = DAYS.length - 1; day >= 0; day--) {
    waiting.push(...tasks.filter((t) => t.due === day))
    waiting.sort((a, b) => b.due - a.due || b.hours - a.hours)
    let free = capacity
    waiting = waiting.filter((t) => {
      if (t.hours > free) return true
      free -= t.hours
      plan[t.id] = day
      return false
    })
  }
  for (const t of waiting) plan[t.id] = 0
  return { plan, short: Math.max(0, load(tasks, plan)[0] - capacity) }
}

/** Days holding more than the crews can do, with the hours too many. */
export function overdays(hours: number[], capacity: number): { day: number; over: number }[] {
  return hours.map((h, day) => ({ day, over: h - capacity })).filter((d) => d.over > 0)
}
