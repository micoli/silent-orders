import { describe, expect, it } from 'vitest'
import { gapTo, levelAt, REACH } from './reach'

describe('the reach of localized sounds', () => {
  it('fades out between its two distances', () => {
    expect(levelAt(0)).toBe(1)
    expect(levelAt(REACH.full)).toBe(1)
    expect(levelAt((REACH.full + REACH.none) / 2)).toBe(0.5)
    expect(levelAt(REACH.none)).toBe(0)
    expect(levelAt(Infinity)).toBe(0)
  })

  it('is measured from the closest listener, floors included', () => {
    const source = { x: 0, y: 0, z: 0 }
    expect(
      gapTo(
        [
          { x: 30, y: 0, z: 0 },
          { x: 3, y: 0, z: 4 },
        ],
        source,
      ),
    ).toBe(5)
    expect(gapTo([], source)).toBe(Infinity)
  })
})
