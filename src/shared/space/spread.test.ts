import { describe, expect, it } from 'vitest'
import { distance } from '../geometry/polygon'
import { HOUSE, missionOf } from '../mission/mission.fixture'
import { canWalkStraight, nearestFree } from './path'
import { spreadAround } from './spread'

const house = missionOf(HOUSE)
const at = (x: number, y: number) => ({ level: 0, x, y })

describe('spreadAround', () => {
  it('keeps the first on the spot and nobody on top of another', () => {
    const spots = spreadAround(house, at(2, 2), 7)
    expect(spots[0]).toEqual(at(2, 2))
    for (const [i, spot] of spots.entries()) {
      expect(nearestFree(house, spot)).toEqual(spot)
      for (const other of spots.slice(i + 1)) expect(distance(spot, other)).toBeGreaterThan(0.7)
    }
  })

  it('never sends someone across a wall', () => {
    const spot = nearestFree(house, at(9, 5))!
    for (const each of spreadAround(house, spot, 7)) expect(canWalkStraight(house, 0, spot, each)).toBe(true)
  })
})
