import { describe, expect, it } from 'vitest'
import { lighten } from '../../net/lighten'
import { missionOf } from '../mission/mission.fixture'
import { ERAS } from '../mission/schema'
import { findPath } from '../space/path'
import { inAirlock } from './body'
import type { Command } from './commands'
import { abilitiesOf } from './commands'
import { raise } from './guardMind'
import { HACK, TICK_SECONDS } from './rules'
import { World } from './world'
import { at, run, sentry, worldOf } from './world.fixture'

const AIRLESS = { era: '2350', faction: 'tharsis', airless: true }

const room = (name: string, x: number, width = 6) => ({ name, shape: { x, y: 4, width, height: 8 } })
const airlock = (x: number, y = 7) => ({ kind: 'airlock', from: at(x - 1, y), to: at(x + 1, y) })
const member = (specialist: string, x: number, y: number) => ({ specialist, start: at(x, y) })

// A hall and a store behind the same wall, joined by a door, then a lab behind an airlock. All around is the vacuum.
const base = {
  ...AIRLESS,
  levels: [{ rooms: [room('hall', 8), room('store', 14), room('lab', 20)], doors: [{ from: [14, 10], to: [14, 11.5] }] }],
  links: [airlock(20)],
}

const hide = (world: World, ...indexes: number[]) => {
  for (const index of indexes) world.specialists[index]!.waiting = true
}

const move = (world: World, index: number, x: number, y: number) => {
  Object.assign(world.specialists[index]!, { x, y })
  world.step(TICK_SECONDS)
}

const targets = (world: World, ability: 'railgun' | 'hack') =>
  world.targetsFor(ability === 'railgun' ? 'marksman' : 'technician', ability).map(({ target }) => target)

const SHOOT: Command = { do: 'railgun', target: { guard: 0 } }

// The marksman in the hall, a teammate in the store with a guard.
const range = (marksman: [number, number], mate: [number, number], guard: [number, number], more: object = {}) => {
  const team = [member('marksman', ...marksman), member('infiltrator', ...mate)]
  const world = worldOf({ ...base, team, guards: [sentry(...guard, 270)], ...more })
  hide(world, 0, 1)
  world.step(TICK_SECONDS)
  return world
}

describe('supplies of 2350', () => {
  it('bring two slugs for the railgun, and four cartridges elsewhere', () => {
    const team = [member('marksman', 2, 2), member('sapper', 2, 4)]
    expect(worldOf({ ...base, team }).specialists.map(({ supplies }) => supplies.cartridges)).toEqual([2, 2])
    expect(worldOf({ team }).specialists[0]!.supplies.cartridges).toBe(4)
  })
})

describe('the abilities of 2350', () => {
  it.each([
    ['marksman', 'railgun', 'snipe'],
    ['sapper', 'pulse', 'grenade'],
    ['spy', 'hologram', 'stone'],
    ['technician', 'hack', 'disable'],
  ] as const)('give the %s %s, and no other era', (kind, ability, old) => {
    expect(abilitiesOf(kind, '2350')).toContain(ability)
    expect(abilitiesOf(kind, '2350')).not.toContain(old)
    for (const era of ERAS.filter((each) => each !== '2350')) {
      expect(abilitiesOf(kind, era)).not.toContain(ability)
      const world = worldOf({ era, team: [member(kind, 2, 2), member('infiltrator', 2, 4)] })
      expect(world.order(kind, { do: ability, target: { at: at(5, 5) } })).toBe(false)
      expect(world.prepare(kind, { do: ability, target: { at: at(5, 5) } })).toBe(false)
    }
  })
})

