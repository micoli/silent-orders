import { describe, expect, it } from 'vitest'
import type { Ability, Target } from './commands'
import { CRY_SECONDS } from './rules'
import { World } from './world'
import { at, run, sentry, worldOf } from './world.fixture'

const use = (ability: Ability, target: Target) => ({ do: ability, target })
const TARGET = { guard: 0 }
const gag = use('gag', TARGET)
const loot = use('loot', TARGET)

type Member = [string, number, number, object?]
const FAR: Member = ['diver', 1, 23]

// The first guard is tied beside the first specialist, the others stand where asked.
const worldWith = (members: Member[], ...others: object[]) => {
  const team = members.map(([specialist, x, y, supplies]) => ({ specialist, start: at(x, y), ...(supplies && { supplies }) }))
  const world = worldOf({ team, guards: [sentry(3, 5, 0), ...others] })
  world.fell(world.guards[0]!, 'stunned')
  world.guards[0]!.tied = true
  return world
}
const awaken = (world: World) => {
  world.guards[0]!.wakesIn = 0.1
  run(world, 1, () => world.guards[0]!.condition === 'crying')
}

describe('gagging', () => {
  it('takes two seconds and keeps a guard who wakes up silent', () => {
    const world = worldWith([['infiltrator', 2.2, 5], FAR], sentry(12, 5, 0))
    expect(world.order('infiltrator', gag)).toBe(true)
    run(world, 1.5)
    expect(world.guards[0]!.gagged).toBe(false)
    run(world, 1)
    expect(world.guards[0]!.gagged).toBe(true)
    awaken(world)
    run(world, CRY_SECONDS * 2)
    expect(world.guards[0]).toMatchObject({ condition: 'crying', gagged: true })
    expect(world.guards[1]!.state).toBe('calm')
  })

  it('silences a guard who already cries out', () => {
    const world = worldWith([['infiltrator', 2.2, 5], FAR])
    awaken(world)
    world.order('infiltrator', gag)
    run(world, 3, () => world.guards[0]!.gagged)
    run(world, 1)
    let isHeard = false
    run(world, CRY_SECONDS * 2, () => {
      isHeard ||= world.noises.length > 0
      return isHeard
    })
    expect(world.guards[0]!.gagged).toBe(true)
    expect(isHeard).toBe(false)
  })

  it('is only for the infiltrator, on a tied guard who is on the ground and not gagged yet', () => {
    const world = worldWith([['infiltrator', 2.2, 5], FAR])
    const guard = world.guards[0]!
    expect(world.order('diver', gag)).toBe(false)
    const refusals = [{ tied: false }, { carried: true }, { gagged: true }, { condition: 'dead' }]
    for (const change of refusals) {
      const before = { ...guard }
      Object.assign(guard, change)
      expect(world.order('infiltrator', gag)).toBe(false)
      Object.assign(guard, before)
    }
    expect(world.order('infiltrator', gag)).toBe(true)
  })

  it('ends when another guard frees them, who can be tied and gagged again', () => {
    const world = worldWith([['infiltrator', 1, 22], FAR], sentry(9, 5, 180))
    world.guards[0]!.gagged = true
    run(world, 40, () => !world.guards[0]!.tied)
    expect(world.alerts).toBe(1)
    expect(world.guards[0]).toMatchObject({ tied: false, gagged: false, condition: 'up' })
  })
})

describe('looting', () => {
  const FOUND = [
    ['infiltrator', undefined, 'medkits', 2],
    ['sapper', undefined, 'grenades', 3],
    ['marksman', undefined, 'cartridges', 5],
    ['spy', undefined, 'bullets', 12],
    ['technician', undefined, 'bullets', 12],
    ['diver', undefined, 'bullets', 12],
    ['sapper', { grenades: 0 }, 'bullets', 12],
  ] as const
  it.each(FOUND)('gives the %s, who was given %o, some %s', (kind, given, supply, count) => {
    const world = worldWith([[kind, 2.2, 5, given], kind === 'diver' ? ['spy', 1, 23] : FAR])
    expect(world.order(kind, loot)).toBe(true)
    run(world, 3)
    expect(world.specialists[0]!.supplies[supply]).toBe(count)
    expect(world.finds).toMatchObject([{ by: kind, supply }])
    run(world, 3)
    expect(world.finds).toEqual([])
  })

  it('leaves nothing to a specialist whose mission gives them nothing', () => {
    const world = worldWith([['sapper', 2.2, 5, { grenades: 0, bullets: 0 }], FAR])
    expect(world.order('sapper', loot)).toBe(false)
    expect(world.canPlan('sapper', 'loot', null)).toBe(false)
  })

  it('works once per guard, for the whole team', () => {
    const world = worldWith([
      ['spy', 2.2, 5],
      ['sapper', 3, 6],
    ])
    world.order('spy', loot)
    run(world, 3)
    expect(world.order('sapper', loot)).toBe(false)
    expect(world.order('spy', use('uniform', TARGET))).toBe(true)
  })

  it('needs a guard who is dead or tied, and not carried', () => {
    const world = worldWith([['spy', 2.2, 5], FAR])
    const guard = world.guards[0]!
    guard.tied = false
    expect(world.order('spy', loot)).toBe(false)
    world.fell(guard, 'dead')
    guard.carried = true
    expect(world.order('spy', loot)).toBe(false)
    guard.carried = false
    expect(world.order('spy', loot)).toBe(true)
  })

  it('gives a spy in uniform away, only while they do it', () => {
    const alertsOf = (isLooting: boolean) => {
      const world = worldWith([['spy', 6, 5], FAR], sentry(11, 6, 180))
      Object.assign(world.guards[0]!, { x: 6.6, found: true, tied: false, condition: 'dead' })
      world.specialists[0]!.uniform = 'guard'
      if (isLooting) world.order('spy', loot)
      run(world, 3)
      return world.alerts
    }
    expect(alertsOf(false)).toBe(0)
    expect(alertsOf(true)).toBe(1)
  })
})

