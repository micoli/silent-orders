import { describe, expect, it } from 'vitest'
import type { SpecialistKind } from '../mission/schema'
import type { Ability, Command, Target } from './commands'
import { isStep, stepsOf } from './plan'
import { World, type WorldState } from './world'
import { at, run, sentry, worldOf } from './world.fixture'

const use = (ability: Ability, target: Target): Command => ({ do: ability, target })
const walk = (x: number, y: number): Command => ({ do: 'walk', to: at(x, y), running: false })

const fieldOf = (guards: object[] = [sentry(6, 5, 0)], supplies?: object) =>
  worldOf({
    team: [
      { specialist: 'infiltrator', start: at(3, 5) },
      { specialist: 'spy', start: at(3, 8), ...(supplies && { supplies }) },
    ],
    guards,
  })

const lastId = (world: World) => world.plan.items.at(-1)!.id
const plan = (world: World, kind: SpecialistKind, ...commands: Command[]) =>
  commands.map((command) => {
    expect(world.prepare(kind, command)).toBe(true)
    return lastId(world)
  })
// The plan as rows of positions along x, with a bar at each rendezvous.
const layout = (world: World) =>
  world.plan.items.map((item) => (isStep(item) ? `${item.kind[0]}${(item.command as { to: { x: number } }).to.x}` : '|')).join(' ')
const spyOf = (world: World) => world.specialists[1]!
const nobody = [sentry(28, 2, 0)]

describe('a plan under way', () => {
  it('starts the first step of everyone at the same moment', () => {
    const world = fieldOf()
    plan(world, 'infiltrator', use('stun', { guard: 0 }))
    plan(world, 'spy', walk(3, 12))
    run(world, 2)
    expect(world.specialists.map(({ x, y }) => [x, y])).toEqual([[3, 5], [3, 8]]) // biome-ignore format: pairs
    expect(world.launch()).toBe(true)
    expect(stepsOf(world.plan).map(({ state }) => state)).toEqual(['underway', 'underway'])
    run(world, 4)
    expect(world.guards[0]!.condition).toBe('stunned')
    expect(spyOf(world).y).toBeCloseTo(12)
    expect(world.plan).toMatchObject({ items: [{ state: 'done' }, { state: 'done' }], running: false, failed: null })
  })

  it('carries out the steps of a specialist one after the other', () => {
    const world = fieldOf()
    plan(world, 'infiltrator', use('stun', { guard: 0 }), use('carry', { guard: 0 }), walk(6, 9), { do: 'drop' })
    world.launch()
    run(world, 15, () => !world.plan.running)
    expect(world.plan.failed).toBeNull()
    expect(world.guards[0]).toMatchObject({ condition: 'stunned', carried: false })
    expect(world.guards[0]!.y).toBeCloseTo(9)
  })

  it('goes past a walk to where someone already stands', () => {
    const world = fieldOf(nobody)
    plan(world, 'spy', walk(3, 8), walk(5, 8))
    world.launch()
    run(world, 4)
    expect(spyOf(world).x).toBeCloseTo(5)
  })

  it('makes everyone wait at a rendezvous', () => {
    const world = fieldOf(nobody)
    plan(world, 'infiltrator', walk(4, 5))
    plan(world, 'spy', walk(15, 8))
    expect(world.meet()).toBe(true)
    plan(world, 'infiltrator', walk(4, 9))
    world.launch()
    run(world, 30, () => spyOf(world).x > 14)
    expect(world.specialists[0]!.y).toBeCloseTo(5)
    run(world, 6)
    expect(world.specialists[0]!.y).toBeCloseTo(9)
  })

  it('goes on once the guard listens, while the spy keeps talking', () => {
    const world = worldOf({
      // On either side of the guard, who turns to whoever talks.
      team: [
        { specialist: 'infiltrator', start: at(14, 8) },
        { specialist: 'spy', start: at(5, 8) },
      ],
      guards: [sentry(8, 8, 180)],
    })
    spyOf(world).uniform = 'guard'
    plan(world, 'spy', use('talk', { guard: 0 }))
    world.meet()
    plan(world, 'infiltrator', use('stun', { guard: 0 }))
    world.launch()
    run(world, 10, () => stepsOf(world.plan, 'infiltrator')[0]?.state === 'underway')
    expect(spyOf(world).order?.do).toBe('talk')
    run(world, 10)
    expect(world.guards[0]!.condition).toBe('stunned')
  })

  it('stops as a whole when a step fails, and keeps what is left', () => {
    const world = fieldOf()
    const [first] = plan(world, 'infiltrator', use('stun', { guard: 0 }), walk(3, 5))
    plan(world, 'spy', walk(3, 15), walk(9, 15))
    world.launch()
    world.fell(world.guards[0]!, 'dead')
    run(world, 0.2)
    expect(world.plan).toMatchObject({ running: false, failed: first })
    expect(stepsOf(world.plan, 'infiltrator')).toHaveLength(2)
    expect(stepsOf(world.plan, 'spy')).toHaveLength(1)
    run(world, 8)
    expect([spyOf(world).x, Math.round(spyOf(world).y)]).toEqual([3, 15])
  })

  it('stops when someone who still has a step to do goes down', () => {
    const world = fieldOf(nobody)
    const [first] = plan(world, 'infiltrator', walk(20, 5))
    plan(world, 'spy', walk(3, 12), walk(3, 15))
    world.launch()
    world.hurt(world.specialists[0]!, 1000)
    run(world, 0.2)
    expect(world.plan).toMatchObject({ running: false, failed: first })
  })

  it('lets go of a specialist given an order, and nobody waits for them any more', () => {
    const world = fieldOf(nobody)
    plan(world, 'infiltrator', walk(28, 5))
    plan(world, 'spy', walk(4, 8))
    world.meet()
    plan(world, 'spy', walk(4, 11))
    world.launch()
    run(world, 1)
    expect(world.order('infiltrator', walk(3, 5))).toBe(true)
    expect(stepsOf(world.plan, 'infiltrator')).toEqual([])
    run(world, 5)
    expect(spyOf(world).y).toBeCloseTo(11)
  })

  it('can be stopped, changed and launched again', () => {
    const world = fieldOf(nobody)
    const [, second] = plan(world, 'spy', walk(5, 8), walk(9, 8))
    world.launch()
    world.stop()
    expect(stepsOf(world.plan).map(({ id }) => id)).toEqual([second])
    expect(world.retarget('spy', second!, walk(5, 12))).toBe(true)
    run(world, 3)
    world.launch()
    run(world, 5)
    expect(spyOf(world).y).toBeCloseTo(12)
  })

  it('can be added to, but what is under way does not change', () => {
    const world = fieldOf(nobody)
    const [first] = plan(world, 'spy', walk(5, 8))
    world.launch()
    expect(world.forget('spy', first!)).toBe(false)
    expect(world.retarget('spy', first!, walk(9, 9))).toBe(false)
    plan(world, 'spy', walk(5, 12))
    run(world, 6)
    expect(spyOf(world).y).toBeCloseTo(12)
  })
})

