import { describe, expect, it } from 'vitest'
import { missionProblems } from '../mission/check'
import { planOf } from '../mission/mission.fixture'
import { findPath } from '../space/path'
import type { Ability, Target } from './commands'
import { doubtOf } from './guardMind'
import { TICK_SECONDS } from './rules'
import { World } from './world'
import { at, run, sentry, worldOf } from './world.fixture'

const NAME = { fr: 'But', en: 'Goal' }
const team = (...members: [string, number, number, object?][]) =>
  members.map(([specialist, x, y, supplies]) => ({ specialist, start: at(x, y), ...(supplies && { supplies }) }))
const use = (ability: Ability, target: Target) => ({ do: ability, target })
const farSpy: [string, number, number] = ['spy', 1, 23]

describe('the pistol', () => {
  it('needs two shots, alerts its target and draws the others', () => {
    const world = worldOf({ team: team(['spy', 12, 5], ['sapper', 1, 23]), guards: [sentry(5, 5, 180), sentry(20, 12, 0)] })
    expect(world.order('spy', use('shoot', { guard: 0 }))).toBe(true)
    run(world, 1)
    expect(world.guards[0]).toMatchObject({ health: 50, state: 'alert' })
    expect(world.guards[1]!.state).toBe('suspicion')
    expect(world.specialists[0]!.supplies.bullets).toBe(7)
    world.order('spy', use('shoot', { guard: 0 }))
    run(world, 1)
    expect(world.guards[0]!.condition).toBe('dead')
    expect(world.killed).toBe(1)
  })

  it('walks into range first, and never fires without bullets', () => {
    const world = worldOf({ team: team(['spy', 20, 5, { bullets: 0 }], ['sapper', 20, 7]), guards: [sentry(5, 5, 180)] })
    expect(world.order('spy', use('shoot', { guard: 0 }))).toBe(false)
    expect(world.order('sapper', use('shoot', { guard: 0 }))).toBe(true)
    run(world, 5, () => world.guards[0]!.health < 100)
    expect(world.specialists[1]!.x).toBeLessThan(14.5)
  })
})

describe('healing', () => {
  it('uses the only medkit, on oneself too', () => {
    const world = worldOf({ team: team(['spy', 5, 5], ['sapper', 6, 6]) })
    expect(world.order('spy', use('heal', { teammate: 'spy' }))).toBe(false)
    world.hurt(world.specialists[0]!, 60)
    expect(world.order('spy', use('heal', { teammate: 'spy' }))).toBe(true)
    run(world, 2.2)
    expect(world.specialists[0]).toMatchObject({ health: 90, supplies: { medkits: 0 } })
    expect(world.can('spy', 'heal')).toBe(false)
  })
})

describe('the spy', () => {
  const dressed = (plan: object) => {
    const world = worldOf({ team: team(['spy', 14, 5], ['infiltrator', 1, 23]), ...plan })
    world.specialists[0]!.uniform = 'guard'
    return world
  }

  it('takes the uniform of a body, once per body', () => {
    const world = worldOf({ team: team(['spy', 3, 5], ['infiltrator', 1, 23]), guards: [sentry(5, 5, 0)] })
    world.fell(world.guards[0]!, 'dead')
    expect(world.order('spy', use('uniform', { guard: 0 }))).toBe(true)
    run(world, 5)
    expect(world.specialists[0]!.uniform).toBe('guard')
    expect(world.targetsFor('spy', 'uniform')).toHaveLength(0)
  })

  it('goes unnoticed by guards, but not by an officer close by', () => {
    const calm = dressed({ guards: [sentry(11, 5, 0)] })
    run(calm, 5)
    expect(calm.guards[0]!.detection).toBe(0)
    const away = dressed({ guards: [sentry(8, 5, 0, 'officer')] })
    run(away, 5)
    expect(away.specialists[0]!.uniform).toBe('guard')
    const close = dressed({ guards: [sentry(11, 5, 0, 'officer')] })
    run(close, 1.8)
    expect(close.specialists[0]!.uniform).toBe('guard')
    expect(doubtOf(close, close.guards[0]!)).toBeGreaterThan(0.8)
    expect(doubtOf(away, away.guards[0]!)).toBe(0)
    run(close, 0.5)
    expect(close.specialists[0]!.uniform).toBeNull()
    expect(close.guards[0]!.state).toBe('alert')
  })

  it('is given away by a weapon or a zone for officers', () => {
    const restricted = [{ level: 0, shape: { x: 12, y: 3, width: 4, height: 4 } }]
    for (const [uniform, alerts] of [
      ['guard', 1],
      ['officer', 0],
    ] as const) {
      const world = dressed({ guards: [sentry(11, 5, 0)], restricted })
      world.specialists[0]!.uniform = uniform
      run(world, 1)
      expect(world.alerts).toBe(alerts)
    }
    const armed = dressed({ guards: [sentry(9, 5, 0), sentry(20, 5, 180)] })
    armed.order('spy', use('shoot', { guard: 1 }))
    run(armed, 2)
    expect(armed.specialists[0]!.uniform).toBeNull()
  })

  it('holds a guard who then turns their back on the others, for a while', () => {
    const world = dressed({ guards: [sentry(11, 5, 180)] })
    expect(world.order('spy', use('talk', { guard: 0 }))).toBe(true)
    run(world, 5)
    expect(Math.cos(world.guards[0]!.facing)).toBeCloseTo(1, 1)
    run(world, 20)
    expect(Math.cos(world.guards[0]!.facing)).toBeCloseTo(-1, 1)
    expect(world.order('spy', use('talk', { guard: 0 }))).toBe(false)
  })

  it('makes guards look at a stone without leaving their post', () => {
    const world = worldOf({ team: team(['spy', 5, 12], ['infiltrator', 1, 23]), guards: [sentry(5, 5, 270)] })
    world.order('spy', use('stone', { at: at(10, 5) }))
    run(world, 2)
    expect(world.guards[0]).toMatchObject({ x: 5, y: 5, state: 'calm' })
    expect(Math.cos(world.guards[0]!.facing)).toBeCloseTo(1, 1)
    run(world, 4)
    expect(Math.sin(world.guards[0]!.facing)).toBeCloseTo(-1, 1)
  })
})

