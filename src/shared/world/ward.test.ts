import { describe, expect, it } from 'vitest'
import { distance } from '../geometry/polygon'
import { missionProblems } from '../mission/check'
import { planOf } from '../mission/mission.fixture'
import { World } from './world'
import { at, run, sentry, worldOf } from './world.fixture'

const team = [
  { specialist: 'infiltrator', start: at(2, 5) },
  { specialist: 'spy', start: at(1, 23) },
]
const name = { fr: 'Otages', en: 'Hostages' }
const zone = { x: 16, y: 2, width: 8, height: 8 }
const escort = (more = {}) => ({ kind: 'escort', name, group: 0, level: 0, shape: zone, ...more })
const group = (members: object[], more = {}) => ({ name, look: 'captive', members, ...more })
const TAKE = { do: 'escort', target: { ward: 0 } } as const

const worldWith = (members = [at(4, 5), at(5, 5), at(6, 5)], more: object = {}, tied = false) =>
  worldOf({ team, wards: [group(members, { tied })], objectives: [escort()], ...more })

const take = (world: World) => {
  expect(world.order('infiltrator', TAKE)).toBe(true)
  run(world, 8, () => world.escorts[0]!.by !== null)
  expect(world.escorts[0]!.by).toBe('infiltrator')
}

describe('wards', () => {
  it('are taken in charge as a whole group and follow in file', () => {
    const world = worldWith()
    take(world)
    world.walkTo('infiltrator', at(12, 15))
    run(world, 15)
    const who = world.specialists[0]!
    expect(world.wards.map((ward) => distance(ward, who) < 4)).toEqual([true, true, true])
  })

  it('are untied on the way, which takes longer', () => {
    const world = worldWith(undefined, {}, true)
    world.order('infiltrator', TAKE)
    run(world, 2)
    expect(world.escorts[0]!.tied).toBe(true)
    run(world, 4)
    expect(world.escorts[0]).toMatchObject({ tied: false, by: 'infiltrator' })
  })

  it('wait where told to', () => {
    const world = worldWith()
    take(world)
    expect(world.order('infiltrator', { do: 'wait' })).toBe(true)
    world.walkTo('infiltrator', at(12, 15))
    run(world, 10)
    expect(world.wards[0]).toMatchObject({ x: 4, y: 5 })
  })

  it('meet the objective once in the zone, and the mission can then be won', () => {
    const world = worldWith()
    take(world)
    world.walkTo('infiltrator', at(21, 7))
    run(world, 25, () => world.done[0]!)
    expect(world.done[0]).toBe(true)
    expect(world.wards.every(({ safe }) => safe)).toBe(true)
  })

  it('scatter once safe and are seen no more, when the objective says so', () => {
    const world = worldWith(undefined, { objectives: [escort({ scatter: true })] })
    take(world)
    world.walkTo('infiltrator', at(21, 7))
    run(world, 25, () => world.done[0]!)
    run(world, 10)
    expect(world.wards.every(({ gone }) => gone)).toBe(true)
    expect(new Set(world.wards.map(({ x, y }) => `${x} ${y}`)).size).toBe(3)
  })

  it('are ignored by guards until taken in charge', () => {
    const world = worldOf({ team, guards: [sentry(10, 5, 180)], wards: [group([at(7, 5)])], objectives: [escort()] })
    for (const who of world.specialists) who.waiting = true
    run(world, 8)
    expect(world.alerts).toBe(0)
  })

  it('are seen and shot by guards with no specialist in sight', () => {
    const world = worldWith([at(4, 5)], { guards: [sentry(24, 15, 180)] })
    take(world)
    world.order('infiltrator', { do: 'wait' })
    world.walkTo('infiltrator', at(2, 20))
    run(world, 6)
    world.guards[0]!.x = 9
    world.guards[0]!.y = 5
    world.guards[0]!.patrol = [{ level: 0, x: 9, y: 5, facing: 180, wait: 0 }]
    run(world, 12, () => world.outcome !== 'playing')
    expect(world.alerts).toBe(1)
    expect(world.outcome).toBe('lost')
  })

  it('may be partly lost when fewer are asked for', () => {
    const world = worldWith(undefined, { objectives: [escort({ minimum: 2 })] })
    world.hurtWard(world.wards[0]!, 1000)
    run(world, 0.2)
    expect(world.outcome).toBe('playing')
    world.hurtWard(world.wards[1]!, 1000)
    run(world, 0.2)
    expect(world.outcome).toBe('lost')
  })

  it('are kept by a save', () => {
    const world = worldWith()
    take(world)
    const restored = World.restore(world.mission, world.save())
    expect(restored.escorts[0]!.by).toBe('infiltrator')
    expect(restored.wards).toHaveLength(3)
  })

  it('can be a step of a plan', () => {
    const world = worldWith()
    expect(world.prepare('infiltrator', TAKE)).toBe(true)
    expect(world.prepare('infiltrator', { do: 'wait' })).toBe(true)
    world.launch()
    run(world, 10, () => !world.plan.running)
    expect(world.plan.failed).toBeNull()
    expect(world.escorts[0]).toMatchObject({ taken: true, by: null })
  })
})

describe('a mission with wards', () => {
  const problemsWith = (objectives: object[]) => {
    const json = planOf({ team, wards: [group([at(4, 5)])], objectives })
    return missionProblems(json)
  }

  it('asks for an objective for each group, and no more wards than it holds', () => {
    expect(problemsWith([])).toContain('No objective escorts ward group 1')
    expect(problemsWith([escort({ minimum: 2 })])).toContain('Objective 1 asks for more wards than the group holds')
  })
})
