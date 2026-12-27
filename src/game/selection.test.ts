import { describe, expect, it } from 'vitest'
import { kept, toggled } from './selection'

describe('toggled', () => {
  it('adds after the lead and takes out', () => {
    expect(toggled([2], 0)).toEqual([2, 0])
    expect(toggled([2, 0], 2)).toEqual([0])
  })

  it('never empties the selection', () => {
    expect(toggled([1], 1)).toEqual([1])
  })
})

describe('kept', () => {
  it('passes the lead on when they can no longer be ordered', () => {
    expect(kept([2, 0, 1], (index) => index !== 2)).toEqual([0, 1])
  })

  it('stays on the lead when nobody can', () => {
    expect(kept([2, 0], () => false)).toEqual([2])
  })
})
