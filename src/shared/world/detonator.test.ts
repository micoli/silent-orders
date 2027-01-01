import { describe, expect, it } from 'vitest'
import { at, run, worldOf } from './world.fixture'

const team = [
  { specialist: 'sapper', start: at(9, 10) },
  { specialist: 'spy', start: at(2, 22) },
]
const objectives = [
  { kind: 'destroy', name: { fr: 'Pont', en: 'Bridge' }, detonator: true, target: at(10, 10, { model: 'crate', turn: 0 }) },
]
const vehicles = [{ model: 'supply-train', convoy: true, crew: [], patrol: [at(28, 10), at(11, 10)] }]
const events = [
  {
    trigger: { kind: 'laid', objective: 0 },
    warning: 0,
    message: { fr: 'Le train', en: 'The train' },
    effects: [{ kind: 'convoy', vehicle: 0 }],
  },
]

const laid = () => {
  const world = worldOf({ team, objectives, vehicles, events })
  expect(world.order('sapper', { do: 'charge', target: { objective: 0 } })).toBe(true)
  run(world, 10, () => world.charges.length > 0)
  world.walkTo('sapper', at(2, 10))
  return world
}
const fire = (world: ReturnType<typeof laid>) => {
  expect(world.order('sapper', { do: 'detonate', target: { objective: 0 } })).toBe(true)
  run(world, 2, () => world.done[0]! || world.outcome !== 'playing')
}

describe('a charge on a detonator', () => {
  it('waits for the order, and brings the convoy in once laid', () => {
    const world = laid()
    run(world, 30)
    expect(world.done[0]).toBe(false)
    expect(world.vehicles[0]!.away).toBe(false)
    expect(world.vehicles[0]!.x).toBeCloseTo(11)
  })

  it('blows the bridge with the train on it', () => {
    const world = laid()
    run(world, 12, () => world.isConvoyAtCharges)
    run(world, 3)
    fire(world)
    expect(world.done[0]).toBe(true)
    expect(world.outcome).toBe('playing')
  })

  it('loses the mission when fired without the train', () => {
    const world = laid()
    fire(world)
    expect(world.outcome).toBe('lost')
  })
})