describe('a finished plan', () => {
  const finished = () => {
    const world = fieldOf(nobody)
    plan(world, 'spy', walk(5, 8), walk(3, 8))
    world.launch()
    run(world, 5)
    expect(world.plan.running).toBe(false)
    return world
  }

  it('can be kept, to be launched again', () => {
    const world = finished()
    expect(world.launch()).toBe(false)
    expect(world.keepPlan()).toBe(true)
    expect(stepsOf(world.plan).map(({ state }) => state)).toEqual(['ready', 'ready'])
    expect(world.launch()).toBe(true)
    run(world, 1)
    expect(spyOf(world).x).toBeGreaterThan(3.5)
  })

  it('can be discarded', () => {
    const world = finished()
    expect(world.discardPlan()).toBe(true)
    expect(world.plan.items).toEqual([])
  })

  it('is kept when a step is added to it', () => {
    const world = finished()
    plan(world, 'spy', walk(3, 12))
    expect(stepsOf(world.plan).map(({ state }) => state)).toEqual(['ready', 'ready', 'ready'])
  })

  it('is kept whole, even when it was stopped on the way', () => {
    const world = fieldOf(nobody)
    plan(world, 'spy', walk(4, 8))
    world.meet()
    plan(world, 'spy', walk(9, 8), walk(5, 8))
    world.launch()
    run(world, 2)
    world.stop()
    expect(layout(world)).toBe('s5')
    const again = fieldOf(nobody)
    again.takeUp(world.wholePlan)
    expect(layout(again)).toBe('s4 | s9 s5')
    plan(again, 'spy', walk(6, 8))
    expect(new Set(again.plan.items.map(({ id }) => id)).size).toBe(5)
    expect(again.launch()).toBe(true)
  })

  it('is not hopeless when its guard is out of sight at the start of another attempt', () => {
    const world = fieldOf()
    plan(world, 'infiltrator', use('stun', { guard: 0 }))
    const again = fieldOf()
    again.sightings.clear()
    again.takeUp(world.wholePlan)
    expect(again.hopeless).toEqual([])
  })

  it('is neither kept nor discarded before its end', () => {
    const world = fieldOf(nobody)
    plan(world, 'spy', walk(5, 8))
    world.launch()
    expect(world.keepPlan()).toBe(false)
    expect(world.discardPlan()).toBe(false)
  })
})