describe('the sapper', () => {
  const FENCE = { levels: [{ fences: [{ from: [0, 10], to: [30, 10] }] }] }

  it('cuts a way through a fence', () => {
    const world = worldOf({ ...FENCE, team: team(['sapper', 5, 5], farSpy) })
    expect(findPath(world.mission, at(5, 5), at(5, 15))).toHaveLength(0)
    expect(world.order('sapper', use('cut', { at: at(8.2, 10.3) }))).toBe(true)
    run(world, 8, () => world.cuts.length > 0)
    expect(findPath(world.mission, at(5, 5), at(5, 15)).length).toBeGreaterThan(0)
    expect(world.order('sapper', use('cut', { at: at(20, 5) }))).toBe(false)
  })

  it('makes a mission playable that a fence would close', () => {
    const plan = { ...FENCE, extraction: { level: 0, shape: { x: 10, y: 1, width: 3, height: 3 } } }
    const members = (kind: string) => team([kind, 2, 11], ['spy', 4, 11])
    expect(missionProblems(planOf({ ...plan, team: members('sapper') }))).toEqual([])
    expect(missionProblems(planOf({ ...plan, team: members('infiltrator') }))).toHaveLength(2)
  })

  it('sets a trap that takes down the guard who walks on it', () => {
    const patrol = [at(5, 5, { wait: 8, facing: 180 }), at(15, 5)]
    const world = worldOf({ team: team(['sapper', 14, 7], farSpy), guards: [{ kind: 'patroller', patrol }] })
    world.order('sapper', use('trap', { at: at(14, 5) }))
    run(world, 3)
    expect(world.traps).toHaveLength(1)
    world.walkTo('sapper', at(14, 20))
    run(world, 15, () => world.guards[0]!.condition === 'dead')
    expect(world.guards[0]!.condition).toBe('dead')
    expect(world.traps).toHaveLength(0)
  })

  it('throws a grenade that spares who stands behind a wall', () => {
    const levels = [{ walls: [{ from: [12, 0], to: [12, 10] }] }]
    const world = worldOf({ levels, team: team(['sapper', 3, 5], farSpy), guards: [sentry(9, 5, 0), sentry(13, 5, 0)] })
    world.order('sapper', use('grenade', { at: at(10.8, 5) }))
    run(world, 3)
    expect(world.guards.map(({ condition }) => condition)).toEqual(['dead', 'up'])
    expect(world.specialists[0]!.supplies.grenades).toBe(1)
  })

  it('destroys a target with a charge, and has time to leave', () => {
    const objectives = [{ kind: 'destroy', name: NAME, target: { model: 'antenna', ...at(10, 5) } }]
    const world = worldOf({ objectives, team: team(['sapper', 5, 5], farSpy) })
    expect(world.order('sapper', use('charge', { objective: 0 }))).toBe(true)
    run(world, 10, () => world.charges.length > 0)
    expect(world.order('sapper', use('charge', { objective: 0 }))).toBe(false)
    world.walkTo('sapper', at(5, 5))
    run(world, 21)
    expect(world.done).toEqual([true])
    expect(world.specialists[0]!.health).toBe(100)
  })
})

describe('climbing', () => {
  const links = [{ kind: 'climb', from: at(5.5, 6), to: { level: 1, x: 6.5, y: 6 } }]
  const levels = [{}, { floors: [{ x: 6, y: 3, width: 6, height: 6 }] }]

  it('is for the infiltrator, with free hands', () => {
    const world = worldOf({ links, levels, team: team(['infiltrator', 3, 6], ['spy', 3, 8]) })
    const top = { level: 1, x: 8, y: 6 }
    expect(world.walkTo('spy', top)).toBeNull()
    expect(world.walkTo('infiltrator', top)).not.toBeNull()
    run(world, 8)
    expect(world.specialists[0]).toMatchObject({ level: 1, x: 8 })
  })
})

