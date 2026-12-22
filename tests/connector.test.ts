import assert from 'node:assert/strict'
import { test } from 'node:test'
import { CONNECTOR, countPieces, net } from '../src/demos/connector/parts.ts'

const line = (qty: number, id: string) => net(CONNECTOR, qty).find((l) => l.id === id)!

test('one connector is 43 pieces', () => {
  assert.equal(countPieces(CONNECTOR), 43)
})

test('finished stock at every level is used before parts are ordered', () => {
  // 40 wanted, 6 on the shelf: 34 to build. 4 insert assemblies on the shelf: 30 to make, 37 contacts each.
  assert.equal(line(40, 'connector').short, 34)
  assert.equal(line(40, 'insert-set').short, 30)
  assert.equal(line(40, 'contacts').need, 30 * 37)
  assert.equal(line(40, 'contacts').short, 30 * 37 - 900)
  assert.equal(line(40, 'nut').need, 24)
  assert.equal(line(40, 'nut').short, 0)
})

test('nothing is needed when the shelf covers it', () => {
  assert.ok(net(CONNECTOR, 6).slice(1).every((l) => l.need === 0 && l.short === 0))
})
