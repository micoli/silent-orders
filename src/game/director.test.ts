import { describe, expect, it } from 'vitest'
import { at, run, sentry, worldOf } from '../shared/world/world.fixture'
import { Director } from './director'

const NOBODY = new Map()
const TEAM = [
  { specialist: 'infiltrator', start: at(3, 3) },
  { specialist: 'sapper', start: at(23, 3) },
]

const walk = (x: number, y: number) => ({ do: 'walk' as const, to: at(x, y), running: false })

describe('Director', () => {
  it('leaves the view as it is when nobody acts', () => {
    expect(new Director().direct(worldOf({ team: TEAM }), NOBODY, 0.1)).toBeNull()
  })

  it('shows who is in action, then whoever takes over', () => {
    const world = worldOf({ team: TEAM })
    const director = new Director()
    world.order('infiltrator', walk(4, 3))
    run(world, 0.2)
    const shot = director.direct(world, NOBODY, 0.1)!
    expect(shot.cast).toEqual([0])
    expect(shot.x).toBeCloseTo(world.specialists[0]!.x)
    run(world, 5)
    world.order('sapper', walk(23, 8))
    run(world, 0.2)
    expect(director.direct(world, NOBODY, 0.1)!.cast).toEqual([1])
  })

  it('widens the view for two of them moving at once', () => {
    const world = worldOf({ team: TEAM })
    const director = new Director()
    world.order('infiltrator', walk(3, 8))
    run(world, 0.2)
    const alone = director.direct(world, NOBODY, 0.1)!
    world.order('sapper', walk(23, 8))
    run(world, 0.2)
    const both = director.direct(world, NOBODY, 0.1)!
    expect(both.cast).toEqual([0, 1])
    expect(both.span).toBeGreaterThan(20)
    expect(both.span).toBeGreaterThan(alone.span)
    expect(both.x).toBeCloseTo(13, 0)
  })

  it('shows an order that is over at once', () => {
    const world = worldOf({ team: TEAM })
    expect(new Director().direct(world, new Map([['sapper', world.time]]), 0.1)!.cast).toEqual([1])
  })

  it('closes in on a guard who sees a specialist, even while another one moves', () => {
    const world = worldOf({ team: TEAM, guards: [sentry(7, 3, 180)] })
    const director = new Director()
    world.order('sapper', walk(23, 8))
    run(world, 0.2)
    const shot = director.direct(world, NOBODY, 0.1)!
    expect(world.guards[0]!.detection).toBeGreaterThan(0)
    expect(shot.cast).toEqual([0])
    expect(shot.x).toBeCloseTo(5, 0)
    expect(shot.span).toBeLessThan(14)
  })

  it('does not close in on a guard who looks elsewhere', () => {
    const world = worldOf({ team: TEAM, guards: [sentry(7, 3, 0)] })
    run(world, 0.2)
    expect(new Director().direct(world, NOBODY, 0.1)).toBeNull()
  })

  it('leaves the view for a while to the player who moved it', () => {
    const world = worldOf({ team: TEAM })
    const director = new Director()
    world.order('infiltrator', walk(3, 20))
    run(world, 0.2)
    director.yield()
    expect(director.direct(world, NOBODY, 1)).toBeNull()
    expect(director.direct(world, NOBODY, 5)).not.toBeNull()
  })
})
