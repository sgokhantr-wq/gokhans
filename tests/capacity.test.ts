import assert from 'node:assert/strict'
import { test } from 'node:test'
import { RUSH_LIMIT, TASKS, asPromised, level, load, overdays, rushJob } from '../src/demos/capacity/plan.ts'

const four = 32

test('the promised plan does not fit four crews', () => {
  assert.ok(overdays(load(TASKS, asPromised(TASKS)), four).length >= 1)
})

test('levelling fits the work, keeps every promise and loses nothing', () => {
  const { plan, short } = level(TASKS, four)
  assert.equal(short, 0)
  assert.equal(overdays(load(TASKS, plan), four).length, 0)
  for (const t of TASKS) assert.ok(plan[t.id] <= t.due, t.name)
  const total = TASKS.reduce((s, t) => s + t.hours, 0)
  assert.equal(load(TASKS, plan).reduce((s, h) => s + h, 0), total)
})

test('enough rush jobs cannot fit, and the plan says so', () => {
  const tasks = [...TASKS, ...Array.from({ length: RUSH_LIMIT }, (_, i) => rushJob(i))]
  assert.ok(level(tasks, four).short > 0)
  assert.equal(level(tasks, 6 * 8).short, 0)
})
