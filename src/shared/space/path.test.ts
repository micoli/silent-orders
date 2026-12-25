import { describe, expect, it } from 'vitest'
import { fits } from '../mission/compile'
import { HOUSE, missionOf } from '../mission/mission.fixture'
import { canWalkStraight, findPath, nearestFree } from './path'

const house = missionOf(HOUSE)
const at = (level: number, x: number, y: number) => ({ level, x, y })

describe('findPath', () => {
  it('goes straight in the open, off the grid', () => {
    const goal = at(0, 4.23, 10.71)
    expect(findPath(house, at(0, 2, 2), goal)).toEqual([{ to: goal, link: null }])
  })

  it('enters a room by its door, never through a wall', () => {
    const start = at(0, 2, 2)
    const legs = findPath(house, start, at(0, 9, 5))
    expect(legs.length).toBeGreaterThan(1)
    let from = start
    for (const { to } of legs) {
      expect(canWalkStraight(house, 0, from, to)).toBe(true)
      expect(fits(house.levels[0]!, to)).toBe(true)
      from = to
    }
  })

  it('climbs to another level and back', () => {
    const up = findPath(house, at(0, 2, 2), at(1, 10, 5))
    expect(up.filter(({ link }) => link).map(({ to }) => to)).toEqual([at(1, 6.5, 6)])
    expect(up.at(-1)!.to).toEqual(at(1, 10, 5))
    const down = findPath(house, at(1, 10, 5), at(0, 2, 2))
    expect(down.filter(({ link }) => link).map(({ to }) => to)).toEqual([at(0, 5.5, 6)])
  })

  it('takes the shorter of two ladders', () => {
    const far = { kind: 'ladder', from: at(0, 12.5, 4), to: at(1, 11.5, 4) }
    const two = missionOf({ ...HOUSE, links: [...HOUSE.links, far] })
    expect(findPath(two, at(0, 14, 4), at(1, 11, 5)).find(({ link }) => link)!.to).toEqual(far.to)
  })

  it('finds nothing without a ladder: nobody jumps off a roof', () => {
    expect(findPath(missionOf({ ...HOUSE, links: [] }), at(1, 9, 5), at(0, 2, 2))).toEqual([])
  })

  it('is stopped by a fence and passes its gate', () => {
    const fence = { from: [5, 0], to: [5, 12] }
    expect(findPath(missionOf({ levels: [{ fences: [fence] }] }), at(0, 2, 2), at(0, 9, 2))).toEqual([])
    const gate = { from: [5, 8], to: [5, 9] }
    expect(findPath(missionOf({ levels: [{ fences: [fence], doors: [gate] }] }), at(0, 2, 2), at(0, 9, 2)).length).toBeGreaterThan(1)
  })

  it('answers quickly on the largest map', () => {
    const maze = Array.from({ length: 18 }, (_, i) => ({ from: [4 + i * 4, i % 2 ? 2 : 0], to: [4 + i * 4, i % 2 ? 60 : 58] }))
    const large = missionOf({ levels: [{ walls: maze }] }, { width: 80, height: 60 })
    findPath(large, at(0, 2, 2), at(0, 78, 30))
    const started = performance.now()
    expect(findPath(large, at(0, 2, 2), at(0, 78, 30)).length).toBeGreaterThan(18)
    expect(performance.now() - started).toBeLessThan(100)
  })
})

describe('nearestFree', () => {
  it('steps out of a wall and gives up far from any floor', () => {
    const spot = nearestFree(house, at(0, 6, 5))!
    expect(fits(house.levels[0]!, spot)).toBe(true)
    expect(nearestFree(house, at(1, 1, 1))).toBeNull()
  })
})
