import assert from 'node:assert/strict'
import { test } from 'node:test'
import { DAY, JOBS, PLANNED, SETBACK, clock, lateJobs, replan, timetable, vanAt } from '../src/demos/day/plan.ts'
import { PLACES, track, type PlaceId } from '../src/demos/day/roads.ts'

const extra = { [SETBACK.job]: SETBACK.hours }

test('the plan covers every job once and nothing is late', () => {
  assert.deepEqual([...PLANNED.flat()].sort(), JOBS.map((j) => j.id).sort())
  const day = timetable(PLANNED)
  assert.deepEqual(lateJobs(day), [])
  for (const legs of day) assert.ok(legs.at(-1)!.to <= DAY.end, 'every van is home by the end of the day')
})

test('legs follow each other without gaps or overlaps', () => {
  for (const day of [timetable(PLANNED), timetable(PLANNED, extra), timetable(replan(PLANNED, SETBACK.knownAt, extra), extra)]) {
    for (const legs of day) {
      assert.equal(legs[0].from, DAY.start)
      for (let i = 1; i < legs.length; i++) assert.ok(Math.abs(legs[i].from - legs[i - 1].to) < 1e-9)
    }
  }
})

test('the setback makes jobs late, and replanning fixes that', () => {
  assert.ok(lateJobs(timetable(PLANNED, extra)).length >= 2)
  const orders = replan(PLANNED, SETBACK.knownAt, extra)
  const day = timetable(orders, extra)
  assert.deepEqual(lateJobs(day), [])
  assert.deepEqual([...orders.flat()].sort(), [...PLANNED.flat()].sort())
  for (const legs of day) assert.ok(legs.at(-1)!.to <= DAY.end)
})

test('replanning leaves started jobs alone, so vans do not jump', () => {
  const before = timetable(PLANNED, extra)
  const after = timetable(replan(PLANNED, SETBACK.knownAt, extra), extra)
  for (let crew = 0; crew < 4; crew++) {
    for (const hour of [DAY.start, 7, 8.5, SETBACK.knownAt]) {
      const a = vanAt(before[crew], hour)
      const b = vanAt(after[crew], hour)
      assert.ok(Math.hypot(a.x - b.x, a.z - b.z) < 1e-6, `crew ${crew} at ${hour}`)
    }
  }
})

test('vans move smoothly through the whole day', () => {
  for (const legs of timetable(PLANNED)) {
    let last = vanAt(legs, DAY.open)
    for (let hour = DAY.open; hour <= DAY.close; hour += 1 / 240) {
      const now = vanAt(legs, hour)
      assert.ok(Math.hypot(now.x - last.x, now.z - last.z) < 1.2, `jump at ${clock(hour)}`)
      last = now
    }
  }
})

test('every pair of places is connected, start to finish', () => {
  const ids = Object.keys(PLACES) as PlaceId[]
  for (const a of ids) for (const b of ids) {
    if (a === b) continue
    for (let crew = 0; crew < 4; crew++) {
      const t = track(a, b, crew)
      assert.deepEqual([t.points[0], t.points.at(-1)], [PLACES[a].slots[crew], PLACES[b].slots[crew]])
      assert.ok(t.length > 5)
    }
  }
})

test('clock times read like a clock', () => {
  assert.equal(clock(5.75), '5:45 AM')
  assert.equal(clock(12), '12:00 PM')
  assert.equal(clock(13.25), '1:15 PM')
  assert.equal(clock(9.999), '10:00 AM')
})
