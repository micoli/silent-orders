import { describe, expect, it } from 'vitest'
import { inAirlock } from '../shared/world/body'
import { TICK_SECONDS, VACUUM } from '../shared/world/rules'
import type { World } from '../shared/world/world'
import { at, run, worldOf } from '../shared/world/world.fixture'
import { airCostOf, airSpent, airStateOf, isAirShown, legsTo, walkerOf } from './air'

const airless = (first: string, more: object = {}) =>
  worldOf({
    era: '2350',
    faction: 'tharsis',
    airless: true,
    levels: [{ rooms: [{ name: 'post', shape: { x: 8, y: 4, width: 6, height: 8 } }] }],
    links: [{ kind: 'airlock', from: at(7, 7), to: at(9, 7) }],
    team: [{ specialist: first, start: at(3, 7) }, { specialist: 'spy', start: at(2, 20) }], // biome-ignore format: a list
    ...more,
  })

const costOf = (world: World, to: ReturnType<typeof at>, running = false) => {
  const who = world.specialists[0]!
  return airSpent(world.mission, who, legsTo(world.mission, who, who, to), walkerOf(who, running))
}

// What the rules themselves take for the same walk.
const spentBy = (world: World, to: ReturnType<typeof at>, running = false) => {
  const who = world.specialists[0]!
  const before = who.supply
  world.walkTo(who.kind, to, running)
  world.step(TICK_SECONDS)
  run(world, 30, () => !who.legs.length)
  return before - who.supply
}

describe('the air a walk costs', () => {
  it.each([
    ['walking', false],
    ['running', true],
  ])('is what the rules take when %s outside', (_, running) => {
    const to = at(3, 17)
    const world = airless('infiltrator')
    const expected = costOf(world, to, running)
    expect(expected).toBeCloseTo(running ? (10 / 4.5) * VACUUM.running : 10 / 2.4, 1)
    expect(spentBy(world, to, running)).toBeCloseTo(expected, 0)
  })

  it('leaves out airlocks and compartments', () => {
    const world = airless('infiltrator')
    const inside = at(12, 7)
    const expected = costOf(world, inside)
    expect(expected).toBeCloseTo(4 / 2.4, 0)
    expect(spentBy(world, inside)).toBeCloseTo(expected, 0)
    expect(inAirlock(world.specialists[0]!)).toBe(false)
    expect(costOf(world, at(12, 10))).toBe(0)
  })

  it('is half for the diver', () => {
    const [infiltrator, diver] = ['infiltrator', 'diver'].map((kind) => costOf(airless(kind), at(3, 17)))
    expect(diver).toBeCloseTo(infiltrator! / 2, 5)
  })

  it('counts the swim of a diver in open space', () => {
    const space = { levels: [{ surfaces: [{ kind: 'space', shape: { x: 0, y: 0, width: 30, height: 24 } }] }], links: [] }
    const world = airless('diver', space)
    world.step(TICK_SECONDS)
    const to = at(3, 17)
    const expected = costOf(world, to)
    expect(expected).toBeCloseTo((10 / 1.6) * VACUUM.diver, 1)
    expect(spentBy(world, to)).toBeCloseTo(expected, 0)
  })

  it('is nothing where there is air everywhere', () => {
    const world = airless('infiltrator', { airless: false, links: [] })
    expect(costOf(world, at(3, 17))).toBe(0)
  })

  it('tells what is left too short, or too low', () => {
    const { mission } = airless('infiltrator')
    expect(airCostOf(mission, 0, 60)).toBeNull()
    expect(airCostOf(mission, 6, 60)).toEqual({ percent: 10, tone: 'plain' })
    expect(airCostOf(mission, 6, 20)).toEqual({ percent: 10, tone: 'low' })
    expect(airCostOf(mission, 12, 10)).toEqual({ percent: 20, tone: 'short' })
  })
})

describe('the air shown', () => {
  it('warns at a quarter, and tells none left apart', () => {
    expect([1, 0.26, 0.25, 0.01, 0].map(airStateOf)).toEqual(['ok', 'ok', 'low', 'low', 'out'])
  })

  it('is hidden when full and inside', () => {
    expect(isAirShown(1, false)).toBe(false)
    expect(isAirShown(1, true)).toBe(true)
    expect(isAirShown(0.8, false)).toBe(true)
  })
})
