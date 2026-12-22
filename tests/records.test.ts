import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ask, QUESTIONS, RECORDS, UNKNOWN } from '../src/demos/records/records.ts'

test('there are 720 records, and none of them can be changed', () => {
  assert.equal(RECORDS.length, 720)
  assert.equal(new Set(RECORDS.map((r) => r.id)).size, 720)
  assert.ok(Object.isFrozen(RECORDS) && RECORDS.every(Object.isFrozen))
})

test('the hours answer is the sum of the records it shows', () => {
  const { found, answer } = ask(QUESTIONS[0])
  assert.equal(found.length, 5)
  let sum = 0
  for (const r of RECORDS) if (r.place === 'school' && r.kind === 'hours' && r.day > 14) sum += r.hours!
  assert.ok(answer.startsWith(`${sum} hours`), answer)
})

test('the filter answer counts places and visits', () => {
  const { found, answer } = ask(QUESTIONS[1])
  assert.ok(found.length > 10 && found.length < 45, String(found.length))
  assert.match(answer, new RegExp(` ${found.length} times in all`))
})

test('there is at least one photo of the hotel roof', () => {
  const { found, answer } = ask(QUESTIONS[2])
  assert.ok(found.length > 0)
  assert.match(answer, /^Yes/)
})

test('a question nobody has a record of gets no made-up answer', () => {
  const { found, answer } = ask(QUESTIONS[3])
  assert.equal(found.length, 0)
  assert.equal(answer, UNKNOWN)
})