describe('preparing a plan', () => {
  it('holds five steps per specialist at most', () => {
    const world = fieldOf(nobody)
    plan(world, 'spy', walk(4, 8), walk(5, 8), walk(6, 8), walk(7, 8), walk(8, 8))
    expect(world.prepare('spy', walk(9, 8))).toBe(false)
    expect(world.prepare('infiltrator', walk(9, 8))).toBe(true)
  })

  it('refuses only what can never work out', () => {
    const world = fieldOf(undefined, { bullets: 1 })
    expect(world.prepare('spy', use('stun', { guard: 0 }))).toBe(false)
    expect(world.prepare('spy', use('talk', { guard: 0 }))).toBe(false)
    expect(world.prepare('infiltrator', { do: 'drop' })).toBe(false)
    expect(world.prepare('spy', use('shoot', { guard: 7 }))).toBe(false)
    plan(world, 'spy', use('shoot', { guard: 0 }))
    expect(world.prepare('spy', use('shoot', { guard: 0 }))).toBe(false)
    plan(world, 'spy', use('uniform', { guard: 0 }), use('talk', { guard: 0 }))
  })

  it('tells which steps lost what they relied on', () => {
    const world = fieldOf()
    const [, carry, drop] = plan(world, 'infiltrator', use('stun', { guard: 0 }), use('carry', { guard: 0 }), { do: 'drop' })
    expect(world.hopeless).toEqual([])
    expect(world.forget('infiltrator', carry!)).toBe(true)
    expect(world.hopeless).toEqual([drop])
  })

  it('tells when nobody brings down the guard to carry', () => {
    const world = fieldOf()
    const [carry] = plan(world, 'infiltrator', use('carry', { guard: 0 }))
    expect(world.hopeless).toEqual([carry])
    plan(world, 'spy', use('shoot', { guard: 0 }))
    expect(world.hopeless).toEqual([])
  })

  it('adds a step after another one', () => {
    const world = fieldOf(nobody)
    const [first] = plan(world, 'spy', walk(4, 8), walk(6, 8))
    expect(world.prepare('spy', walk(5, 8), first)).toBe(true)
    expect(layout(world)).toBe('s4 s5 s6')
  })

  it('puts a rendezvous at the same rank for everyone', () => {
    const world = fieldOf(nobody)
    const [first] = plan(world, 'spy', walk(4, 8), walk(5, 8))
    plan(world, 'infiltrator', walk(6, 5), walk(7, 5))
    expect(world.meet(first)).toBe(true)
    expect(layout(world)).toBe('s4 i6 | s5 i7')
    expect(world.meet(first)).toBe(false)
  })

  it('has no rendezvous without a step before', () => {
    const world = fieldOf(nobody)
    expect(world.meet()).toBe(false)
    const [first] = plan(world, 'spy', walk(4, 8))
    world.meet()
    expect(world.meet()).toBe(false)
    plan(world, 'spy', walk(5, 8))
    world.forget('spy', first!)
    expect(layout(world)).toBe('s5')
  })

  it('removes a rendezvous, or the steps of some specialists', () => {
    const world = fieldOf(nobody)
    plan(world, 'spy', walk(4, 8))
    world.meet()
    const rendezvous = lastId(world)
    plan(world, 'infiltrator', walk(6, 5))
    expect(world.unmeet(rendezvous)).toBe(true)
    world.forgetAll(['spy'])
    expect(layout(world)).toBe('i6')
  })
})

describe('a saved plan', () => {
  it('goes on from where it was', () => {
    const world = fieldOf(nobody)
    plan(world, 'spy', walk(5, 8), walk(5, 12))
    world.launch()
    run(world, 0.5)
    const copy = World.restore(world.mission, JSON.parse(JSON.stringify(world.save())))
    for (const each of [world, copy]) run(each, 6)
    expect(copy.save()).toEqual(world.save())
    expect(spyOf(copy).y).toBeCloseTo(12)
  })

  it('is read from the saves made when it held one command per specialist', () => {
    const world = fieldOf(nobody)
    const { plan: _, ...state } = world.save()
    const older = { ...state, prepared: { spy: walk(3, 12) } } as unknown as WorldState
    const restored = World.restore(world.mission, older)
    expect(restored.save()).not.toHaveProperty('prepared')
    restored.launch()
    run(restored, 4)
    expect(spyOf(restored).y).toBeCloseTo(12)
  })
})
