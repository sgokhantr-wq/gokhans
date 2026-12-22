import assert from 'node:assert/strict'
import { test } from 'node:test'
import { corrected, newDeal, next, ORDERED, overbilled, papersOf, says } from '../src/demos/ledger/ledger.ts'

test('a full delivery goes straight through to payment', () => {
  const paid = next(next(next(newDeal(ORDERED))))
  assert.equal(paid.papers, 4)
  assert.ok(papersOf(paid).every((p) => p.written && p.count === ORDERED && !p.wrong))
})

test('a bill for boxes that never came cannot be paid', () => {
  for (let arrived = 6; arrived < ORDERED; arrived++) {
    const billed = next(next(newDeal(arrived)))
    assert.equal(overbilled(billed), ORDERED - arrived)
    assert.equal(next(billed), billed)
    assert.match(says(billed), /can’t be paid/)
  }
})

test('once the bill is corrected, what is paid is what came', () => {
  for (let arrived = 6; arrived <= ORDERED; arrived++) {
    const paid = next(corrected(next(next(newDeal(arrived)))))
    assert.equal(paid.papers, 4)
    assert.equal(papersOf(paid)[3].count, arrived)
  }
})

test('one box is written as one box', () => {
  assert.match(says(next(newDeal(11))), /1 is still on order/)
})