describe('the railgun', () => {
  it('goes through an inner wall on a guard a teammate sees', () => {
    const world = range([10, 6], [18, 10], [17, 6])
    expect(targets(world, 'railgun')).toEqual([{ guard: 0 }])
    expect(world.order('marksman', SHOOT)).toBe(true)
    run(world, 2)
    expect(world.guards[0]!.condition).toBe('dead')
    expect(world.specialists[0]).toMatchObject({ x: 10, y: 6, supplies: { cartridges: 1 } })
  })

  it('cannot aim at a guard nobody sees', () => {
    const world = range([10, 6], [2, 2], [17, 6])
    expect(targets(world, 'railgun')).toEqual([])
    expect(world.order('marksman', SHOOT)).toBe(false)
  })

  it('cannot aim at a guard who is only remembered, and a lost one costs nothing', () => {
    const world = range([10, 6], [18, 10], [17, 6])
    expect(world.order('marksman', SHOOT)).toBe(true)
    run(world, 0.5)
    move(world, 1, 2, 2)
    run(world, 3)
    expect(world.sightings.get(0)!.visible).toBe(true)
    expect(targets(world, 'railgun')).toEqual([])
    expect(world.guards[0]!.condition).toBe('up')
    expect(world.specialists[0]).toMatchObject({ order: null, supplies: { cartridges: 2 } })
  })

  it('cannot aim at what only a hacked camera sees', () => {
    const world = range([10, 6], [2, 2], [17, 8], { cameras: [{ ...at(17, 4.3), facing: 90, sweep: 0 }] })
    world.guards[1]!.hacked = true
    world.step(TICK_SECONDS)
    expect(world.sightings.get(0)?.visible).toBe(true)
    expect(targets(world, 'railgun')).toEqual([])
    expect(world.order('marksman', SHOOT)).toBe(false)
  })

  it('never goes through a hull, however well the target is seen', () => {
    // Into another compartment, then from outside into a room.
    for (const marksman of [
      [17, 6],
      [22, 14],
    ] as [number, number][]) {
      const world = range(marksman, [22, 10], [23, 6])
      expect(world.sightings.get(0)?.visible).toBe(true)
      expect(targets(world, 'railgun')).toEqual([])
    }
  })

  it('crosses the vacuum, but no building on the way', () => {
    const clear = range([2, 16], [20, 18], [20, 16])
    expect(targets(clear, 'railgun')).toEqual([{ guard: 0 }])
    const across = range([4, 8], [29, 10], [29, 8])
    expect(across.sightings.get(0)?.visible).toBe(true)
    expect(targets(across, 'railgun')).toEqual([])
  })

  it('still finds a hull in the walls of a room that lost its air', () => {
    const world = range([4, 6], [12, 10], [11, 6], { panels: [{ level: 0, from: [8, 9], to: [8, 11] }] })
    world.charges.push({ ...world.mission.panels[0]!.inside, panel: 0, left: 0.01 })
    world.guards[0]!.suit = true
    run(world, 0.1)
    Object.assign(world.guards[0]!, { condition: 'up', health: 100 })
    move(world, 1, 12, 10)
    expect(targets(world, 'railgun')).toEqual([])
    // Through the hole, on the other hand.
    move(world, 0, 4, 10)
    Object.assign(world.guards[0]!, { x: 11, y: 10 })
    world.step(TICK_SECONDS)
    expect(targets(world, 'railgun')).toEqual([{ guard: 0 }])
  })

  it('hits cameras and drones', () => {
    const team = [member('marksman', 4, 16), member('infiltrator', 4, 18)]
    const world = worldOf({ ...base, team, drones: [{ patrol: [at(14, 17)] }], cameras: [{ ...at(17, 4.3), facing: 90, sweep: 0 }] })
    hide(world, 0, 1)
    world.step(TICK_SECONDS)
    expect(world.order('marksman', { do: 'railgun', target: { guard: 1 } })).toBe(true)
    run(world, 2)
    expect(world.guards[1]!.condition).toBe('dead')
    move(world, 0, 17, 10)
    expect(world.order('marksman', { do: 'railgun', target: { guard: 0 } })).toBe(true)
    run(world, 2)
    expect(world.guards[0]!.condition).toBe('dead')
    expect(world.specialists[0]!.supplies.cartridges).toBe(0)
  })
})

const hall = { ...AIRLESS, levels: [{ rooms: [room('hall', 8, 16)] }], links: [] }

