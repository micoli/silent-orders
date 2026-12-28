import { describe, expect, it } from 'vitest'
import { lighten } from '../../net/lighten'
import { compartmentAt, compile } from '../mission/compile'
import { missionOf, planOf } from '../mission/mission.fixture'
import { findPath } from '../space/path'
import { inAirlock } from './body'
import type { Command } from './commands'
import { hearSteps } from './guardMind'
import { NOISE, TICK_SECONDS } from './rules'
import { World } from './world'
import { at, run, sentry, worldOf } from './world.fixture'

const AIRLESS = { era: '2350', faction: 'tharsis', airless: true }

const room = (name: string, x: number, width = 6) => ({ name, shape: { x, y: 4, width, height: 8 } })
const airlock = (x: number, y = 7) => ({ kind: 'airlock', from: at(x - 1, y), to: at(x + 1, y) })
const noiseAt = (x: number, y: number) => ({ ...at(x, y), z: 0 })

// A hall and a store behind the same wall, joined by a door, then a lab behind an airlock. All around is the vacuum.
const base = {
  ...AIRLESS,
  levels: [{ rooms: [room('hall', 8), room('store', 14), room('lab', 20)], doors: [{ from: [14, 10], to: [14, 11.5] }] }],
  links: [airlock(20)],
}

const team = (first: [number, number], second: [number, number] = [2, 22]) => [
  { specialist: 'infiltrator', start: at(...first) },
  { specialist: 'spy', start: at(...second) },
]

// A single room, entered from the vacuum on its left through an airlock.
const post = { ...AIRLESS, levels: [{ rooms: [room('post', 8)] }], links: [airlock(8)] }

const airlockWorld = (first: [number, number] = [5, 7], second: [number, number] = [5, 8], more: object = {}) =>
  worldOf({ ...post, team: team(first, second), ...more })

const through = (world: World, index: number) => {
  run(world, 10, () => inAirlock(world.specialists[index]!))
  expect(inAirlock(world.specialists[index]!)).toBe(true)
}

describe('noise in a mission with a vacuum', () => {
  const guards = [sentry(17, 6, 0), sentry(23, 7, 0), sentry(11, 15, 0)]
  const states = (world: World) => world.guards.map(({ state }) => state)

  it('draws nobody when made in the vacuum', () => {
    const world = worldOf({ ...base, team: team([2, 2]), guards })
    world.makeNoise(noiseAt(11, 15.5), NOISE.shot)
    world.makeNoise(noiseAt(11, 2), NOISE.blast)
    expect(states(world)).toEqual(['calm', 'calm', 'calm'])
  })

  it('draws the guards of its compartment only, through walls', () => {
    const world = worldOf({ ...base, team: team([2, 2]), guards })
    world.makeNoise(noiseAt(11, 7), NOISE.shot)
    expect(states(world)).toEqual(['suspicion', 'calm', 'calm'])
  })

  it('leaves a shot fired outside unheard', () => {
    const marksman = { specialist: 'marksman', start: at(2, 15) }
    const world = worldOf({ ...base, team: [marksman, team([2, 2])[1]!], guards: [sentry(8, 15, 0), sentry(11, 9, 0)] })
    // Killed at once, or they would call the other by radio.
    world.guards[0]!.health = 50
    world.step(TICK_SECONDS)
    expect(world.order('marksman', { do: 'shoot', target: { guard: 0 } })).toBe(true)
    run(world, 2, () => world.shots.length > 0)
    expect(world.shots).toHaveLength(1)
    expect(world.guards[1]!.state).toBe('calm')
  })

  it('keeps steps to their compartment', () => {
    const beside = (y: number) => {
      const world = worldOf({ ...base, team: team([11, y]), guards: [sentry(12.5, y, 0)] })
      world.specialists[0]!.moving = true
      hearSteps(world, world.specialists[0]!)
      return world.guards[0]!.state
    }
    expect(beside(7)).toBe('suspicion')
    expect(beside(15)).toBe('calm')
  })

  it('lets a run be heard behind a wall, not behind an airlock', () => {
    const world = worldOf({ ...base, team: team([17.5, 5]), guards: [sentry(13, 5, 180), sentry(21, 5, 0)] })
    world.walkTo('infiltrator', at(17.5, 9), true)
    run(world, 0.5)
    expect(states(world)).toEqual(['suspicion', 'calm'])
  })

  it('cannot be talked to outside', () => {
    const world = worldOf({ ...base, team: team([2, 2], [11, 15]), guards: [sentry(12, 15, 0), sentry(11, 9, 0)] })
    world.specialists[1]!.uniform = 'guard'
    world.step(TICK_SECONDS)
    for (const guard of world.guards) world.sightings.set(guard.id, { ...guard, visible: true, since: world.time })
    expect(world.targetsFor('spy', 'talk').map(({ target }) => target)).toEqual([{ guard: 1 }])
  })
})

