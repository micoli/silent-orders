import { describe, expect, it } from 'vitest'
import { lighten } from '../../net/lighten'
import { isInVacuum } from '../mission/compile'
import { findPath } from '../space/path'
import { canSee } from '../space/sight'
import { inAirlock } from './body'
import type { Command } from './commands'
import { closestSeen, raise } from './guardMind'
import { medalsOf } from './medals'
import { chestAt } from './specialist'
import { World } from './world'
import { at, run, sentry, worldOf } from './world.fixture'

const AIRLESS = { era: '2350', faction: 'tharsis', airless: true }

const room = (name: string, x: number) => ({ name, shape: { x, y: 4, width: 8, height: 8 } })
const airlock = (x: number) => ({ kind: 'airlock', from: at(x - 1, 7), to: at(x + 1, 7) })
const panel = (x: number) => ({ level: 0, from: [x, 7], to: [x, 9] })

// Two rooms in the vacuum, each with an airlock on its left and a hull panel on its right.
const yard = {
  ...AIRLESS,
  levels: [{ rooms: [room('hall', 8), room('shed', 19)] }],
  links: [airlock(8), airlock(19)],
  panels: [panel(16), panel(27)],
  reinforcements: { entry: at(2, 2), count: 2 },
}

const team = (sapper: [number, number] = [2, 22], spy: [number, number] = [3, 22]) => [
  { specialist: 'sapper', start: at(...sapper) },
  { specialist: 'spy', start: at(...spy) },
]

const patroller = (...stops: [number, number][]) => ({ kind: 'patroller', patrol: stops.map((stop) => at(...stop)) })

const yardWorld = (more: object = {}) => worldOf({ ...yard, team: team(), ...more })

const blow = (world: World, index = 0, left = 0.05) => {
  world.charges.push({ ...world.mission.panels[index]!.inside, panel: index, left })
  if (left <= 0.05) run(world, 0.05)
}

const states = (world: World) => world.guards.map(({ state }) => state)
const conditions = (world: World) => world.guards.map(({ condition }) => condition)

describe('suits', () => {
  it('are worn by guards whose patrol or post touches the vacuum, and by no other', () => {
    const guards = [sentry(10, 5, 0), sentry(3, 3, 0), patroller([10, 10], [5, 10]), patroller([10, 10], [22, 10])]
    expect(yardWorld({ guards }).guards.map(({ suit }) => suit)).toEqual([false, true, true, true])
  })

  it('are not needed to go through an airlock between two rooms with air', () => {
    const levels = [{ rooms: [room('hall', 8), { name: 'annex', shape: { x: 16, y: 4, width: 8, height: 8 } }] }]
    const world = yardWorld({ levels, links: [airlock(16)], panels: [], guards: [patroller([10, 7], [20, 7])] })
    const guard = world.guards[0]!
    expect(guard.suit).toBe(false)
    run(world, 15, () => guard.x > 19.9)
    expect(guard.x).toBeGreaterThan(19.9)
  })

  it('are worn by reinforcements, who go out', () => {
    const world = yardWorld({ reinforcements: { entry: at(10, 10), count: 2 } })
    world.ringAlarm({ focus: at(4, 16) })
    run(world, 10)
    expect(world.guards.every((guard) => guard.suit && isInVacuum(world.mission, guard))).toBe(true)
  })

  it('keep the others inside: they go to the airlock and look at it', () => {
    const world = yardWorld({ guards: [sentry(12, 10, 0), sentry(4, 10, 180)] })
    const inside = world.guards[0]!
    raise(world, world.guards[1]!, at(3, 10))
    expect(inside.state).toBe('search')
    let out = false
    for (let i = 0; i < 100; i++) {
      run(world, 0.1)
      out ||= isInVacuum(world.mission, inside) || inAirlock(inside)
    }
    expect(out).toBe(false)
    expect([inside.x, inside.y]).toEqual([9, 7])
    expect(Math.abs(inside.facing)).toBeCloseTo(Math.PI, 1)
  })

  it('stop a chase at the airlock too', () => {
    const world = yardWorld({ guards: [sentry(12, 10, 0)] })
    const guard = world.guards[0]!
    raise(world, guard, at(3, 10))
    run(world, 8)
    expect([guard.x, guard.y]).toEqual([9, 7])
  })

  it('leave a way planned before a breach', () => {
    const levels = [{ rooms: [room('hall', 8), { name: 'annex', shape: { x: 16, y: 4, width: 8, height: 8 } }] }]
    const links = [airlock(16)]
    const panels = [{ level: 0, from: [24, 7], to: [24, 9] }]
    const world = yardWorld({ levels, links, panels, guards: [patroller([10, 7], [20, 7])] })
    run(world, 2)
    blow(world)
    run(world, 20)
    expect(world.guards[0]!.condition).toBe('up')
    expect(world.guards[0]!.x).toBeLessThanOrEqual(15)
  })

  it('do not ring from the airlock an alarm a breach cut them off from', () => {
    const levels = [{ rooms: [room('hall', 8), { name: 'annex', shape: { x: 16, y: 4, width: 8, height: 8 } }] }]
    const panels = [{ level: 0, from: [24, 7], to: [24, 9] }]
    const world = yardWorld({ levels, links: [airlock(16)], panels, guards: [sentry(10, 7, 180)], alarms: [at(20, 10)] })
    const guard = world.guards[0]!
    raise(world, guard, at(10, 10))
    guard.unseen = 10
    run(world, 0.1)
    expect(guard.errand).toBe(0)
    blow(world)
    run(world, 8)
    // The pressure alarm of the annex, and nothing from the guard.
    expect(world.alarms).toBe(1)
  })

  it('leave a uniform useless in the vacuum, when its owner had none', () => {
    const world = yardWorld({ team: team([2, 22], [12, 10]), guards: [sentry(11, 10, 0), sentry(3, 3, 0)] })
    const spy = world.specialists[1]!
    world.fell(world.guards[0]!, 'stunned')
    world.step(0.05)
    expect(world.order('spy', { do: 'uniform', target: { guard: 0 } })).toBe(true)
    run(world, 4, () => spy.order === null)
    expect(spy).toMatchObject({ uniform: 'guard', suitlessUniform: true })

    const watcher = world.guards[1]!
    const isSeenAt = (x: number, y: number) => {
      Object.assign(spy, { x, y })
      Object.assign(watcher, { x: x + 2, y, facing: Math.PI })
      return closestSeen(world, watcher, 0.05) !== null
    }
    expect(isSeenAt(3, 16)).toBe(true)
    expect(isSeenAt(10, 10)).toBe(false)
    spy.suitlessUniform = false
    expect(isSeenAt(3, 16)).toBe(false)
  })
})

