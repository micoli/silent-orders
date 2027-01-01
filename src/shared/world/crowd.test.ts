import { describe, expect, it } from 'vitest'
import { missionProblems } from '../mission/check'
import { planOf } from '../mission/mission.fixture'
import { isBlended, isCovered, passersAt } from './crowd'
import { hearSteps } from './guardMind'
import { CROWD, FORGET_SECONDS, TICK_SECONDS } from './rules'
import { World } from './world'
import { at, run, sentry, worldOf } from './world.fixture'

// Stands still for long, three or four members spread a cell apart above the point given.
const standing = (x: number, y: number, members: number, gap = 1) => ({
  route: [at(x, y, { wait: 1000 }), at(x, y + 8)],
  members,
  gap,
})

// Walks a long loop eastwards, from the left of the field.
const walking = (y: number, members = 10) => ({ route: [at(4, y), at(28, y), at(28, y + 2), at(4, y + 2)], members, gap: 1.2 })

// A specialist walking east across the near zone of a sentry who looks down, beside the middle of some passers-by.
const crossing = (members: number) => {
  const world = worldOf({
    guards: [sentry(18, 8, 90)],
    crowds: [{ route: [at(4, 12), at(28, 12), at(28, 20), at(4, 20)], members, gap: 1 }],
  })
  const [who] = world.specialists
  who!.waiting = true
  run(world, 6)
  Object.assign(who!, { x: passersAt(world.mission, world.time)[1]!.x, y: 12 })
  world.walkTo(who!.kind, at(24, 12))
  run(world, 7)
  return { world, who: who!, guard: world.guards[0]! }
}

const crowded = (more = {}) => {
  const world = worldOf({ guards: [sentry(14, 8, 90)], crowds: [standing(14.5, 11, 4, 0.8)], ...more })
  const [who] = world.specialists
  Object.assign(who!, { x: 14, y: 12 })
  return { world, who: who!, guard: world.guards[0]! }
}

describe('passers-by', () => {
  it('leaves a specialist among three of them unnoticed by a sentry whose near zone they cross', () => {
    const { world, who, guard } = crossing(3)
    expect(who.x).toBeGreaterThan(21)
    expect(guard.detection).toBe(0)
    expect(world.alerts).toBe(0)
  })

  it('lets a sentry detect a specialist among two of them', () => {
    expect(crossing(2).world.alerts).toBe(1)
  })

  it.each([
    ['running', { running: true }],
    ['crawling', { crawling: true }],
    ['carrying a body', { carrying: 7 }],
    ['with a weapon drawn', { armedFor: 3 }],
  ])('gives away someone %s', (_, posture) => {
    const { world, who } = crowded()
    expect(isBlended(world.mission, who, world.time)).toBe(true)
    Object.assign(who, posture)
    expect(isBlended(world.mission, who, world.time)).toBe(false)
  })

  it('gives away someone in a restricted zone, even in uniform', () => {
    const { world, who } = crowded({ restricted: [{ level: 0, shape: { x: 13, y: 11, width: 3, height: 3 } }] })
    who.uniform = 'guard'
    expect(isBlended(world.mission, who, world.time)).toBe(false)
  })

  it('does not count those behind a wall or a fence', () => {
    const wall = { from: [13, 11.5], to: [16, 11.5] }
    for (const levels of [[{ walls: [wall] }], [{ fences: [wall] }]]) {
      const world = worldOf({ levels, crowds: [standing(14, 11, 2)] })
      expect(isCovered(world.mission, at(14, 12), 0)).toBe(false)
    }
  })

  it('does not hide from a guard in alert', () => {
    const { world, guard } = crowded()
    Object.assign(guard, { state: 'alert', unseen: 0 })
    run(world, 0.6)
    expect(guard.detection).toBeGreaterThan(0.9)
  })

  it('shakes off a guard in search', () => {
    const { world, who, guard } = crowded()
    Object.assign(guard, { state: 'search', timer: 30, focus: at(14, 12) })
    run(world, 2)
    expect(guard.detection).toBe(0)
    expect(who.health).toBe(100)
  })

  it('is seen through by an officer close by after two seconds', () => {
    const world = worldOf({ guards: [sentry(14, 9, 90, 'officer')], crowds: [standing(14.5, 11, 4, 0.8)] })
    Object.assign(world.specialists[0]!, { x: 14, y: 12 })
    const [officer] = world.guards
    run(world, 1.9)
    expect(officer!.state).not.toBe('alert')
    expect(world.specialists[0]!.exposure).toBeGreaterThan(1 - 1 / FORGET_SECONDS)
    run(world, 0.2)
    expect(officer!.state).toBe('alert')
  })

  it('walks a specialist among them at their pace, and runs them at full speed', () => {
    const world = worldOf({ crowds: [standing(14.5, 9, 10, 0.5)] })
    const [who] = world.specialists
    Object.assign(who!, { x: 14, y: 10 })
    world.walkTo(who!.kind, at(14, 14))
    world.step(TICK_SECONDS)
    expect(who!.y - 10).toBeCloseTo(CROWD.speed * TICK_SECONDS)
    const from = who!.y
    world.walkTo(who!.kind, at(14, 14), true)
    world.step(TICK_SECONDS)
    expect(who!.y - from).toBeGreaterThan(CROWD.speed * TICK_SECONDS * 2)
  })

  it('walks a closed route in file, all stopping with the first', () => {
    const crowd = { route: [at(4, 10), at(14, 10, { wait: 5 }), at(14, 12), at(4, 12)], members: 3, gap: 2 }
    const world = worldOf({ crowds: [crowd] })
    const head = (time: number) => passersAt(world.mission, time)[0]!
    expect(head(2).x).toBeCloseTo(7)
    expect(head(8).moving).toBe(false)
    expect(passersAt(world.mission, 8).map(({ x }) => Math.round(x))).toEqual([14, 12, 10])
    expect(passersAt(world.mission, 8).every(({ moving }) => !moving)).toBe(true)
    // 24 cells and 5 s of stop
    expect(head(2 + 24 / CROWD.speed + 5).x).toBeCloseTo(7)
  })

  it('shows every passer-by where they were in a save loaded later', () => {
    const world = worldOf({ crowds: [walking(10)] })
    run(world, 12)
    const before = passersAt(world.mission, world.time)
    const saved = world.save()
    run(world, 7)
    const loaded = World.restore(worldOf({ crowds: [walking(10)] }).mission, saved)
    expect(passersAt(loaded.mission, loaded.time)).toEqual(before)
  })

  it('leaves a mission without crowds as it was', () => {
    const world = worldOf({ guards: [sentry(14, 8, 90)] })
    expect(world.mission.crowds).toEqual([])
    expect(passersAt(world.mission, 3)).toEqual([])
    expect(world.save()).not.toHaveProperty('crowds')
    expect(planOf()).not.toHaveProperty('crowds')
  })
})

