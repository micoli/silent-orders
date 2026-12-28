import { describe, expect, it } from 'vitest'
import type { Ability, Target } from '../../world/commands'
import { TICK_SECONDS, VACUUM } from '../../world/rules'
import { World } from '../../world/world'
import { missionProblems } from '../check'
import { compile } from '../compile'
import { MISSIONS, PLAYABLE_ERAS } from '../missions'
import { missionSchema, type SpecialistKind } from '../schema'
import json from './deimos-yard.json'

type Order = { ability: Ability; target: Target }

function play() {
  const world = new World(compile(missionSchema.parse(json)))
  const lowest = new Map<SpecialistKind, number>()
  const of = (kind: SpecialistKind) => world.specialists.find((w) => w.kind === kind)!
  const guard = (id: number) => world.guards.find((g) => g.id === id)!

  const until = (done: () => boolean, seconds = 120) => {
    for (let i = 0; i < seconds / TICK_SECONDS; i++) {
      if (done()) return
      world.step(TICK_SECONDS)
      for (const w of world.specialists) lowest.set(w.kind, Math.min(w.supply, lowest.get(w.kind) ?? w.supply))
    }
    throw new Error(`still waiting at ${world.time.toFixed(1)} s`)
  }
  const walk = (kind: SpecialistKind, x: number, y: number) => {
    world.walkTo(kind, { level: 0, x, y })
    until(() => !of(kind).legs.length || world.outcome === 'won')
    if (world.outcome === 'won') return
    expect(Math.hypot(of(kind).x - x, of(kind).y - y), `${kind} to ${x},${y}`).toBeLessThan(1)
  }
  const act = (kind: SpecialistKind, { ability, target }: Order) => {
    world.order(kind, { do: ability, target })
    until(() => !of(kind).order)
  }
  const silence = (id: number) => {
    for (const ability of ['stun', 'tie', 'gag'] as const) act('infiltrator', { ability, target: { guard: id } })
    expect(guard(id).condition).not.toBe('up')
  }
  const refill = (kind: SpecialistKind) => {
    act(kind, { ability: 'refill', target: { station: 0 } })
    expect(of(kind).supply).toBeGreaterThan(VACUUM.supply - 1)
  }
  const heading = (id: number, facing: number) => Math.cos(guard(id).facing - facing) > 0.95
  return { world, lowest, of, guard, until, walk, act, silence, refill, heading }
}

const EAST = 0
const SOUTH = Math.PI / 2
const WEST = Math.PI