describe('in a plan', () => {
  it('ties, gags and loots a guard who is still up', () => {
    const world = worldOf({
      team: [
        { specialist: 'infiltrator', start: at(2, 5) },
        { specialist: 'spy', start: at(1, 23) },
      ],
      guards: [sentry(4, 5, 0)],
    })
    world.prepare('infiltrator', gag)
    world.prepare('infiltrator', loot)
    expect(world.hopeless).toHaveLength(2)
    world.forgetAll(['infiltrator'])
    for (const ability of ['stun', 'tie', 'gag', 'loot'] as const) expect(world.prepare('infiltrator', use(ability, TARGET))).toBe(true)
    expect(world.hopeless).toEqual([])
    world.launch()
    run(world, 15)
    expect(world.plan.failed).toBeNull()
    expect(world.guards[0]).toMatchObject({ tied: true, gagged: true, looted: true })
    expect(world.specialists[0]!.supplies.medkits).toBe(2)
  })

  it('counts on what will be found', () => {
    const world = worldWith([['marksman', 2.2, 5], FAR], sentry(15, 5, 0))
    world.specialists[0]!.supplies.cartridges = 0
    const shot = use('snipe', { guard: 1 })
    expect(world.prepare('marksman', shot)).toBe(false)
    expect(world.prepare('marksman', loot)).toBe(true)
    expect(world.prepare('marksman', shot)).toBe(true)
    expect(world.prepare('marksman', shot)).toBe(false)
    world.launch()
    run(world, 6)
    expect(world.guards[1]!.condition).toBe('dead')
  })

  it('stops when someone else looted the guard first', () => {
    const world = worldWith([['spy', 2.2, 5], FAR])
    world.prepare('spy', loot)
    world.guards[0]!.looted = true
    world.launch()
    expect(world.plan).toMatchObject({ running: false, failed: 0 })
  })
})

it('is understood in a save made before guards could be gagged and looted', () => {
  const world = worldWith([['sapper', 2.2, 5, { grenades: 0 }], FAR])
  const old = world.save()
  for (const guard of old.guards) for (const key of ['gagged', 'looted'] as const) delete (guard as Partial<typeof guard>)[key]
  for (const who of old.specialists) delete (who as Partial<typeof who>).loot
  delete (old as Partial<typeof old>).finds
  const restored = World.restore(world.mission, old)
  expect(restored.guards[0]).toMatchObject({ gagged: false, looted: false })
  expect(restored.specialists[0]!.loot).toEqual({ supply: 'bullets', count: 4 })
  expect(restored.finds).toEqual([])
})

describe('binding', () => {
  it('ties up and gags a stunned guard with one order', () => {
    const world = worldWith([['infiltrator', 2.2, 5], FAR])
    world.guards[0]!.tied = false
    expect(world.order('infiltrator', use('bind', TARGET))).toBe(true)
    run(world, 4.5)
    expect(world.guards[0]).toMatchObject({ tied: false, gagged: false })
    run(world, 1)
    expect(world.guards[0]).toMatchObject({ tied: true, gagged: true })
  })
  it('ties up, gags and shoulders a stunned guard with one order', () => {
    const world = worldWith([['infiltrator', 2.2, 5], FAR])
    world.guards[0]!.tied = false
    expect(world.order('infiltrator', use('haul', TARGET))).toBe(true)
    run(world, 5.5)
    expect(world.guards[0]).toMatchObject({ tied: true, gagged: true, carried: true })
    expect(world.specialists.find(({ kind }) => kind === 'infiltrator')!.carrying).toBe(world.guards[0]!.id)
  })
})
