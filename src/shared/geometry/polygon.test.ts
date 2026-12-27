import { describe, expect, it } from 'vitest'
import { insideAny, withoutConvex } from './polygon'

const square = (x: number, y: number, size: number) => [
  { x, y },
  { x: x + size, y },
  { x: x + size, y: y + size },
  { x, y: y + size },
]

describe('withoutConvex', () => {
  it('leaves the hole open and the rest covered, whichever way the hole winds', () => {
    for (const hole of [square(2, 2, 2), square(2, 2, 2).reverse()]) {
      const pieces = withoutConvex(square(0, 0, 6), hole)
      expect(insideAny(pieces, { x: 3, y: 3 })).toBe(false)
      for (const point of [
        { x: 1, y: 3 },
        { x: 5, y: 3 },
        { x: 3, y: 1 },
        { x: 3, y: 5 },
      ]) {
        expect(insideAny(pieces, point)).toBe(true)
      }
    }
  })

  it('cuts a hole that crosses the edge', () => {
    const pieces = withoutConvex(square(0, 0, 6), square(5, 2, 2))
    expect(insideAny(pieces, { x: 5.5, y: 3 })).toBe(false)
    expect(insideAny(pieces, { x: 4, y: 3 })).toBe(true)
  })

  it('keeps a polygon the hole misses whole', () => {
    const subject = square(0, 0, 6)
    expect(withoutConvex(subject, square(10, 10, 2))).toEqual([subject])
  })
})
