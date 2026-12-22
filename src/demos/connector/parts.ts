/** A connector as a parts list, and the sum every planner does: what to order for a given quantity. */

export interface Part {
  id: string
  name: string
  /** How many go into one parent. */
  per: number
  /** Finished pieces already on the shelf. */
  stock: number
  parts?: Part[]
}

export const CONNECTOR: Part = {
  id: 'connector',
  name: 'Connector',
  per: 1,
  stock: 6,
  parts: [
    {
      id: 'shell-set',
      name: 'Shell assembly',
      per: 1,
      stock: 10,
      parts: [
        { id: 'nut', name: 'Coupling nut', per: 1, stock: 30 },
        { id: 'ring', name: 'O-ring', per: 1, stock: 200 },
        { id: 'shell', name: 'Shell', per: 1, stock: 45 },
      ],
    },
    {
      id: 'insert-set',
      name: 'Insert assembly',
      per: 1,
      stock: 4,
      parts: [
        { id: 'insert', name: 'Insert', per: 1, stock: 60 },
        { id: 'contacts', name: 'Contacts', per: 37, stock: 900 },
        { id: 'grommet', name: 'Grommet', per: 1, stock: 25 },
      ],
    },
    { id: 'backshell', name: 'Backshell', per: 1, stock: 40 },
  ],
}

export interface Line {
  id: string
  name: string
  depth: number
  per: number
  need: number
  stock: number
  /** What is still missing: made here if it has parts of its own, ordered if not. */
  short: number
  made: boolean
}

/**
 * Walks down the parts list. Finished pieces on the shelf are used first, and only what is still
 * missing asks for parts one level further down.
 */
export function net(part: Part, need: number, depth = 0): Line[] {
  const short = Math.max(0, need - part.stock)
  return [
    { id: part.id, name: part.name, depth, per: part.per, need, stock: part.stock, short, made: !!part.parts },
    ...(part.parts ?? []).flatMap((p) => net(p, short * p.per, depth + 1)),
  ]
}

/** Loose pieces in one connector. */
export const countPieces = (part: Part): number =>
  part.parts ? part.parts.reduce((sum, p) => sum + p.per * countPieces(p), 0) : 1
