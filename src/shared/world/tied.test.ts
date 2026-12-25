import { describe, expect, it } from 'vitest'
import { hurtGuard } from './orders'
import { CRY_SECONDS, STUN_SECONDS } from './rules'
import { World } from './world'
import { at, run, sentry, worldOf } from './world.fixture'

const team = [
  { specialist: 'infiltrator', start: at(2, 5) },
  { specialist: 'spy', start: at(1, 23) },
]
const TARGET = { guard: 0 }

// The first guard lies stunned beside the infiltrator, the others stand where asked.
const worldWith = (...others: object[]) => {
  const world = worldOf({ team, guards: [sentry(3, 5, 0), ...others] })
  world.fell(world.guards[0]!, 'stunned')
  return world
}
const tie = (world: World) => {
  expect(world.order('infiltrator', { do: 'tie', target: TARGET })).toBe(true)
  run(world, 5, () => world.guards[0]!.tied)
  expect(world.guards[0]!.tied).toBe(true)
}
const awaken = (world: World) => {
  world.guards[0]!.wakesIn = 0.1
  run(world, 1, () => world.guards[0]!.condition === 'crying')
  expect(world.guards[0]!.condition).toBe('crying')
}

describe('tying up', () => {
  it('takes three seconds and does not delay the awakening', () => {
    const world = worldWith()
    world.order('infiltrator', { do: 'tie', target: TARGET })
    run(world, 2.5)
    expect(world.guards[0]!.tied).toBe(false)
    run(world, 1.5)
    expect(world.guards[0]!.tied).toBe(true)
    expect(world.guards[0]!.wakesIn).toBeCloseTo(STUN_SECONDS - 4, 1)
  })

  it('is only for the infiltrator, on a stunned guard who is on the ground and not tied yet', () => {
    const world = worldWith(sentry(20, 5, 0))
    const isOffered = (guard: number) => world.order('infiltrator', { do: 'tie', target: { guard } })
    expect(world.order('spy', { do: 'tie', target: TARGET })).toBe(false)
    expect(isOffered(1)).toBe(false)
    world.guards[0]!.carried = true
    expect(isOffered(0)).toBe(false)
    world.guards[0]!.carried = false
    tie(world)
    expect(isOffered(0)).toBe(false)
  })

  it('fails when the guard wakes up first', () => {
    const world = worldWith()
    world.guards[0]!.wakesIn = 2
    world.order('infiltrator', { do: 'tie', target: TARGET })
    run(world, 2.5)
    expect(world.guards[0]).toMatchObject({ tied: false, condition: 'up' })
  })
})

describe('a tied guard who is awake', () => {
  it('cries out at once, then regularly, without moving, seeing anyone or sealing the extraction', () => {
    const world = worldWith()
    tie(world)
    awaken(world)
    const { x, y } = world.guards[0]!
    let cries = 0
    let last = 0
    run(world, CRY_SECONDS * 2 + 1, () => {
      const { cryIn } = world.guards[0]!
      if (cryIn > last) cries++
      last = cryIn
      return false
    })
    expect(cries).toBe(3)
    expect(world.guards[0]).toMatchObject({ x, y, detection: 0 })
    expect(world.alerts).toBe(0)
    expect(world.sealed).toBe(false)
  })

  it('draws the guards within ten cells only', () => {
    const world = worldWith(sentry(12, 5, 0), sentry(16, 5, 0))
    tie(world)
    awaken(world)
    run(world, 0.2)
    expect(world.guards.slice(1).map(({ state }) => state)).toEqual(['suspicion', 'calm'])
  })

  it('is carried and keeps crying from there', () => {
    const world = worldWith()
    tie(world)
    awaken(world)
    world.order('infiltrator', { do: 'carry', target: TARGET })
    run(world, 1)
    world.walkTo('infiltrator', at(12, 5))
    const isHeardFromThere = () => world.noises.some(({ x }) => x > 8)
    run(world, CRY_SECONDS, isHeardFromThere)
    expect(world.specialists[0]!.carrying).toBe(0)
    expect(isHeardFromThere()).toBe(true)
    expect(world.can('infiltrator', 'stun')).toBe(false)
  })

  it('stays on the shoulder when waking up there', () => {
    const world = worldWith()
    tie(world)
    world.order('infiltrator', { do: 'carry', target: TARGET })
    run(world, 1)
    awaken(world)
    expect(world.specialists[0]!.carrying).toBe(0)
  })

  it('can be silenced again, and stays tied', () => {
    const world = worldWith()
    tie(world)
    awaken(world)
    world.order('infiltrator', { do: 'stun', target: TARGET })
    run(world, 1)
    expect(world.guards[0]).toMatchObject({ condition: 'stunned', tied: true })
    expect(world.stunned).toBe(2)
  })

  it('raises no alert when hurt', () => {
    const world = worldWith()
    tie(world)
    awaken(world)
    hurtGuard(world, world.guards[0]!, 10, at(2, 5))
    expect(world.guards[0]!.state).toBe('calm')
    expect(world.alerts).toBe(0)
  })
})

describe('a tied guard who is found', () => {
  for (const awake of [true, false]) {
    it(`alerts who sees them, then is freed and searches, ${awake ? 'awake' : 'stunned'}`, () => {
      const world = worldWith(sentry(9, 5, awake ? 0 : 180))
      Object.assign(world.guards[0]!, { tied: true })
      Object.assign(world.specialists[0]!, { x: 1, y: 22 })
      if (awake) awaken(world)
      run(world, 30, () => world.alerts > 0)
      expect(world.alerts).toBe(1)
      run(world, 30, () => world.guards[1]!.untying > 0)
      const from = world.time
      run(world, 10, () => !world.guards[0]!.tied)
      expect(world.time - from).toBeCloseTo(3, 0)
      expect(world.guards.map(({ condition, state }) => [condition, state])).toEqual([
        ['up', 'search'],
        ['up', 'search'],
      ])
    })
  }

  it('is not freed through a wall', () => {
    const walls = [{ from: [4, 0], to: [4, 24] }]
    const world = worldOf({ team, guards: [sentry(3.5, 5, 0), sentry(4.5, 5, 0)], levels: [{ walls }] })
    world.fell(world.guards[0]!, 'stunned')
    Object.assign(world.guards[0]!, { tied: true, found: true })
    run(world, 5)
    expect(world.guards[0]!.tied).toBe(true)
  })
})

it('is understood in a save made before guards could be tied', () => {
  const world = worldWith()
  const old = world.save()
  for (const guard of old.guards) for (const key of ['tied', 'cryIn', 'untying'] as const) delete (guard as Partial<typeof guard>)[key]
  expect(World.restore(world.mission, old).guards[0]).toMatchObject({ tied: false, cryIn: 0, untying: 0 })
})