describe('the pulse', () => {
  const pulse: Command = { do: 'pulse', target: { at: at(12, 6) } }

  const blinded = () => {
    const team = [member('sapper', 12, 10), member('infiltrator', 12, 8)]
    const cameras = [{ ...at(12, 4.3), facing: 90, sweep: 0 }]
    const drones = [{ patrol: [at(10, 6), at(22, 6)] }]
    const world = worldOf({ ...hall, team, cameras, drones, guards: [sentry(22, 10, 0)] })
    hide(world, 0, 1)
    world.step(TICK_SECONDS)
    expect(world.order('sapper', pulse)).toBe(true)
    run(world, 0.5, () => world.pulses.length > 0)
    return world
  }

  it('blinds cameras and drones for 20 s, hurting nobody', () => {
    const world = blinded()
    const [guard, camera, drone] = world.guards
    world.specialists[1]!.waiting = false
    const where = drone!.x
    expect(world.specialists[0]!.supplies.grenades).toBe(1)
    run(world, 19.5)
    expect(camera).toMatchObject({ state: 'calm', detection: 0 })
    expect(drone!.x).toBe(where)
    expect(guard).toMatchObject({ health: 100, condition: 'up' })
    expect(world.specialists.map(({ health }) => health)).toEqual([100, 100])
    run(world, 2)
    expect(camera!.state).toBe('alert')
  })

  it('blinds a hacked camera too', () => {
    const world = blinded()
    world.guards[1]!.hacked = true
    Object.assign(world.specialists[0]!, { x: 2, y: 2 })
    Object.assign(world.specialists[1]!, { x: 2, y: 3 })
    run(world, 5)
    expect(world.sightings.get(0)!.since).toBeLessThan(world.time - 4)
  })

  it('leaves alone the machines further than 4 cells', () => {
    const team = [member('sapper', 12, 10), member('infiltrator', 2, 2)]
    const world = worldOf({ ...hall, team, cameras: [{ ...at(20, 4.3), facing: 90, sweep: 0 }] })
    world.order('sapper', pulse)
    run(world, 0.5)
    expect(world.guards[0]!.blind).toBe(0)
  })
})

describe('the hologram', () => {
  // The spy gives the order from below, out of every cone.
  const field = (facing: number, more: object = {}) => {
    const team = [member('spy', 17, 19), member('infiltrator', 2, 2)]
    const world = worldOf({ era: '2350', faction: 'tharsis', team, guards: [sentry(12, 10, facing)], ...more })
    hide(world, 0, 1)
    return world
  }
  const project = (world: World, x = 17, y = 10) => expect(world.order('spy', { do: 'hologram', target: { at: at(x, y) } })).toBe(true)

  it('draws a guard who sees it, without a sound, and stands for 8 s', () => {
    const world = field(0)
    project(world)
    run(world, TICK_SECONDS)
    expect(world.guards[0]!.state).toBe('suspicion')
    expect(world.noises).toEqual([])
    run(world, 5, () => world.guards[0]!.x > 16.9)
    expect(world.guards[0]!.x).toBeGreaterThan(16.5)
    run(world, 8)
    expect(world.holograms).toEqual([])
  })

  it('draws nobody who has their back turned, nor a guard on alert, nor a camera', () => {
    const turned = field(180)
    const alert = field(0)
    raise(alert, alert.guards[0]!, at(5, 10))
    const watched = field(180, { cameras: [{ ...at(12, 8), facing: 0, sweep: 0 }] })
    for (const world of [turned, alert, watched]) {
      project(world)
      run(world, 2)
    }
    expect(turned.guards[0]).toMatchObject({ state: 'calm', x: 12 })
    expect(alert.guards[0]!.focus).not.toEqual(at(17, 10))
    expect(watched.guards[1]).toMatchObject({ state: 'calm' })
  })

  it('is then ignored for 30 s', () => {
    const world = field(0)
    const guard = world.guards[0]!
    project(world, 15, 10)
    run(world, 30, () => guard.state === 'calm' && world.time > 2)
    run(world, 15, () => !guard.legs.length && guard.x === 12)
    const another = () => {
      world.holograms = [{ ...at(17, 10), left: 8 }]
      guard.facing = 0
      run(world, 0.2)
      return guard.state
    }
    expect(another()).toBe('calm')
    world.holograms = []
    run(world, 30)
    expect(another()).toBe('suspicion')
  })

  it('works in the vacuum, and only takes a guard without a suit to the airlock', () => {
    const team = [member('spy', 2, 18), member('infiltrator', 2, 2)]
    const outside = worldOf({ ...base, team, guards: [sentry(4, 16, 0)] })
    hide(outside, 0, 1)
    project(outside, 9, 16)
    run(outside, 6, () => outside.guards[0]!.x > 8.9)
    expect(outside.guards[0]!.x).toBeGreaterThan(8.5)

    const links = [airlock(8)]
    const levels = [{ rooms: [room('post', 8)] }]
    const inside = worldOf({
      ...AIRLESS,
      levels,
      links,
      team: [member('spy', 3, 7), member('infiltrator', 2, 2)],
      guards: [sentry(12, 7, 180)],
    })
    hide(inside, 0, 1)
    inside.holograms.push({ ...at(5, 7), left: 8 })
    // Nothing is seen through an airlock, so only what stands in sight of them.
    run(inside, 2)
    expect(inside.guards[0]).toMatchObject({ state: 'calm', x: 12 })
  })
})