describe('the radio of a guard in a suit', () => {
  const levels = [{ rooms: [{ name: 'far', shape: { x: 18, y: 1, width: 8, height: 4 } }] }]
  const world = () => yardWorld({ levels, links: [], panels: [], guards: [sentry(2, 2, 180), sentry(21, 2, 0), sentry(23, 2, 0)] })

  it('reaches 20 cells, whatever the vacuum, once for each alert', () => {
    const each = world()
    const [caller, near] = [each.guards[0]!, each.guards[1]!]
    raise(each, caller, at(2, 12))
    expect(states(each)).toEqual(['alert', 'search', 'calm'])
    near.state = 'calm'
    raise(each, caller, at(2, 12))
    expect(near.state).toBe('calm')
    caller.state = 'search'
    raise(each, caller, at(2, 12))
    expect(near.state).toBe('search')
  })

  it.each([
    ['gagged', { condition: 'crying', tied: true, gagged: true }],
    ['stunned', { condition: 'stunned' }],
    ['dead', { condition: 'dead' }],
  ] as const)('is neither used nor heeded by a %s guard', (_, state) => {
    const sending = world()
    Object.assign(sending.guards[0]!, state)
    raise(sending, sending.guards[0]!, at(2, 12))
    expect(sending.guards[1]!.state).toBe('calm')
    const hearing = world()
    Object.assign(hearing.guards[1]!, state)
    raise(hearing, hearing.guards[0]!, at(2, 12))
    expect(hearing.guards[1]!.state).toBe('calm')
  })

  it('is not carried by a guard without a suit', () => {
    const each = yardWorld({ guards: [sentry(10, 5, 0), sentry(10, 10, 0)] })
    raise(each, each.guards[0]!, at(12, 5))
    expect(each.guards[1]!.state).toBe('calm')
  })
})

