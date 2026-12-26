import { describe, expect, it } from 'vitest'
import { missionProblems } from '../mission/check'
import { planOf } from '../mission/mission.fixture'
import { isInWater } from '../space/path'
import { raise } from './guardMind'
import { AIR } from './rules'
import type { World } from './world'
import { at, run, sentry, worldOf } from './world.fixture'

// Across the whole field, from 10 to 18.
const river = (more = {}, x = 10, width = 8) => ({
  levels: [{ surfaces: [{ kind: 'water', shape: { x, y: 0, width, height: 24 } }], ...more }],
})
const team = (x: number, y: number) => [
  { specialist: 'diver', start: at(x, y) },
  { specialist: 'infiltrator', start: at(1, 23) },
]
const drown = { do: 'drown' as const, target: { guard: 0 } }
const diverAt = (world: World, x: number, y: number, crawling = false) => {
  const diver = world.specialists[0]!
  Object.assign(diver, { x, y, crawling, wet: isInWater(world.mission, at(x, y)) })
  return diver
}

describe('swimming', () => {
  it('takes the diver across, more slowly, and nobody else', () => {
    const world = worldOf({ team: team(8, 5), ...river() })
    expect(world.walkTo('infiltrator', at(22, 5))).toBeNull()
    expect(world.walkTo('diver', at(22, 5))).not.toBeNull()
    run(world, 10, () => world.specialists[0]!.wet)
    const { x } = world.specialists[0]!
    run(world, 1)
    expect(world.specialists[0]!.x - x).toBeCloseTo(1.6, 1)
    run(world, 10)
    expect(world.specialists[0]).toMatchObject({ x: 22, y: 5, wet: false })
  })

  it('is stopped by a fence across the water', () => {
    const world = worldOf({ team: team(8, 5), ...river({ fences: [{ from: [14, 0], to: [14, 24] }] }) })
    expect(world.walkTo('diver', at(12, 5))).not.toBeNull()
    expect(world.walkTo('diver', at(22, 5))).toBeNull()
  })

  it('goes around by land when it is quicker', () => {
    const pond = { levels: [{ surfaces: [{ kind: 'water', shape: { x: 10, y: 4, width: 6, height: 10 } }] }] }
    const world = worldOf({ team: team(9, 4.5), ...pond })
    world.walkTo('diver', at(17, 4.5))
    run(world, 10, () => world.specialists[0]!.wet)
    expect(world.specialists[0]!.wet).toBe(false)
  })

  it('counts in what a mission lets its team reach', () => {
    const surfaces = [{ kind: 'water', shape: { x: 6, y: 0, width: 4, height: 12 } }]
    const plan = { levels: [{ surfaces }], objectives: [{ kind: 'take', name: { fr: 'x', en: 'x' }, item: 'key', at: at(13, 3) }] }
    const extraction = { level: 0, shape: { x: 1, y: 6, width: 3, height: 3 } }
    const teamWith = (specialist: string) => [{ specialist, start: at(2, 2) }, { specialist: 'spy', start: at(2, 4) }] // biome-ignore format: a team
    expect(missionProblems(planOf({ ...plan, extraction, team: teamWith('diver') }))).toEqual([])
    expect(missionProblems(planOf({ ...plan, extraction, team: teamWith('sapper') }))).toHaveLength(1)
  })
})

describe('being seen in the water', () => {
  const seenAt = (x: number, crawling = false) => {
    const world = worldOf({ team: team(2, 2), guards: [sentry(20, 5, 180)], ...river() })
    diverAt(world, x, 5, crawling)
    run(world, 1)
    return world.guards[0]!.detection > 0
  }

  it('takes a guard close by, and never happens under water', () => {
    expect(seenAt(12)).toBe(false)
    expect(seenAt(16)).toBe(true)
    expect(seenAt(16, true)).toBe(false)
  })

  it('happens again once out of air', () => {
    const world = worldOf({ team: team(2, 2), guards: [sentry(20, 5, 180)], ...river() })
    const diver = diverAt(world, 16, 5, true)
    run(world, AIR.seconds - 0.5)
    expect(world.guards[0]!.detection).toBe(0)
    run(world, 1.5)
    expect(diver.crawling).toBe(false)
    expect(world.guards[0]!.detection).toBeGreaterThan(0)
  })

  it('needs some breath to dive again', () => {
    const world = worldOf({ team: team(2, 2), ...river() })
    diverAt(world, 14, 5).air = 0
    expect(world.toggleCrawl('diver')).toBe(false)
    run(world, 1.2)
    expect(world.toggleCrawl('diver')).toBe(true)
  })
})

describe('a guard by the water', () => {
  it('is drowned without a trace', () => {
    const guards = [sentry(18.8, 5, 0), sentry(24, 5, 180)]
    const world = worldOf({ team: team(2, 2), guards, ...river() })
    diverAt(world, 15, 5, true)
    world.step(0.05)
    expect(world.order('diver', drown)).toBe(true)
    run(world, 5)
    expect(world.guards.map(({ id }) => id)).toEqual([1])
    expect(world).toMatchObject({ killed: 1, alerts: 0 })
  })

  it('is safe from the diver further away or behind a fence', () => {
    const away = worldOf({ team: team(16, 5), guards: [sentry(21, 5, 0)], ...river({}, 10, 4) })
    const fenced = worldOf({ team: team(20, 5), guards: [sentry(19, 5, 0)], ...river({ fences: [{ from: [18.4, 0], to: [18.4, 24] }] }) })
    for (const world of [away, fenced]) expect(world.order('diver', drown)).toBe(false)
  })

  it('is followed along the bank without leaving the water', () => {
    const guards = [{ kind: 'patroller', patrol: [at(11, 13), at(19, 13)] }]
    const levels = [
      {
        surfaces: [
          river({}, 4, 6).levels[0]!.surfaces[0]!,
          river({}, 20, 6).levels[0]!.surfaces[0]!,
          { kind: 'water', shape: { x: 10, y: 14, width: 10, height: 8 } },
        ],
      },
    ]
    const world = worldOf({ team: team(2, 2), guards, levels })
    const diver = diverAt(world, 9, 11)
    world.step(0.05)
    world.order('diver', drown)
    for (let i = 0; i < 160; i++) {
      world.step(0.05)
      expect(diver.wet).toBe(true)
    }
    expect(diver.x).toBeGreaterThan(15)
  })

  it('searches the bank for a diver who disappeared, then calms down', () => {
    const world = worldOf({ team: team(2, 2), guards: [sentry(28, 5, 180)], ...river({}, 6, 18) })
    const diver = diverAt(world, 15, 5)
    raise(world, world.guards[0]!, diver)
    diver.crawling = true
    run(world, 8)
    const [guard] = world.guards
    expect(guard).toMatchObject({ state: 'search' })
    expect(guard!.focus.x).toBeGreaterThan(5)
    expect(isInWater(world.mission, guard!.focus)).toBe(false)
    diverAt(world, 2, 2)
    run(world, 45, () => guard!.state === 'calm')
    expect(guard!.state).toBe('calm')
  })
})

it('falls on the bank when shot in the water', () => {
  const world = worldOf({ team: team(2, 2), ...river() })
  const diver = diverAt(world, 14, 5)
  world.hurt(diver, 200)
  expect(diver).toMatchObject({ condition: 'down', wet: false })
  expect(isInWater(world.mission, diver)).toBe(false)
})