describe('hacking', () => {
  const camera = { ...at(17, 4.3), facing: 90, sweep: 0 }

  it('keeps a camera from calling anyone, and shows what it sees', () => {
    // The technician stands beside the camera, out of its cone.
    const team = [member('technician', 21, 8), member('infiltrator', 2, 2)]
    const world = worldOf({ ...hall, team, cameras: [camera], guards: [sentry(17, 8, 180)] })
    hide(world, 0, 1)
    world.step(TICK_SECONDS)
    expect(world.order('technician', { do: 'hack', target: { guard: 1 } })).toBe(true)
    run(world, 4)
    expect([world.guards[1]!.hacked, world.alarms]).toEqual([true, 0])
    expect(targets(world, 'hack')).toEqual([])
    Object.assign(world.specialists[0]!, { x: 2, y: 20 })
    for (const who of world.specialists) who.waiting = false
    Object.assign(world.specialists[1]!, { x: 17, y: 7 })
    run(world, 8)
    expect(world.alarms).toBe(0)
    Object.assign(world.specialists[1]!, { x: 2, y: 2 })
    run(world, 25)
    expect(world.sightings.get(0)).toMatchObject({ visible: true, since: world.time })
  })

  it('cuts an alarm from afar, so that a breach is silent', () => {
    const team = [member('technician', 4, 16), member('sapper', 2, 2)]
    const plan = {
      ...base,
      team,
      alarms: [at(9, 6)],
      panels: [{ level: 0, from: [8, 9], to: [8, 11] }],
      reinforcements: { entry: at(2, 20), count: 2 },
    }
    const world = worldOf(plan)
    hide(world, 0, 1)
    move(world, 0, 13, 6)
    expect(world.order('technician', { do: 'hack', target: { alarm: 0 } })).toBe(true)
    run(world, 4)
    expect(world.deadAlarms).toHaveLength(1)
    expect(world.specialists[0]!.x).toBe(13)
    world.charges.push({ ...world.mission.panels[0]!.inside, panel: 0, left: 0.01 })
    run(world, 0.1)
    expect([world.breaches, world.alarms, world.guards]).toEqual([[0], 0, []])
  })

  it('walks up to what is beyond its reach, and opens a lock for good', () => {
    const levels = [{ rooms: [room('hall', 8, 16)], doors: [{ from: [8, 7], to: [8, 8.5], locked: true }] }]
    const world = worldOf({ ...hall, levels, team: [member('technician', 2, 20), member('infiltrator', 2, 2)] })
    hide(world, 1)
    expect(world.order('technician', { do: 'hack', target: { lock: 0 } })).toBe(true)
    run(world, 15, () => world.unlocked.length > 0)
    expect(world.unlocked).toEqual([0])
    const who = world.specialists[0]!
    expect(Math.hypot(who.x - 8, who.y - 7.75)).toBeLessThanOrEqual(HACK.reach)
  })

  it('leaves drones to the pulse', () => {
    const team = [member('technician', 2, 2), member('infiltrator', 2, 4)]
    const world = worldOf({ ...hall, team, drones: [{ patrol: [at(5, 2)] }] })
    world.step(TICK_SECONDS)
    expect(world.sightings.get(0)?.visible).toBe(true)
    expect(targets(world, 'hack')).toEqual([])
    expect(world.order('technician', { do: 'hack', target: { guard: 0 } })).toBe(false)
  })
})