describe('compartments', () => {
  it('are shared by rooms joined by a door, not through an airlock or a bare wall', () => {
    const mission = missionOf({ ...base, levels: [{ ...base.levels[0], rooms: [...base.levels[0]!.rooms, room('shed', 26, 2)] }] }, { width: 30, height: 24 }) // biome-ignore format: a plan
    const [hall, store, lab, shed] = [11, 17, 23, 27].map((x) => compartmentAt(mission, at(x, 7)))
    expect(store).toBe(hall)
    expect(new Set([hall, lab, shed]).size).toBe(3)
    expect(compartmentAt(mission, at(14, 10.75))).toBe(hall)
    expect(compartmentAt(mission, at(3, 3))).toBeNull()
  })

  it('are shared across levels by stairs', () => {
    const shape = { x: 6, y: 3, width: 8, height: 6 }
    const levels = [{ rooms: [{ name: 'hall', shape }] }, { rooms: [{ name: 'loft', shape }] }]
    const links = [{ kind: 'stairs', from: at(8, 6), to: { level: 1, x: 12, y: 6 } }]
    const mission = missionOf({ ...AIRLESS, levels, links })
    expect(compartmentAt(mission, { level: 1, x: 10, y: 5 })).toBe(compartmentAt(mission, at(10, 5)))
    expect(compartmentAt(missionOf({ ...AIRLESS, levels }), { level: 1, x: 10, y: 5 })).not.toBe(compartmentAt(mission, at(10, 5)))
  })

  it('tell a room within another from it, until a door joins them', () => {
    const rooms = [
      room('hall', 2, 12),
      {
        name: 'safe',
        shape: {
          points: [
            [5, 6],
            [9, 6],
            [9, 10],
            [5, 10],
          ],
        },
      },
    ]
    const closed = missionOf({ ...AIRLESS, levels: [{ rooms }] })
    expect(compartmentAt(closed, at(7, 8))).not.toBe(compartmentAt(closed, at(3, 8)))
    const open = missionOf({ ...AIRLESS, levels: [{ rooms, doors: [{ from: [5, 7], to: [5, 8.5] }] }] })
    expect(compartmentAt(open, at(7, 8))).toBe(compartmentAt(open, at(3, 8)))
  })

  it('are none where there is air everywhere', () => {
    expect(compartmentAt(missionOf({ ...base, airless: false }, { width: 30, height: 24 }), at(11, 7))).toBeNull()
  })
})

