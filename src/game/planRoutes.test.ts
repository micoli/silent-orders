import { describe, expect, it } from 'vitest'
import type { SpecialistKind } from '../shared/mission/schema'
import type { Command } from '../shared/world/commands'
import { at, worldOf } from '../shared/world/world.fixture'
import { PlanRoutes } from './planRoutes'

const walk = (x: number, y: number): Command => ({ do: 'walk', to: at(x, y), running: false })
const fenced = () =>
  worldOf({
    levels: [{ fences: [{ from: [0, 10], to: [30, 10] }] }],
    team: [{ specialist: 'sapper', start: at(5, 5) }, { specialist: 'spy', start: at(9, 5) }], // biome-ignore format: a list
  })

describe('the ways of a plan', () => {
  it('go from one step to the next', () => {
    const world = fenced()
    world.prepare('spy', walk(9, 8))
    world.prepare('spy', { do: 'crawl' })
    world.prepare('spy', walk(12, 8))
    const steps = new PlanRoutes().stepsOf(world)
    expect(steps.map(({ number, at: { x, y } }) => [number, x, y])).toEqual([[1, 9, 8], [2, 9, 8], [3, 12, 8]]) // biome-ignore format: rows
    expect(steps[2]!.route.map(({ x, y }) => [x, y])).toEqual([[9, 8], [12, 8]]) // biome-ignore format: rows
    expect(new PlanRoutes().standingAfter(world, 'spy', steps[0]!.step.id)).toMatchObject({ x: 9, y: 8 })
  })

  it('tell what is cut off, unless a step may open the way', () => {
    const world = fenced()
    world.prepare('spy', walk(9, 15))
    expect(new PlanRoutes().stepsOf(world)[0]).toMatchObject({ route: [], cutOff: true })
    world.prepare('sapper', { do: 'cut', target: { at: at(9, 10) } })
    const steps = new PlanRoutes().stepsOf(world)
    expect(steps.map(({ cutOff }) => cutOff)).toEqual([false, false])
  })

  it.each<[string, SpecialistKind, Command]>([
    ['hacking its door', 'technician', { do: 'hack', target: { lock: 0 } }],
    ['breaching its hull', 'sapper', { do: 'charge', target: { panel: 0 } }],
  ])('tell that a closed room may be opened by %s', (_, kind, opening) => {
    const shape = { x: 10, y: 4, width: 6, height: 6 }
    const world = worldOf({
      era: '2350',
      faction: 'tharsis',
      airless: true,
      levels: [{ rooms: [{ name: 'store', shape }], doors: [{ from: [10, 5], to: [10, 6.5], locked: true }] }],
      panels: [{ level: 0, from: [12, 10], to: [14, 10] }],
      team: [{ specialist: 'spy', start: at(5, 5) }, { specialist: kind, start: at(5, 8) }], // biome-ignore format: a list
    })
    world.prepare('spy', walk(13, 7))
    expect(new PlanRoutes().stepsOf(world)[0]!.cutOff).toBe(true)
    world.prepare(kind, opening)
    expect(new PlanRoutes().stepsOf(world).map(({ cutOff }) => cutOff)).toEqual([false, false])
  })
})

it('tell the air each walk of a plan costs, after those before it', () => {
  const world = worldOf({
    era: '2350',
    faction: 'tharsis',
    airless: true,
    team: [{ specialist: 'sapper', start: at(2, 2) }, { specialist: 'spy', start: at(9, 5) }], // biome-ignore format: a list
  })
  world.prepare('sapper', walk(2, 20))
  world.prepare('sapper', walk(28, 20))
  world.prepare('sapper', { do: 'walk', to: at(2, 20), running: true })
  const routes = new PlanRoutes()
  const [first, second, third] = routes.stepsOf(world).map(({ air }) => air)
  expect(first).toEqual({ percent: 13, tone: 'plain' })
  expect(second).toEqual({ percent: 19, tone: 'plain' })
  expect(third).toEqual({ percent: 29, tone: 'plain' })
  expect(routes.airAfter(world, 'sapper', null).supply).toBeCloseTo(60 * (1 - 0.6), 0)
})
