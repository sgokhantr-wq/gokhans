/** Four papers that have to agree before any money leaves: order, receipt, bill, payment. */

export const ORDERED = 12

export interface Deal {
  /** How many of the four papers exist: 1 the order, 2 the receipt, 3 the bill, 4 the payment. */
  papers: 1 | 2 | 3 | 4
  /** How many boxes the truck brought. */
  arrived: number
  /** How many the supplier charges for. */
  billed: number
}

export const newDeal = (arrived = 10): Deal => ({ papers: 1, arrived, billed: ORDERED })

/** Boxes on the bill that never came. */
export const overbilled = (d: Deal): number => (d.papers >= 3 ? Math.max(0, d.billed - d.arrived) : 0)

/** Writes the next paper. A payment is never written while the bill asks for more than what came. */
export function next(d: Deal): Deal {
  if (d.papers === 4 || (d.papers === 3 && overbilled(d))) return d
  return { ...d, papers: (d.papers + 1) as Deal['papers'] }
}

/** The supplier sends a new bill, for what came. */
export const corrected = (d: Deal): Deal => ({ ...d, billed: Math.min(d.billed, d.arrived) })

export interface Paper {
  title: string
  about: string
  count: number
  /** Boxes shown as missing. */
  missing: number
  /** Boxes that are charged for but never came. */
  wrong: number
  written: boolean
}

export function papersOf(d: Deal): Paper[] {
  const wrong = overbilled(d)
  return [
    { title: 'Order', about: 'what we asked for', count: ORDERED, missing: 0, wrong: 0, written: true },
    { title: 'Receipt', about: 'what arrived', count: d.arrived, missing: ORDERED - d.arrived, wrong: 0, written: d.papers >= 2 },
    { title: 'Bill', about: 'what they charge', count: d.billed, missing: ORDERED - d.billed, wrong, written: d.papers >= 3 },
    { title: 'Payment', about: 'what we pay', count: d.billed, missing: ORDERED - d.billed, wrong: 0, written: d.papers === 4 },
  ]
}

const boxes = (n: number) => (n === 1 ? '1 box' : `${n} boxes`)

export function says(d: Deal): string {
  const wrong = overbilled(d)
  const short = ORDERED - d.arrived
  if (d.papers === 1) return `${ORDERED} boxes of filters are on order.`
  if (d.papers === 2) return short ? `${d.arrived} came. ${short} ${short === 1 ? 'is' : 'are'} still on order.` : `All ${ORDERED} came.`
  if (d.papers === 3) {
    if (wrong) return `The bill says ${d.billed}, but only ${d.arrived} came. It can’t be paid.`
    return d.billed < ORDERED ? `The new bill says ${d.billed}. Now all of it agrees.` : `The bill says ${d.billed}, and ${d.arrived} came. Good to pay.`
  }
  return `Paid for ${boxes(d.billed)}, got ${boxes(d.arrived)}. The books already know.`
}