describe('the check of crowds', () => {
  const problems = (route: object[], more = {}) => missionProblems(planOf({ crowds: [{ route, members: 3, gap: 1 }], ...more }))

  it('accepts a route that can be walked', () => {
    expect(problems([at(3, 6), at(10, 6)])).toEqual([])
  })

  it('refuses a route through a wall or a fence', () => {
    const levels = [{ fences: [{ from: [6, 4], to: [6, 8] }] }]
    expect(problems([at(3, 6), at(10, 6)], { levels })).toContain('Something is in the way of crowd 1 after stop 1')
  })

  it('refuses a route through a restricted zone', () => {
    const restricted = [{ level: 0, shape: { x: 5, y: 5, width: 2, height: 2 } }]
    expect(problems([at(3, 6), at(10, 6)], { restricted })).toContain('Crowd 1 enters a restricted zone after stop 1')
  })

  it('refuses too many passers-by, and a file longer than its route', () => {
    const route = [at(3, 6), at(10, 6)]
    const many = missionProblems(planOf({ crowds: [1, 2].map(() => ({ route, members: 16, gap: 0.5 })) }))
    expect(many).toContain('32 passers-by, for at most 30')
    expect(problems(route, { crowds: [{ route, members: 20, gap: 1 }] })).toContain('Crowd 1 is too long for its route')
  })
})

const name = { fr: 'Otages', en: 'Hostages' }

// A ward in charge stands among passers-by, in front of a guard who looks down at them.
const led = (guard = sentry(14, 8, 90), members = 4) => {
  const world = worldOf({
    guards: [guard],
    crowds: [standing(14.5, 11, members, 0.8)],
    wards: [{ name, look: 'captive', members: [at(14, 12)] }],
    objectives: [{ kind: 'escort', name, group: 0, level: 0, shape: { x: 2, y: 18, width: 4, height: 4 } }],
  })
  world.escorts[0]!.taken = true
  return { world, ward: world.wards[0]!, guard: world.guards[0]! }
}

describe('wards among passers-by', () => {
  it('are left unnoticed', () => {
    const { world, guard } = led()
    run(world, 2)
    expect(guard.detection).toBe(0)
  })

  it('are noticed among two of them only', () => {
    const { world, guard } = led(undefined, 2)
    run(world, 2)
    expect(guard.detection).toBeGreaterThan(0)
  })

  it.each([
    ['running', { running: true }],
    ['crawling', { crawling: true }],
  ])('are given away when %s', (_, posture) => {
    const { world, ward, guard } = led(sentry(14, 10, 90))
    Object.assign(ward, posture)
    run(world, 0.6)
    expect(guard.detection).toBeGreaterThan(0)
  })

  it('do not hide from a guard in alert', () => {
    const { world, guard } = led()
    Object.assign(guard, { state: 'alert', unseen: 0 })
    run(world, 0.6)
    expect(guard.detection).toBeGreaterThan(0)
  })

  it('are seen through by an officer close by', () => {
    const { world, guard } = led(sentry(14, 9, 90, 'officer'))
    run(world, 0.6)
    expect(guard.detection).toBeGreaterThan(0)
  })

  it('are not heard walking', () => {
    const { world, ward } = led(sentry(14, 10.5, 270))
    ward.moving = true
    hearSteps(world, ward)
    expect(world.noises).toEqual([])
  })
})