describe('a charge on a hull panel', () => {
  const charge: Command = { do: 'charge', target: { panel: 0 } }

  it('is set by the sapper from outside, and goes off after 20 s', () => {
    const world = yardWorld({ team: team([17, 8]) })
    expect(world.targetsFor('sapper', 'charge').map(({ target }) => target)).toEqual([{ panel: 0 }, { panel: 1 }])
    expect(world.order('sapper', charge)).toBe(true)
    run(world, 5, () => world.charges.length > 0)
    expect(world.charges[0]).toMatchObject({ panel: 0, x: 16, y: 8 })
    expect(world.targetsFor('sapper', 'charge').map(({ target }) => target)).toEqual([{ panel: 1 }])
    world.walkTo('sapper', at(17, 18))
    run(world, 19)
    expect(world.breaches).toEqual([])
    run(world, 1.5)
    expect(world.breaches).toEqual([0])
    expect(world.targetsFor('sapper', 'charge').map(({ target }) => target)).toEqual([{ panel: 1 }])
  })

  it('can be a step of a plan', () => {
    const world = yardWorld({ team: team([17, 8]) })
    expect(world.prepare('sapper', charge)).toBe(true)
    world.launch()
    run(world, 8, () => !world.plan.running)
    expect(world.plan.failed).toBeNull()
    expect(world.charges).toHaveLength(1)
  })

  it('opens a way through for walking and sight', () => {
    const world = yardWorld()
    const seen = () => canSee(world.mission, chestAt(at(18, 8)), chestAt(at(12, 8)))
    const through = () => findPath(world.mission, at(18, 8), at(12, 8)).some(({ link }) => link)
    expect([seen(), through()]).toEqual([false, true])
    blow(world)
    expect([seen(), through()]).toEqual([true, false])
  })

  const crew = [sentry(10, 5, 180), sentry(10, 10.5, 180), patroller([12, 11], [5, 11]), sentry(22, 5, 0)]

  it('kills after 5 s whoever has no suit in the compartment, tied or not', () => {
    const world = yardWorld({ team: team([10, 9], [11, 9]), guards: crew, alarms: [at(9, 5)] })
    for (const who of world.specialists) who.waiting = true
    world.deadAlarms.push({ alarm: 0, known: false })
    Object.assign(world.guards[1]!, { condition: 'crying', tied: true, gagged: true })
    blow(world)
    run(world, 4.8)
    expect(conditions(world)).toEqual(['up', 'crying', 'up', 'up'])
    expect(world.killed).toBe(0)
    run(world, 0.3)
    expect(conditions(world)).toEqual(['dead', 'dead', 'up', 'up'])
    expect(world.killed).toBe(2)
    expect([world.alarms, world.guards.length]).toEqual([0, 4])
    expect(world.specialists.map(({ condition }) => condition)).toEqual(['up', 'up'])
    for (const who of world.specialists) who.waiting = false
    run(world, 0.1)
    expect(world.specialists.every(({ supply }) => supply < 60)).toBe(true)
    expect(medalsOf({ outcome: 'won', played: 0, alerts: 0, killed: world.killed }, 1)).not.toContain('bloodless')
  })

  it('rings the alarm, with reinforcements, when a box of the compartment works', () => {
    const world = yardWorld({ guards: crew, alarms: [at(9, 5), at(9, 11)] })
    world.deadAlarms.push({ alarm: 0, known: false })
    blow(world)
    expect(world.alarms).toBe(1)
    expect(world.guards.filter(({ reinforcement, suit }) => reinforcement && suit)).toHaveLength(2)
  })

  it('is silent when only another compartment has a working box', () => {
    const world = yardWorld({ guards: crew, alarms: [at(21, 11)] })
    blow(world)
    expect(world.alarms).toBe(0)
  })

  it('is heard in its compartment while it still has air, and nothing is afterwards', () => {
    const world = yardWorld({ guards: [patroller([12, 5], [5, 5]), sentry(22, 5, 0)] })
    blow(world)
    expect(states(world)).toEqual(['suspicion', 'calm'])
    world.guards[0]!.state = 'calm'
    world.makeNoise({ ...at(11, 8), z: 0 }, 15)
    expect(states(world)).toEqual(['calm', 'calm'])
  })

  it('combines with another breach', () => {
    const world = yardWorld({ guards: crew })
    blow(world, 0)
    blow(world, 1)
    expect([at(12, 8), at(23, 8)].map((spot) => isInVacuum(world.mission, spot))).toEqual([true, true])
    const ways = [findPath(world.mission, at(18, 8), at(12, 8)), findPath(world.mission, at(29, 8), at(23, 8))]
    expect(ways.flat().filter(({ link }) => link)).toEqual([])
    run(world, 6)
    expect(world.killed).toBe(3)
  })

  it('combines with a cut fence and an unlocked door', () => {
    const levels = [
      {
        rooms: [room('hall', 8), room('shed', 19)],
        doors: [{ from: [11, 12], to: [13, 12], locked: true }],
        fences: [{ from: [2, 16], to: [28, 16] }],
      },
    ]
    const world = yardWorld({ levels })
    const open = () => [
      canSee(world.mission, chestAt(at(12, 10)), chestAt(at(12, 14))),
      canSee(world.mission, chestAt(at(18, 8)), chestAt(at(12, 8))),
      findPath(world.mission, at(12, 14), at(12, 18)).length > 0,
    ]
    const cut = { level: 0, opening: { a: { x: 11.3, y: 16 }, b: { x: 12.7, y: 16 } } }
    blow(world)
    const saved = { ...world.save(), unlocked: [0], cuts: [cut] }
    const loaded = World.restore(yardWorld({ levels }).mission, saved)
    world.adopt(structuredClone(saved))
    expect(open()).toEqual([true, true, true])
    expect(isInVacuum(loaded.mission, at(12, 8))).toBe(true)
    expect(loaded.mission.levels[0]!.barriers).toEqual(world.mission.levels[0]!.barriers)
  })
})

