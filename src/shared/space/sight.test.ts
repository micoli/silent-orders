import { describe, expect, it } from 'vitest'
import { HOUSE, missionOf } from '../mission/mission.fixture'
import { canSee } from './sight'

const eye = (level: number, x: number, y: number, crawling = false) => ({ x, y, z: level * 3 + (crawling ? 0.3 : 1.5) })
const chest = (level: number, x: number, y: number, crawling = false) => ({ x, y, z: level * 3 + (crawling ? 0.25 : 1.2) })
const house = missionOf(HOUSE)

describe('canSee on one level', () => {
  it('is stopped by a wall and passes an open door', () => {
    expect(canSee(house, eye(0, 2, 6), chest(0, 9, 6))).toBe(false)
    expect(canSee(house, eye(0, 8.5, 11), chest(0, 8.5, 5))).toBe(true)
  })

  it('passes a fence', () => {
    const fenced = missionOf({ levels: [{ fences: [{ from: [5, 0], to: [5, 12] }] }] })
    expect(canSee(fenced, eye(0, 2, 6), chest(0, 9, 6))).toBe(true)
  })

  it('loses someone who crawls behind a crate, not someone who stands', () => {
    const crate = { model: 'crate', shape: { x: 7, y: 5, width: 1, height: 2 }, height: 0.8 }
    const field = missionOf({ levels: [{ furniture: [crate] }] })
    expect(canSee(field, eye(0, 2, 6), chest(0, 8.5, 6))).toBe(true)
    expect(canSee(field, eye(0, 2, 6), chest(0, 8.5, 6, true))).toBe(false)
  })

  it('stops at its range', () => {
    expect(canSee(missionOf(), eye(0, 1, 6), chest(0, 14, 6), 12)).toBe(false)
    expect(canSee(missionOf(), eye(0, 1, 6), chest(0, 12, 6), 12)).toBe(true)
  })
})

describe('canSee between levels', () => {
  it('sees far ground from the edge of a roof, but not its foot from the middle', () => {
    expect(canSee(house, eye(1, 6.4, 6), chest(0, 2, 6))).toBe(true)
    expect(canSee(house, eye(1, 11, 6), chest(0, 4, 6))).toBe(false)
  })

  it('is mutual at equal heights', () => {
    const roof = { x: 6.4, y: 6, z: 4.4 }
    const ground = { x: 2, y: 6, z: 1.4 }
    expect(canSee(house, roof, ground)).toBe(canSee(house, ground, roof))
  })

  it('never goes through a floor', () => {
    expect(canSee(house, eye(1, 9, 6), chest(0, 9.5, 6))).toBe(false)
    expect(canSee(house, eye(0, 9, 6), chest(1, 9.5, 6))).toBe(false)
  })

  it('does not look into a room without an upper floor: it has a ceiling', () => {
    const levels = [HOUSE.levels[0], { floors: [{ x: 0, y: 3, width: 3, height: 3 }] }]
    expect(canSee(missionOf({ levels }), eye(1, 2.5, 5), chest(0, 9, 5))).toBe(false)
  })

  it('looks over a lone wall from above, not from the ground', () => {
    const levels = [{ walls: [{ from: [9, 0], to: [9, 12] }] }, { floors: [{ x: 6, y: 3, width: 2, height: 3 }] }]
    const yard = missionOf({ levels })
    expect(canSee(yard, eye(1, 7.7, 5), chest(0, 14, 5))).toBe(true)
    expect(canSee(yard, eye(0, 7.7, 5), chest(0, 14, 5))).toBe(false)
  })
})