describe('an airlock', () => {
  it('is the only way through a wall, and takes 3 s', () => {
    const world = airlockWorld()
    const legs = findPath(world.mission, at(5, 7), at(11, 7))
    expect(legs.filter(({ link }) => link).map(({ to }) => to)).toEqual([at(9, 7)])
    world.walkTo('infiltrator', at(11, 7))
    through(world, 0)
    const entered = world.time
    run(world, 5, () => !inAirlock(world.specialists[0]!))
    expect(world.time - entered).toBeCloseTo(3, 0)
  })

  it('lets one through at a time', () => {
    const world = airlockWorld()
    world.walkTo('infiltrator', at(12, 7))
    world.walkTo('spy', at(12, 8))
    const out: number[] = []
    for (let i = 0; i < 200; i++) {
      world.step(TICK_SECONDS)
      expect(world.specialists.filter(inAirlock).length).toBeLessThanOrEqual(1)
      world.specialists.forEach((who, k) => {
        if (who.x >= 9 && !inAirlock(who)) out[k] ??= world.time
      })
    }
    expect(Math.abs(out[1]! - out[0]!)).toBeCloseTo(3, 1)
  })

  it('gets people from both sides through', () => {
    const world = airlockWorld([5, 7], [11, 7])
    world.walkTo('infiltrator', at(12, 7))
    world.walkTo('spy', at(4, 7))
    run(world, 15)
    expect(world.specialists.map(({ x }) => x)).toEqual([12, 4])
  })

  it('is not blocked by someone given another order', () => {
    const world = airlockWorld()
    world.walkTo('infiltrator', at(12, 7))
    world.walkTo('spy', at(12, 8))
    through(world, 0)
    world.walkTo('infiltrator', at(3, 7))
    run(world, 20)
    expect(world.specialists.map(({ x }) => x)).toEqual([3, 12])
  })

  it('is not blocked by someone who goes down in it', () => {
    const world = airlockWorld()
    world.walkTo('infiltrator', at(12, 7))
    world.walkTo('spy', at(12, 8))
    through(world, 0)
    world.hurt(world.specialists[0]!, 100)
    run(world, 12)
    expect(world.specialists[0]).toMatchObject({ condition: 'down', x: 9 })
    expect(world.specialists[1]!.x).toBe(12)
  })

  it('is taken by a patrol, there and back', () => {
    const guards = [{ kind: 'patroller', patrol: [at(5, 7), at(12, 7)] }]
    const world = airlockWorld([2, 2], [2, 22], { guards })
    const guard = world.guards[0]!
    run(world, 15, () => guard.x > 11.9)
    expect(guard.x).toBeGreaterThan(11.9)
    run(world, 15, () => guard.x < 5.1)
    expect(guard.x).toBeLessThan(5.1)
  })

  it('hides whoever is in it from the guards, who do not hear them', () => {
    const world = airlockWorld([5, 7], [2, 22], { guards: [sentry(12, 7, 180)] })
    world.walkTo('infiltrator', at(11, 7), true)
    through(world, 0)
    run(world, 2.5)
    expect(world.guards[0]).toMatchObject({ state: 'calm', detection: 0 })
  })

  it('keeps a body carried through it, and leaves it on a side', () => {
    const world = airlockWorld([5, 7], [2, 22], { guards: [sentry(6, 7, 0)] })
    const [who, guard] = [world.specialists[0]!, world.guards[0]!]
    world.fell(guard, 'stunned')
    guard.carried = true
    who.carrying = guard.id
    world.walkTo('infiltrator', at(12, 7))
    through(world, 0)
    guard.wakesIn = TICK_SECONDS
    run(world, 1)
    expect(guard.condition).toBe('stunned')
    world.order('infiltrator', { do: 'drop' })
    expect([guard.x, guard.y]).toEqual([9, 7])
  })
})