describe('a breach and a save', () => {
  const guards = [sentry(10, 5, 180), sentry(10, 10, 180)]

  it.each([
    ['in the middle of the fuse', 10],
    ['before the guards die', 22],
    ['after the breach', 27],
  ])('goes on from %s', (_, seconds) => {
    const world = yardWorld({ guards, alarms: [at(9, 5)] })
    blow(world, 0, 20)
    run(world, seconds)
    const loaded = World.restore(yardWorld({ guards, alarms: [at(9, 5)] }).mission, world.save())
    for (const each of [world, loaded]) run(each, 30)
    expect(loaded.save()).toEqual(world.save())
    expect(loaded.killed).toBe(2)
    expect(isInVacuum(loaded.mission, at(12, 8))).toBe(true)
    expect(lighten(loaded.save())).toMatchObject({ breaches: [0], killed: 2 })
  })

  it('made without any of it has none', () => {
    const world = yardWorld({ guards: [sentry(10, 5, 0), sentry(3, 3, 0)] })
    const saved = world.save() as unknown as Record<string, unknown>
    delete saved.breaches
    delete saved.doomed
    for (const guard of saved.guards as { suit?: boolean }[]) delete guard.suit
    for (const who of saved.specialists as { suitlessUniform?: boolean }[]) delete who.suitlessUniform
    const loaded = World.restore(world.mission, saved as unknown as ReturnType<World['save']>)
    expect([loaded.breaches, loaded.doomed]).toEqual([[], []])
    expect(loaded.guards.map(({ suit }) => suit)).toEqual([false, true])
    expect(loaded.specialists.map(({ suitlessUniform }) => suitlessUniform)).toEqual([false, false])
  })
})

describe('arm’s reach', () => {
  const beside = () => {
    const world = yardWorld({ team: team([16.45, 10], [15.55, 10]) })
    return { world, sapper: world.specialists[0]!, mate: world.specialists[1]! }
  }

  it('does not revive through a hull', () => {
    const { world, sapper, mate } = beside()
    world.hurt(mate, 100)
    world.order('sapper', { do: 'revive', target: { teammate: 'spy' } })
    run(world, 4.5)
    expect(mate.condition).toBe('down')
    run(world, 20, () => mate.condition === 'up')
    expect(mate.condition).toBe('up')
    expect(isInVacuum(world.mission, sapper)).toBe(false)
  })

  it('does not heal through a hull', () => {
    const { world, mate } = beside()
    mate.health = 40
    world.order('sapper', { do: 'heal', target: { teammate: 'spy' } })
    run(world, 2.5)
    expect(mate.health).toBe(40)
  })

  it('goes through a panel once blown', () => {
    const world = yardWorld()
    const [sapper, mate] = [world.specialists[0]!, world.specialists[1]!]
    blow(world)
    Object.assign(sapper, { x: 16.45, y: 8 })
    Object.assign(mate, { x: 15.55, y: 8 })
    mate.health = 40
    world.order('sapper', { do: 'heal', target: { teammate: 'spy' } })
    run(world, 2.5)
    expect(mate.health).toBeGreaterThan(40)
  })
})