describe('objectives', () => {
  const plan = {
    objectives: [
      { kind: 'take', name: NAME, item: 'tapes', at: at(25, 22) },
      { kind: 'quiet', name: NAME, optional: true },
    ],
    team: team(['spy', 27.5, 21.5], ['sapper', 28.5, 22.5]),
  }

  it('are needed before the extraction', () => {
    const world = worldOf(plan)
    run(world, 1)
    expect(world.outcome).toBe('playing')
    expect(world.order('spy', use('take', { objective: 0 }))).toBe(true)
    run(world, 4)
    expect(world.done[0]).toBe(true)
    world.walkTo('spy', at(27.5, 21.5))
    run(world, 4)
    expect(world.outcome).toBe('won')
    expect(world.isDone(1)).toBe(true)
  })

  it('must be within reach of the team', () => {
    const closed = { ...plan.objectives[0], at: { level: 0, x: 5, y: 5 } }
    const levels = [{ rooms: [{ name: 'vault', shape: { x: 3, y: 3, width: 4, height: 4 } }] }]
    const members = [
      { specialist: 'spy', start: at(12, 2) },
      { specialist: 'infiltrator', start: at(12, 4) },
    ]
    expect(missionProblems(planOf({ levels, objectives: [closed], team: members }))).toEqual(['Nobody can reach objective 1'])
  })
})

describe('a plan', () => {
  it('starts every prepared action at the same moment', () => {
    const world = worldOf({
      team: team(['infiltrator', 3, 5], ['spy', 3, 8]),
      guards: [sentry(6, 5, 0)],
    })
    expect(world.prepare('infiltrator', use('stun', { guard: 0 }))).toBe(true)
    expect(world.prepare('spy', { do: 'walk', to: at(3, 12), running: false })).toBe(true)
    run(world, 2)
    expect(world.specialists.map(({ x, y }) => [x, y])).toEqual([[3, 5], [3, 8]]) // biome-ignore format: pairs
    world.launch()
    expect(world.prepared).toEqual({})
    run(world, 3)
    expect(world.guards[0]!.condition).toBe('stunned')
    expect(world.specialists[1]!.y).toBeCloseTo(12)
  })
})

describe('a save', () => {
  it('goes on exactly like the round it was taken from', () => {
    const world = worldOf({
      levels: [{ fences: [{ from: [0, 10], to: [30, 10] }] }],
      team: team(['sapper', 5, 8], ['infiltrator', 9, 5]),
      guards: [sentry(5, 5, 0), { kind: 'patroller', patrol: [at(20, 3), at(20, 8)] }],
      alarms: [at(25, 5)],
      reinforcements: { entry: at(28, 2), count: 2 },
    })
    const original = world.mission
    world.order('sapper', use('cut', { at: at(5, 10) }))
    run(world, 6)
    expect(world.cuts).toHaveLength(1)
    const copy = World.restore(original, JSON.parse(JSON.stringify(world.save())))
    for (let i = 0; i < 20 / TICK_SECONDS; i++) for (const each of [world, copy]) each.step(TICK_SECONDS)
    expect(copy.save()).toEqual(world.save())
    expect(copy.mission.levels[0]!.free).toEqual(world.mission.levels[0]!.free)
  })
})

describe('someone crawling', () => {
  const crawlTo = (ability: 'knife' | 'stun', guard: object) => {
    const world = worldOf({ team: team(['infiltrator', 5, 10], farSpy), guards: [guard] })
    world.order('infiltrator', { do: 'crawl' })
    expect(world.order('infiltrator', { do: ability, target: { guard: 0 } })).toBe(true)
    return world
  }

  it('stands up at the last moment to kill, then lies down again', () => {
    const world = crawlTo('knife', sentry(10, 10, 0))
    const [who] = world.specialists
    run(world, 10, () => !who!.crawling)
    expect(10 - who!.x).toBeLessThanOrEqual(1.6)
    expect(10 - who!.x).toBeGreaterThan(1.4)
    run(world, 2)
    expect(world.guards[0]!.condition).toBe('dead')
    expect(who!.crawling).toBe(true)
  })

  it('catches a guard who walks away, faster than one crawls', () => {
    const patrol = { kind: 'patroller', patrol: [at(8, 10, { wait: 0 }), at(28, 10, { wait: 0 })] }
    const world = crawlTo('stun', patrol)
    run(world, 12, () => world.guards[0]!.condition !== 'up')
    expect(world.guards[0]!.condition).toBe('stunned')
  })

  it('lies down again when sent elsewhere instead', () => {
    const world = crawlTo('knife', sentry(10, 10, 0))
    const [who] = world.specialists
    run(world, 10, () => !who!.crawling)
    world.walkTo('infiltrator', at(5, 10))
    expect(who!.crawling).toBe(true)
  })
})