describe('the Deimos yard', () => {
  it('passes the checks of the editor', () => {
    expect(missionProblems(missionSchema.parse(json))).toEqual([])
  })

  it('stays hidden from players', () => {
    expect(MISSIONS.map((m) => m.id)).not.toContain(json.id)
    expect(PLAYABLE_ERAS).not.toContain(json.era)
  })

  it('is won by the quay, without a death or an alert, and nobody gets short of air', () => {
    const { world, lowest, guard, until, walk, act, silence, refill, heading } = play()

    walk('infiltrator', 17, 13)
    until(() => guard(1).y > 13 && heading(1, SOUTH))
    silence(1)
    until(() => guard(0).x < 30 && heading(0, WEST))
    silence(0)
    walk('infiltrator', 6, 9)

    walk('technician', 17, 17)
    walk('technician', 38, 16.5)
    act('technician', { ability: 'hack', target: { guard: 6 } })
    refill('technician')
    walk('technician', 6, 9)

    refill('infiltrator')
    walk('infiltrator', 43, 15)
    until(() => guard(5).x > 48 && heading(5, 0.3))
    walk('infiltrator', 46, 16.75)
    silence(5)
    act('infiltrator', { ability: 'carry', target: { guard: 5 } })
    walk('infiltrator', 43, 18)
    world.order('infiltrator', { do: 'drop' })
    walk('infiltrator', 50.75, 16)
    silence(4)
    act('infiltrator', { ability: 'take', target: { objective: 0 } })

    walk('sapper', 27, 18)
    refill('sapper')
    walk('sapper', 48, 16.5)
    act('sapper', { ability: 'charge', target: { objective: 1 } })
    walk('infiltrator', 43, 14)
    walk('sapper', 43, 12)
    until(() => !world.charges.length)

    walk('sapper', 27, 18)
    refill('sapper')
    walk('infiltrator', 27, 19)
    refill('infiltrator')
    walk('infiltrator', 3.5, 9)
    walk('sapper', 4, 11)

    expect(world.outcome).toBe('won')
    expect([world.killed, world.alarms, world.alerts]).toEqual([0, 0, 0])
    expect(Math.min(...lowest.values())).toBeGreaterThanOrEqual(VACUUM.supply / 4)
  })

  it('is won by the tunnel, without a death or an alert', () => {
    const { world, guard, until, walk, act, silence, heading } = play()

    until(() => guard(2).x < 20 && heading(2, WEST), 400)
    walk('infiltrator', 13.5, 23.5)
    until(() => guard(2).x < 19 && heading(2, EAST), 100)
    silence(2)
    walk('infiltrator', 30.5, 23.5)
    until(() => guard(3).x < 39 && heading(3, EAST), 100)
    silence(3)

    walk('infiltrator', 43, 15)
    until(() => guard(5).x > 48 && heading(5, 0.3))
    walk('infiltrator', 46, 16.75)
    silence(5)
    act('infiltrator', { ability: 'carry', target: { guard: 5 } })
    walk('infiltrator', 43, 17)
    world.order('infiltrator', { do: 'drop' })
    walk('infiltrator', 50.75, 16)
    silence(4)
    act('infiltrator', { ability: 'take', target: { objective: 0 } })

    walk('sapper', 9, 21.5)
    walk('sapper', 42, 21.5)
    walk('sapper', 48, 16.5)
    act('sapper', { ability: 'charge', target: { objective: 1 } })
    walk('infiltrator', 43, 14)
    walk('sapper', 43, 12)
    until(() => !world.charges.length)

    walk('infiltrator', 42, 21.5)
    walk('infiltrator', 9, 21.5)
    walk('sapper', 42, 21.5)
    walk('sapper', 9, 21.5)
    walk('infiltrator', 3.5, 9)
    walk('sapper', 4, 11)

    expect(world.outcome).toBe('won')
    expect([world.killed, world.alarms, world.alerts]).toEqual([0, 0, 0])
  })

  it('is won through a breach, which kills the two guards without a suit', () => {
    const { world, guard, until, walk, act, silence, refill, heading } = play()

    walk('diver', 8, 5)
    until(() => guard(0).x > 28 && heading(0, EAST), 90)
    walk('diver', 19, 2.5)
    world.toggleCrawl('diver')
    until(() => guard(0).x > 20 && guard(0).x < 23 && heading(0, EAST) && guard(1).y > 13 && heading(1, SOUTH), 600)
    act('diver', { ability: 'drown', target: { guard: 0 } })
    walk('diver', 8, 5)
    walk('diver', 6, 13)

    walk('infiltrator', 17, 13)
    until(() => guard(1).y > 13 && heading(1, SOUTH))
    silence(1)
    walk('infiltrator', 6, 9)

    walk('technician', 17, 17)
    walk('technician', 38.5, 15.8)
    act('technician', { ability: 'hack', target: { guard: 6 } })
    walk('technician', 42, 16)
    act('technician', { ability: 'hack', target: { alarm: 0 } })
    walk('technician', 6, 9)

    walk('sapper', 17, 17)
    refill('sapper')
    walk('sapper', 48, 7.2)
    act('sapper', { ability: 'charge', target: { panel: 0 } })
    walk('sapper', 43, 6.5)
    until(() => world.breaches.length > 0, 30)
    until(() => world.doomed.length === 0, 10)

    walk('sapper', 27, 18)
    refill('sapper')
    walk('infiltrator', 27, 19)
    refill('infiltrator')
    walk('infiltrator', 48, 10)
    act('infiltrator', { ability: 'take', target: { objective: 0 } })
    walk('infiltrator', 27, 19)
    refill('infiltrator')
    walk('sapper', 27, 18)
    refill('sapper')
    walk('sapper', 48, 10)
    act('sapper', { ability: 'charge', target: { objective: 1 } })
    walk('infiltrator', 27, 18)
    refill('infiltrator')
    walk('sapper', 27, 18)
    refill('sapper')
    until(() => !world.charges.length, 30)
    walk('infiltrator', 3.5, 9)
    walk('sapper', 4, 11)

    expect(world.outcome).toBe('won')
    expect([world.killed, world.alarms]).toEqual([3, 0])
    expect(world.breaches).toHaveLength(1)
  })

  it('lets the marksman shoot the sentry through the inner wall while a teammate watches', () => {
    const { world, guard, until, walk, act, silence, refill, heading } = play()

    walk('infiltrator', 17, 13)
    until(() => guard(1).y > 13 && heading(1, SOUTH))
    silence(1)
    until(() => guard(0).x < 30 && heading(0, WEST))
    silence(0)
    refill('infiltrator')
    walk('infiltrator', 42, 10.75)
    world.toggleCrawl('infiltrator')
    walk('marksman', 17, 17)
    refill('marksman')
    walk('marksman', 43, 13)
    act('marksman', { ability: 'railgun', target: { guard: 4 } })

    expect(guard(4).condition).toBe('dead')
  })
})
