import { describe, expect, it } from 'vitest'
import type { Barrier } from '../shared/mission/compile'
import { clearDistance } from './chaseCamera'

const wall = (top: number): Barrier => ({ a: { x: -5, y: 2 }, b: { x: 5, y: 2 }, kind: 'wall', half: 0.1, top })
const from = { x: 0, y: 0 }
const towards = { x: 0, y: 1 }

describe('clearDistance', () => {
  it('goes all the way without a wall', () => {
    expect(clearDistance([], from, towards, 4)).toBe(4)
  })

  it('stops short of the face of a wall', () => {
    const reach = clearDistance([wall(3)], from, towards, 4)
    expect(reach).toBeLessThanOrEqual(1.75 + 1e-9)
    expect(reach).toBeGreaterThan(1.6)
  })

  it('looks over what is low', () => {
    expect(clearDistance([wall(1)], from, towards, 4)).toBe(4)
  })
})