// A room entered from the vacuum through an airlock on its left.
const post = { ...AIRLESS, levels: [{ rooms: [room('post', 8, 16)] }], links: [airlock(8)] }
const HACK_AIRLOCK: Command = { do: 'hack', target: { airlock: 0 } }

describe('a locked airlock', () => {
  const gate = (more: object = {}, technician: [number, number] = [5, 9]) => {
    const team = [member('technician', ...technician), member('infiltrator', 4, 7)]
    const world = worldOf({ ...post, team, ...more })
    hide(world, 0)
    return world
  }
  const through = (world: World) => findPath(world.mission, at(4, 7), at(12, 7)).length > 0

  it('is locked and unlocked at will', () => {
    const world = gate()
    for (const locked of [true, false, true]) {
      expect(world.order('technician', HACK_AIRLOCK)).toBe(true)
      run(world, 4)
      expect(world.lockedAirlocks).toEqual(locked ? [0] : [])
      expect(through(world)).toBe(!locked)
    }
    expect(world.walkTo('infiltrator', at(12, 7))).toBeNull()
  })

  it('lets whoever is inside finish crossing', () => {
    const world = gate()
    world.walkTo('infiltrator', at(12, 7))
    run(world, 5, () => inAirlock(world.specialists[1]!))
    world.toggleAirlock(0)
    run(world, 8)
    expect(world.specialists[1]).toMatchObject({ x: 12, y: 7 })
  })

  it('keeps reinforcements out, who look at it', () => {
    const world = gate({ reinforcements: { entry: at(2, 2), count: 2 } })
    hide(world, 1)
    world.toggleAirlock(0)
    world.ringAlarm({ focus: at(12, 7) })
    run(world, 12)
    for (const guard of world.guards) {
      expect(guard.x).toBeCloseTo(7)
      expect(Math.cos(guard.facing)).toBeGreaterThan(0.9)
    }
    world.toggleAirlock(0)
    // They go in one after the other, then search as they like.
    const inside = world.guards.map(() => false)
    for (let i = 0; i < 240; i++) {
      world.step(TICK_SECONDS)
      world.guards.forEach((guard, k) => {
        inside[k] ||= guard.x > 8.9
      })
    }
    expect(inside).toEqual([true, true])
  })

  it('sends whoever had planned through it by another way, or fails their step', () => {
    const second = { kind: 'airlock', from: at(7, 11), to: at(9, 11) }
    const around = gate({ links: [airlock(8), second] })
    around.walkTo('infiltrator', at(12, 7))
    around.toggleAirlock(0)
    run(around, 15)
    expect(around.specialists[1]).toMatchObject({ x: 12, y: 7 })

    const shut = gate()
    expect(shut.prepare('infiltrator', { do: 'walk', to: at(12, 7), running: false })).toBe(true)
    shut.launch()
    run(shut, 0.5)
    shut.toggleAirlock(0)
    expect(shut.plan).toMatchObject({ running: false, failed: 0 })
    expect(shut.specialists[1]!.legs).toEqual([])
  })

  it('stops a patrol, which goes on once it is open', () => {
    const guards = [{ kind: 'patroller', patrol: [at(5, 9, { wait: 2 }), at(12, 7, { wait: 2 })] }]
    const world = gate({ guards }, [2, 20])
    hide(world, 1)
    const guard = world.guards[0]!
    run(world, 2.2)
    world.toggleAirlock(0)
    for (let i = 0; i < 400; i++) {
      world.step(TICK_SECONDS)
      expect(guard.x).toBeLessThan(8)
    }
    world.toggleAirlock(0)
    run(world, 20, () => guard.x > 11)
    expect(guard.x).toBeGreaterThan(11)
  })

  it('lets a guard back to their post once it is open', () => {
    const world = gate({ guards: [sentry(5, 12, 0)] }, [2, 20])
    hide(world, 1)
    const guard = world.guards[0]!
    Object.assign(guard, { x: 12, y: 7, suit: true })
    world.toggleAirlock(0)
    guard.state = 'search'
    guard.timer = 0
    run(world, 6)
    expect(guard.x).toBeCloseTo(9)
    world.toggleAirlock(0)
    run(world, 12)
    expect(guard).toMatchObject({ x: 5, y: 12 })
  })
})

