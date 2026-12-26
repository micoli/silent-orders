import { expect, it } from 'vitest'
import { watchersOf } from '../mission/watch'
import { coneOf } from './guard'
import { stepOff } from './vehicle'
import { World } from './world'
import { at, run, worldOf } from './world.fixture'

const AWAY = { specialist: 'marksman', start: at(1, 1) }
const spyAt = (x: number, y: number) => ({ team: [{ specialist: 'spy', start: at(x, y) }, AWAY] })
const road = [at(4, 12, { wait: 1 }), at(24, 12, { wait: 1 })]
const jeep = (crew: object[], patrol: object[] = road) => ({ vehicles: [{ model: 'jeep', patrol, crew }] })
const camera = (more = {}) => ({ cameras: [at(10, 10, { facing: 0, sweep: 0, ...more })] })
const drone = (patrol: object[]) => ({ era: '2020s', drones: [{ patrol }] })
// Nobody sees those who wait for their first order.
const hideAll = (world: World) => {
  for (const who of world.specialists) who.waiting = true
}

it('sweeps with a camera around where it points', () => {
  const world = worldOf({ ...spyAt(2, 22), ...camera({ facing: 90, sweep: 60 }) })
  const facings: number[] = []
  run(world, 12, () => {
    facings.push((world.guards[0]!.facing * 180) / Math.PI)
    return false
  })
  expect(Math.min(...facings)).toBeCloseTo(60, 0)
  expect(Math.max(...facings)).toBeCloseTo(120, 0)
})

it('rings the alarm and sends the guards when a camera recognises someone', () => {
  const world = worldOf({ ...spyAt(13, 10), ...camera(), guards: [{ kind: 'sentry', patrol: [at(10, 20, { facing: 90 })] }] })
  run(world, 5, () => world.alarms > 0)
  expect(world.alarms).toBe(1)
  expect(world.alerts).toBe(1)
  expect(world.guards[0]!.state).toBe('search')
  expect(world.guards[0]!.focus.x).toBeCloseTo(13)
})

it('hides from a camera behind it, even up close, and beyond its reach', () => {
  for (const x of [9.5, 21]) {
    const world = worldOf({ ...spyAt(x, 10), ...camera() })
    run(world, 5)
    expect(world.guards[0]!.detection).toBe(0)
  }
})

it('fools a camera with a uniform', () => {
  const world = worldOf({ ...spyAt(13, 10), ...camera() })
  world.specialists[0]!.uniform = 'guard'
  run(world, 5)
  expect(world.alarms).toBe(0)
})

it('does not close the extraction for a camera, nor count it as a kill', () => {
  const world = worldOf({ ...spyAt(13, 10), ...camera() })
  run(world, 5, () => world.alarms > 0)
  expect(world.sealed).toBe(false)
  world.order('spy', { do: 'shoot', target: { guard: 0 } })
  run(world, 3)
  expect(world.guards[0]!.condition).toBe('dead')
  expect(world.killed).toBe(0)
})

it('lets nobody knife, stun or carry a machine or someone in a vehicle', () => {
  const plan = { team: [{ specialist: 'infiltrator', start: at(9, 11) }, AWAY], ...camera(), ...jeep([{}], [at(12, 14)]) }
  const world = worldOf(plan)
  for (const ability of ['knife', 'stun'] as const) expect(world.targetsFor('infiltrator', ability)).toEqual([])
  stepOff(world, world.guards[0]!)
  expect(world.targetsFor('infiltrator', 'knife')).toHaveLength(1)
})

it('flies a drone straight over walls, and chases who it sees', () => {
  const walls = { levels: [{ walls: [{ from: [12, 4], to: [12, 20] }] }] }
  const world = worldOf({ ...spyAt(27, 2), ...drone([at(6, 12), at(18, 12, { wait: 20 })]), ...walls })
  run(world, 9, () => world.guards[0]!.x > 17.9)
  expect(world.guards[0]).toMatchObject({ y: 12, state: 'calm' })
  expect(world.guards[0]!.x).toBeGreaterThan(17.9)
  Object.assign(world.specialists[0]!, { x: 22.5, y: 12 })
  run(world, 8, () => world.alarms > 0)
  expect(world.alarms).toBe(1)
  run(world, 4)
  expect(world.guards[0]!.x).toBeGreaterThan(19)
})

