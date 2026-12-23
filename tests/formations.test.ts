import assert from 'node:assert/strict'
import { test } from 'node:test'
import { PROBLEM, STRENGTHS } from '../src/content/strengths.ts'
import { BLOCKS, FORMATIONS, PAPER, PER_COLOR, SIZE, colorOf } from '../src/strengths/formations.ts'

const STEPS = [PROBLEM, ...STRENGTHS]

test('the pictures come in the order the words do, with a spot for every label', () => {
  assert.deepEqual(FORMATIONS.map((f) => f.id), STEPS.map((s) => s.id))
  assert.deepEqual(FORMATIONS.map((f) => f.spots.length), STEPS.map((s) => s.labels.length))
})

for (const { id, slots } of FORMATIONS) {
  test(`${id}: every block has a place, and coloured blocks keep their colour`, () => {
    assert.equal(slots.length, BLOCKS)
    assert.equal(slots.filter((s) => typeof s.tint === 'string').length, PAPER)
    for (const c of [0, 1, 2, 3]) assert.equal(slots.filter((s) => s.tint === c).length, PER_COLOR)
    slots.forEach((s, i) => {
      assert.ok([...s.at, ...s.turn].every(Number.isFinite))
      assert.ok(Math.abs(Math.hypot(...s.turn) - 1) < 0.001, `block ${i} has a bent turn`)
      const color = colorOf(i)
      if (color === null) assert.equal(typeof s.tint, 'string')
      else assert.equal(s.tint, color)
    })
  })

  test(`${id}: no two blocks share a place, and none sinks into the floor`, () => {
    for (let i = 0; i < slots.length; i++) {
      const [x, y, z] = slots[i].at
      assert.ok(y > 0.1, `block ${i} is under the floor`)
      for (let j = i + 1; j < slots.length; j++) {
        const [a, b, c] = slots[j].at
        const near = Math.hypot(x - a, y - b, z - c)
        const room = Math.min(slots[i].tall, slots[j].tall) < 1 ? 0.5 : SIZE * 0.93
        assert.ok(near > room, `blocks ${i} and ${j} are ${near.toFixed(2)} apart`)
      }
    }
  })
}
