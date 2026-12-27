import { describe, expect, it } from 'vitest'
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
})
