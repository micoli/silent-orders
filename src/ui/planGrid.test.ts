import { expect, it } from 'vitest'
import { planGrid } from './planGrid'

it('starts everyone in the same column after a rendezvous', () => {
  const items = [
    { id: 0, kind: 'spy' as const },
    { id: 1, kind: 'spy' as const },
    { id: 2, kind: 'sapper' as const },
    { id: 3, rendezvous: true as const },
    { id: 4, kind: 'sapper' as const },
  ]
  expect(planGrid(items, ['spy', 'sapper'])).toEqual({
    cells: [
      { id: 0, column: 0 },
      { id: 1, column: 1 },
      { id: 2, column: 0 },
      { id: 4, column: 3 },
    ],
    bars: [{ id: 3, column: 2 }],
    ends: { spy: 3, sapper: 4 },
  })
})
