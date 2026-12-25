import { describe, expect, it } from 'vitest'
import type { SaveEntry } from '../shared/world/saveTree'
import { saveRows } from './saveRows'

const entry = (id: number, parent: number | null): SaveEntry => ({
  id,
  parent,
  named: true,
  name: null,
  played: 0,
  reached: null,
  done: 0,
  at: 0,
})
const shown = (saves: SaveEntry[], folded: number[] = []) =>
  saveRows(saves, new Set(folded)).map(({ entry: { id }, depth, behind }) => [id, depth, behind])

describe('the rows of a save tree', () => {
  it('stay at one depth without a fork', () => {
    expect(shown([entry(1, null), entry(2, 1), entry(3, 2)])).toEqual([
      [1, 0, 0],
      [2, 0, 0],
      [3, 0, 0],
    ])
  })

  it('go deeper at each fork, one branch after the other', () => {
    expect(shown([entry(1, null), entry(2, 1), entry(3, 1), entry(4, 2)])).toEqual([
      [1, 0, 0],
      [2, 1, 1],
      [4, 1, 0],
      [3, 1, 0],
    ])
  })

  it('hide what is behind a folded branch', () => {
    expect(shown([entry(1, null), entry(2, null), entry(3, 1), entry(4, 3)], [1])).toEqual([
      [1, 0, 2],
      [2, 0, 0],
    ])
  })
})
