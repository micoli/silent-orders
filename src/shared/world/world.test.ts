import { describe, expect, it } from 'vitest'
import { HOUSE, missionOf } from '../mission/mission.fixture'
import { TICK_SECONDS } from './rules'
import { World } from './world'

const run = (world: World, seconds: number) => {
  for (let i = 0; i < seconds / TICK_SECONDS; i++) world.step(TICK_SECONDS)
}
const at = (level: number, x: number, y: number) => ({ level, x, y })

describe('World', () => {
  it('walks at 2.4 cells a second, faster running, slower crawling', () => {
    const covered = (prepare: (world: World) => void) => {
      const world = new World(missionOf())
      prepare(world)
      run(world, 1)
      return world.specialists[0]!.x - 2
    }
    expect(covered((world) => world.walkTo('infiltrator', at(0, 14, 2)))).toBeCloseTo(2.4)
    expect(covered((world) => world.walkTo('infiltrator', at(0, 14, 2), true))).toBeCloseTo(4.5)
    expect(
      covered((world) => {
        world.toggleCrawl('infiltrator')
        world.walkTo('infiltrator', at(0, 14, 2))
      }),
    ).toBeCloseTo(1.2)
  })

  it('climbs a ladder and stands on the upper level', () => {
    const world = new World(missionOf(HOUSE))
    world.walkTo('infiltrator', at(1, 9, 6))
    const heights: number[] = []
    for (let i = 0; i < 200; i++) {
      world.step(TICK_SECONDS)
      heights.push(world.specialists[0]!.z)
    }
    expect(world.specialists[0]).toMatchObject({ level: 1, x: 9, y: 6, z: 3, moving: false })
    expect(heights.some((z) => z > 0.5 && z < 2.5)).toBe(true)
  })

  it('finishes the ladder before obeying a new order', () => {
    const world = new World(missionOf(HOUSE))
    const who = world.specialists[0]!
    world.walkTo('infiltrator', at(1, 9, 6))
    while (!who.climbed) world.step(TICK_SECONDS)
    world.walkTo('infiltrator', at(0, 2, 2))
    run(world, 12)
    expect(who).toMatchObject({ level: 0, x: 2, y: 2, z: 0 })
  })

  it('ends when the whole team is in the extraction', () => {
    const world = new World(missionOf())
    world.walkTo('infiltrator', at(0, 13, 9))
    run(world, 8)
    expect(world.outcome).toBe('playing')
    world.walkTo('spy', at(0, 14, 10))
    run(world, 8)
    expect(world.outcome).toBe('won')
  })

  it('does not move for a place nobody can reach', () => {
    const world = new World(missionOf({ ...HOUSE, links: [] }))
    expect(world.walkTo('infiltrator', at(1, 9, 6))).toBeNull()
  })

  it('tells whether a walk would be accepted, without starting it', () => {
    const world = new World(missionOf({ ...HOUSE, links: [] }))
    expect(world.canWalkTo('infiltrator', at(1, 9, 6))).toBe(false)
    expect(world.canWalkTo('infiltrator', at(0, 14, 2))).toBe(true)
    expect(world.specialists[0]!.legs).toEqual([])
  })
})