describe('a save', () => {
  const plan = {
    ...post,
    team: [member('spy', 2, 20), member('infiltrator', 2, 2)],
    cameras: [{ ...at(17, 4.3), facing: 90 }],
    drones: [{ patrol: [at(3, 16), at(6, 16)] }],
    guards: [sentry(4, 7, 0)],
  }
  const mission = missionOf(plan, { width: 30, height: 24 })
  const busy = () => {
    const world = new World(mission)
    for (const who of world.specialists) who.waiting = true
    world.toggleAirlock(0)
    world.holograms.push({ ...at(6, 7), left: 8 })
    world.guards[1]!.hacked = true
    world.guards[2]!.blind = 12
    run(world, 1)
    return world
  }

  it('keeps locks, holograms, hacked cameras and blinded machines', () => {
    const world = busy()
    const loaded = World.restore(mission, world.save())
    expect(findPath(loaded.mission, at(4, 7), at(12, 7))).toEqual([])
    for (const each of [world, loaded]) run(each, 3)
    expect(loaded.save()).toEqual(world.save())
    const sent = lighten(world.save())
    expect(sent.lockedAirlocks).toEqual([0])
    expect(sent.holograms).toHaveLength(1)
    expect(sent.guards.map(({ hacked }) => hacked)).toEqual([false, true, false])
    expect(sent.guards[2]!.blind).toBeGreaterThan(0)
  })

  it('made before them loads with none', () => {
    const saved = busy().save() as unknown as Record<string, unknown> & { guards: Record<string, unknown>[] }
    for (const key of ['lockedAirlocks', 'holograms', 'pulses']) delete saved[key]
    for (const guard of saved.guards) for (const key of ['jaded', 'hacked', 'blind']) delete guard[key]
    const loaded = World.restore(mission, saved as never)
    expect([loaded.lockedAirlocks, loaded.holograms, loaded.pulses]).toEqual([[], [], []])
    expect(loaded.guards.every((guard) => !guard.hacked && guard.blind === 0 && guard.jaded === 0)).toBe(true)
  })

  it('keeps a plan with the new abilities and targets for another attempt', () => {
    const team = [member('technician', 5, 9), member('spy', 4, 7)]
    const first = worldOf({ ...post, team })
    expect(first.prepare('technician', HACK_AIRLOCK)).toBe(true)
    expect(first.prepare('spy', { do: 'hologram', target: { at: at(5, 5) } })).toBe(true)
    const again = worldOf({ ...post, team })
    again.takeUp(first.wholePlan)
    expect(again.hopeless).toEqual([])
    again.launch()
    run(again, 5, () => !again.plan.running)
    expect([again.plan.failed, again.lockedAirlocks]).toEqual([null, [0]])
  })
})

describe('the railgun under a dome', () => {
  it('goes through every wall', () => {
    const team = [member('marksman', 4, 6), member('infiltrator', 18, 10)]
    const world = worldOf({ ...base, airless: false, links: [], team, guards: [sentry(17, 6, 270)] })
    hide(world, 0, 1)
    world.step(TICK_SECONDS)
    expect(targets(world, 'railgun')).toEqual([{ guard: 0 }])
  })
})
