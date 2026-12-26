import { expect, it } from 'vitest'
import { World } from './world'
import { at, run, sentry, worldOf } from './world.fixture'

const team = (x: number, y: number, more = {}) => [
  { specialist: 'marksman', start: at(x, y), ...more },
  { specialist: 'sapper', start: at(1, 23) },
]
const snipe = (guard = 0) => ({ do: 'snipe' as const, target: { guard } })
const wall = (x: number, more = {}) => ({ levels: [{ walls: [{ from: [x, 0], to: [x, 10] }], ...more }] })

it('kills from afar for one cartridge, after aiming', () => {
  const world = worldOf({ team: team(2, 5), guards: [sentry(22, 5, 0)] })
  expect(world.order('marksman', snipe())).toBe(true)
  run(world, 1.4)
  expect(world.guards[0]!.condition).toBe('up')
  run(world, 0.2)
  expect(world.guards[0]!.condition).toBe('dead')
  expect(world.specialists[0]!.supplies.cartridges).toBe(3)
  expect(world.killed).toBe(1)
})

it('never walks to find an angle', () => {
  const behind = worldOf({ team: team(2, 5), guards: [sentry(20, 5, 0)], ...wall(10) })
  const far = worldOf({ team: team(2, 5), guards: [sentry(27, 5, 0)] })
  for (const world of [behind, far]) {
    expect(world.targetsFor('marksman', 'snipe')).toHaveLength(0)
    expect(world.order('marksman', snipe())).toBe(false)
  }
})

it('has nothing to fire without cartridges', () => {
  const world = worldOf({ team: team(2, 5, { supplies: { cartridges: 0 } }), guards: [sentry(15, 5, 0)] })
  expect(world.can('marksman', 'snipe')).toBe(false)
})

it('spends nothing on a target that goes away', () => {
  const world = worldOf({ team: team(2, 5), guards: [sentry(9, 5, 0)], ...wall(12) })
  world.order('marksman', snipe())
  run(world, 1)
  Object.assign(world.guards[0]!, { x: 14 })
  run(world, 1)
  expect(world.specialists[0]).toMatchObject({ order: null, x: 2, supplies: { cartridges: 4 } })
  expect(world.guards[0]!.condition).toBe('up')
})

it('draws the guards within ten cells, to where the shot came from', () => {
  const world = worldOf({ team: team(12, 12), guards: [sentry(26, 12, 0), sentry(12, 3, 270), sentry(12, 23, 90)] })
  world.order('marksman', snipe())
  run(world, 1.6)
  expect(world.guards[1]).toMatchObject({ state: 'suspicion', focus: { x: 12, y: 12 } })
  expect(world.guards[2]!.state).toBe('calm')
})

it('shoots over low cover and lies down again', () => {
  const crates = [0, 1, 2].map((i) => ({ model: 'crate', x: 4, y: 4 + i }))
  const world = worldOf({ team: team(2, 5), guards: [sentry(18, 5, 0)], levels: [{ furniture: crates }] })
  world.order('marksman', { do: 'crawl' })
  expect(world.order('marksman', snipe())).toBe(true)
  run(world, 0.5)
  expect(world.specialists[0]!.crawling).toBe(false)
  run(world, 1.5)
  expect(world.guards[0]!.condition).toBe('dead')
  expect(world.specialists[0]!.crawling).toBe(true)
})

it('stops a vehicle by killing its driver', () => {
  const patrol = [at(8, 12, { wait: 1 }), at(24, 12, { wait: 1 })]
  const world = worldOf({ team: team(8, 3), vehicles: [{ model: 'jeep', patrol, crew: [{}] }] })
  world.order('marksman', snipe())
  run(world, 1.6)
  expect(world.guards[0]!.condition).toBe('dead')
  const { x } = world.vehicles[0]!
  run(world, 5)
  expect(world.vehicles[0]!.x).toBe(x)
})

it('discovers guards from further than the others', () => {
  const guards = [sentry(27, 5, 0)]
  expect(worldOf({ team: team(2, 5), guards }).sightings.get(0)?.visible).toBe(true)
  const infiltrator = [{ specialist: 'infiltrator', start: at(2, 5) }, team(2, 5)[1]]
  expect(worldOf({ team: infiltrator, guards }).sightings.size).toBe(0)
})

it('starts with cartridges a save keeps', () => {
  const world = worldOf({ team: team(2, 5), guards: [sentry(15, 5, 0)] })
  world.order('marksman', snipe())
  run(world, 2)
  expect(World.restore(world.mission, world.save()).specialists[0]!.supplies.cartridges).toBe(3)
})