describe('the air supply', () => {
  const open = (start: object[]) => new World(missionOf({ ...AIRLESS, team: start }, { width: 60, height: 12 }))

  it('runs out three times as fast when running, and half as fast for the diver', () => {
    const world = open([
      { specialist: 'infiltrator', start: at(2, 2) },
      { specialist: 'spy', start: at(2, 4) },
      { specialist: 'diver', start: at(2, 6) },
      { specialist: 'sapper', start: at(2, 8) },
    ])
    world.walkTo('infiltrator', at(58, 2), true)
    world.walkTo('spy', at(58, 4))
    world.walkTo('diver', at(58, 6))
    run(world, 10)
    expect(world.specialists.map(({ supply }) => Math.round(supply))).toEqual([30, 50, 55, 60])
  })

  it('is not spent inside nor in an airlock', () => {
    const world = airlockWorld()
    world.walkTo('infiltrator', at(11, 7))
    through(world, 0)
    const left = world.specialists[0]!.supply
    expect(left).toBeLessThan(60)
    run(world, 10)
    expect(world.specialists[0]!.x).toBe(11)
    expect(world.specialists[0]!.supply).toBeCloseTo(left)
    expect(world.specialists[1]!.supply).toBeLessThan(left)
  })

  it('is as long as the mission says', () => {
    const world = airlockWorld([5, 7], [5, 8], { air: 90 })
    expect(world.specialists[0]!.supply).toBe(90)
  })

  it('costs health once empty, then the specialist goes down', () => {
    const world = airlockWorld()
    const who = world.specialists[0]!
    who.supply = 0
    run(world, 10)
    expect(who.health).toBeCloseTo(50)
    run(world, 11)
    expect(who.condition).toBe('down')
  })

  it('is shared equally with whoever is revived', () => {
    const world = airlockWorld([11, 7], [12, 7])
    const [who, mate] = [world.specialists[0]!, world.specialists[1]!]
    who.supply = 10
    mate.supply = 0
    world.hurt(mate, 100)
    world.order('infiltrator', { do: 'revive', target: { teammate: 'spy' } })
    run(world, 6, () => mate.condition === 'up')
    expect([who.supply, mate.supply]).toEqual([5, 5])
  })
})

describe('refill', () => {
  const refill: Command = { do: 'refill', target: { station: 0 } }
  const stocked = (more: object = {}) => airlockWorld([5, 7], [2, 22], { airStations: [at(5, 9)], ...more })

  it('fills the supply up in 5 s, without limit, even with none left', () => {
    const world = stocked()
    const who = world.specialists[0]!
    for (const _ of [1, 2]) {
      who.supply = 0
      expect(world.order('infiltrator', refill)).toBe(true)
      run(world, 8, () => who.order === null)
      expect(who.supply).toBeGreaterThan(59.9)
    }
  })

  it('can be a step of a plan', () => {
    const world = stocked()
    world.specialists[0]!.supply = 20
    expect(world.prepare('infiltrator', refill)).toBe(true)
    world.launch()
    run(world, 8, () => !world.plan.running)
    expect(world.plan).toMatchObject({ failed: null, items: [{ state: 'done' }] })
    expect(world.specialists[0]!.supply).toBeGreaterThan(59.9)
  })

  it('is refused in other eras', () => {
    const world = airlockWorld()
    const older = new World(compile({ ...planOf(), airStations: [at(5, 5)] }))
    expect(older.can('infiltrator', 'refill')).toBe(false)
    expect(older.order('infiltrator', refill)).toBe(false)
    expect(older.prepare('infiltrator', refill)).toBe(false)
    expect(world.order('infiltrator', refill)).toBe(false)
  })
})

describe('a save', () => {
  it('goes on from the middle of an airlock, with the air spent and someone waiting', () => {
    const world = airlockWorld()
    world.walkTo('infiltrator', at(12, 7))
    world.walkTo('spy', at(12, 8))
    through(world, 0)
    run(world, 1)
    const loaded = World.restore(world.mission, world.save())
    for (const each of [world, loaded]) run(each, 8)
    expect(loaded.save()).toEqual(world.save())
    expect(loaded.specialists.map(({ x }) => x)).toEqual([12, 12])
    expect(lighten(world.save()).specialists[0]!.supply).toBeLessThan(60)
  })

  it('made without any air supply gets a full one', () => {
    const world = airlockWorld([5, 7], [5, 8], { air: 45 })
    const saved = world.save()
    for (const who of saved.specialists as Partial<(typeof saved.specialists)[number]>[]) delete who.supply
    expect(World.restore(world.mission, saved).specialists[0]!.supply).toBe(45)
  })
})
