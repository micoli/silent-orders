import { describe, expect, it } from 'vitest'
import { missionProblems } from '../mission/check'
import { missionOf, planOf } from '../mission/mission.fixture'
import { findPath } from '../space/path'
import { canSee } from '../space/sight'
import type { Target } from './commands'
import { raise } from './guardMind'
import { World } from './world'
import { at, run, sentry, worldOf } from './world.fixture'

const team = (x: number, y: number) => [
  { specialist: 'technician', start: at(x, y) },
  { specialist: 'sapper', start: at(1, 23) },
]
const disable = (target: Target) => ({ do: 'disable' as const, target })

describe('an alarm', () => {
  const reinforcements = { entry: at(28, 2), count: 2 }

  it('no longer rings, which a guard finds out on arrival before trying the next', () => {
    const world = worldOf({ team: team(5, 5), guards: [sentry(15, 5, 0)], alarms: [at(14, 10), at(24, 10)], reinforcements })
    world.deadAlarms = [{ alarm: 0, known: false }]
    raise(world, world.guards[0]!, at(5, 5))
    run(world, 10, () => world.deadAlarms[0]!.known)
    expect(world.deadAlarms[0]!.known).toBe(true)
    expect(world.alarms).toBe(0)
    expect(world.guards[0]!.errand).toBe(1)
    run(world, 10, () => world.alarms > 0)
    expect(world.alarms).toBe(1)
  })

  it('calls nobody once all are disabled', () => {
    const world = worldOf({ team: team(5, 5), guards: [sentry(20, 5, 0)], alarms: [at(6, 5)], reinforcements })
    expect(world.order('technician', disable({ alarm: 0 }))).toBe(true)
    run(world, 5)
    expect(world.deadAlarms).toEqual([{ alarm: 0, known: false }])
    expect(world.targetsFor('technician', 'disable')).toHaveLength(0)
    world.walkTo('technician', at(1, 20))
    raise(world, world.guards[0]!, at(10, 5))
    run(world, 20)
    expect(world.alarms).toBe(0)
    expect(world.guards).toHaveLength(1)
  })
})

it('blinds a camera for good', () => {
  const world = worldOf({ team: team(8, 12), cameras: [at(8, 10, { facing: 0, sweep: 0 })] })
  expect(world.order('technician', disable({ guard: 0 }))).toBe(true)
  run(world, 6)
  expect(world.guards[0]!.condition).toBe('dead')
  world.walkTo('technician', at(12, 10))
  run(world, 6)
  expect(world).toMatchObject({ alerts: 0, killed: 0 })
})

describe('a locked door', () => {
  const HUT = {
    rooms: [{ name: 'hut', shape: { x: 8, y: 4, width: 6, height: 6 } }],
    doors: [{ from: [10, 10], to: [11, 10], locked: true }],
  }
  const [outside, inside] = [at(10.5, 12), at(10.5, 8)]
  const eyes = ({ x, y }: typeof outside) => ({ x, y, z: 1.5 })

  it('lets nobody through nor see, until it is unlocked', () => {
    const world = worldOf({ team: team(10, 14), levels: [HUT] })
    expect(findPath(world.mission, outside, inside)).toHaveLength(0)
    expect(canSee(world.mission, eyes(outside), eyes(inside))).toBe(false)
    expect(world.order('technician', disable({ lock: 0 }))).toBe(true)
    run(world, 6)
    expect(findPath(world.mission, outside, inside).length).toBeGreaterThan(0)
    expect(canSee(world.mission, eyes(outside), eyes(inside))).toBe(true)
    expect(world.walkTo('technician', inside)).not.toBeNull()
  })

  it('stays open in a save, and shut in the one before', () => {
    const plan = { team: team(10, 14), levels: [HUT] }
    const world = worldOf(plan)
    const before = world.save()
    world.order('technician', disable({ lock: 0 }))
    run(world, 6)
    const after = World.restore(missionOf(plan, { width: 30, height: 24 }), world.save())
    expect(findPath(after.mission, outside, inside).length).toBeGreaterThan(0)
    after.adopt(before)
    expect(findPath(after.mission, outside, inside)).toHaveLength(0)
  })

  it('hides nothing in a fence', () => {
    const fence = { fences: [{ from: [0, 10], to: [30, 10] }], doors: [{ from: [10, 10], to: [11, 10], locked: true }] }
    const { mission } = worldOf({ team: team(10, 14), levels: [fence] })
    expect(findPath(mission, outside, inside)).toHaveLength(0)
    expect(canSee(mission, eyes(outside), eyes(inside))).toBe(true)
  })

  it('makes a mission playable only with a technician, and never lets a patrol through', () => {
    const plan = { levels: [HUT], extraction: { level: 0, shape: { x: 9, y: 5, width: 3, height: 3 } } }
    const teamWith = (specialist: string) => [{ specialist, start: at(2, 2) }, { specialist: 'spy', start: at(2, 4) }] // biome-ignore format: a team
    expect(missionProblems(planOf({ ...plan, team: teamWith('technician') }))).toEqual([])
    expect(missionProblems(planOf({ ...plan, team: teamWith('sapper') }))).toHaveLength(2)
    const guards = [{ kind: 'patroller', patrol: [at(2, 8), at(10, 7)] }]
    expect(missionProblems(planOf({ ...plan, team: teamWith('technician'), guards }))).toHaveLength(2)
  })
})