it('drives round with a driver and passengers who look their own way', () => {
  const world = worldOf({ ...spyAt(2, 22), ...jeep([{}, { facing: 90 }, { facing: 180 }]) })
  hideAll(world)
  expect(new Set(world.guards.map(({ x, y }) => `${x} ${y}`)).size).toBe(3)
  run(world, 3)
  const [driver, right, back] = world.guards
  const [vehicle] = world.vehicles
  expect(vehicle!.x).toBeGreaterThan(6)
  expect(driver!.facing).toBeCloseTo(vehicle!.facing)
  expect(right!.facing).toBeCloseTo(vehicle!.facing + Math.PI / 2)
  expect(back!.facing).toBeCloseTo(vehicle!.facing + Math.PI)
  expect(coneOf(driver!).degrees).toBeLessThan(coneOf(right!).degrees)
  expect(Math.hypot(driver!.x - vehicle!.x, driver!.y - vehicle!.y)).toBeLessThan(1)
  run(world, 20, () => vehicle!.stop === 0 && vehicle!.moving)
  expect(vehicle!.stop).toBe(0)
})

it('makes the crew get out for an intruder, then drive on', () => {
  const world = worldOf({ ...spyAt(16, 12), ...jeep([{}, { facing: 90 }]) })
  run(world, 10, () => world.alerts > 0)
  expect(world.guards[0]!.ride!.aboard).toBe(false)
  const stopped = world.vehicles[0]!.x
  run(world, 1)
  expect(world.guards.every(({ ride }) => !ride!.aboard)).toBe(true)
  expect(world.vehicles[0]!.x).toBeCloseTo(stopped)
  hideAll(world)
  run(world, 90, () => world.vehicles[0]!.moving)
  expect(world.guards.every(({ ride }) => ride!.aboard)).toBe(true)
  expect(world.vehicles[0]!.moving).toBe(true)
})

it('stops for good without its driver', () => {
  const world = worldOf({ ...spyAt(2, 22), ...jeep([{}, { facing: 90 }]) })
  run(world, 2)
  world.fell(world.guards[0]!, 'dead')
  const { x } = world.vehicles[0]!
  run(world, 10)
  expect(world.vehicles[0]!.x).toBe(x)
  expect(world.killed).toBe(1)
})

it('does not run anyone over', () => {
  const world = worldOf({ ...spyAt(14, 12), ...jeep([{}]) })
  world.specialists[0]!.uniform = 'officer'
  run(world, 10)
  expect(world.vehicles[0]!.x).toBeLessThan(12)
})

it('tells which element of the mission each watcher comes from', () => {
  const guards = [{ kind: 'patroller', patrol: [at(3, 3)], followers: 1 }]
  const { mission, guards: watch } = worldOf({ ...drone([at(6, 6)]), ...camera(), ...jeep([{}, {}]), guards })
  expect(watchersOf(mission)).toEqual(['guard 0', 'guard 0', 'vehicle 0', 'vehicle 0', 'camera 0', 'drone 0'])
  expect(watch.map(({ kind }) => kind)).toEqual(['patroller', 'patroller', 'patroller', 'patroller', 'camera', 'drone'])
})

it('goes on the same from a save, and from one made before vehicles and machines', () => {
  const world = worldOf({ ...spyAt(2, 22), ...jeep([{}, {}]) })
  run(world, 3)
  const again = World.restore(world.mission, world.save())
  run(world, 3)
  run(again, 3)
  expect(again.save()).toEqual(world.save())
  const old = JSON.parse(JSON.stringify(worldOf({ guards: [{ kind: 'sentry', patrol: [at(3, 3)] }] }).save()))
  delete old.vehicles
  for (const key of ['machine', 'ride', 'sweep']) delete old.guards[0][key]
  const restored = World.restore(worldOf({}).mission, old)
  run(restored, 1)
  expect(restored.vehicles).toEqual([])
  expect(restored.guards[0]).toMatchObject({ machine: false, ride: null })
})
