import { describe, expect, it } from 'vitest'
import { missionProblems } from '../mission/check'
import { wallUnder } from '../mission/compile'
import { planOf } from '../mission/mission.fixture'
import { findPath } from '../space/path'
import { canSee } from '../space/sight'
import { World } from './world'
import { at, run, worldOf } from './world.fixture'

const target = at(15, 10, { model: 'cracked-wall', turn: 1 })
const opens = { from: [15, 8.5], to: [15, 11.5] }
const wall = (more = {}) => ({
  team: [
    { specialist: 'sapper', start: at(14, 10) },
    { specialist: 'spy', start: at(2, 22) },
  ],
  levels: [{ walls: [{ from: [15, 0], to: [15, 24] }] }],
  objectives: [{ kind: 'destroy', name: { fr: 'Mur', en: 'Wall' }, target, opens, ...more }],
})
const [west, east] = [at(12, 10), at(18, 10)]
const sees = ({ mission }: World) => canSee(mission, { ...west, z: 1.5 }, { ...east, z: 1.2 })

const blown = () => {
  const world = worldOf(wall())
  expect(world.order('sapper', { do: 'charge', target: { objective: 0 } })).toBe(true)
  run(world, 10, () => world.charges.length > 0)
  world.walkTo('sapper', at(6, 10))
  run(world, 25, () => world.done[0]!)
  return world
}

describe('a charge on a wall', () => {
  it('leaves it shut until it goes off', () => {
    const world = worldOf(wall())
    expect(findPath(world.mission, west, east)).toEqual([])
    expect(sees(world)).toBe(false)
  })

  it('opens it to people and to sight', () => {
    const world = blown()
    expect(findPath(world.mission, west, east).length).toBeGreaterThan(0)
    expect(sees(world)).toBe(true)
  })

  it('leaves the rest of the wall', () => {
    const { mission } = blown()
    expect(canSee(mission, { ...at(12, 16), z: 1.5 }, { ...at(18, 16), z: 1.2 })).toBe(false)
  })

  it('is still open once saved and restored, and shut again in an earlier save', () => {
    const before = worldOf(wall())
    const world = blown()
    const restored = World.restore(before.mission, world.save())
    expect(findPath(restored.mission, west, east).length).toBeGreaterThan(0)
    restored.adopt(before.save())
    expect(findPath(restored.mission, west, east)).toEqual([])
  })

  it('does not open a target that says nothing of it', () => {
    const world = worldOf(wall({ opens: undefined }))
    world.order('sapper', { do: 'charge', target: { objective: 0 } })
    run(world, 30, () => world.done[0]!)
    expect(findPath(world.mission, west, east)).toEqual([])
  })
})

describe('the check of a wall to open', () => {
  const size = { width: 30, height: 24 }
  const problems = (more = {}, start = 14) => {
    const plan = wall(more)
    plan.team[0]!.start = at(start, 10)
    return missionProblems(planOf({ ...plan, extraction: { level: 0, shape: { x: 25, y: 18, width: 3, height: 3 } } }, size))
  }

  it('accepts a mission only won through the breach', () => {
    expect(problems()).toEqual([])
  })

  it('refuses an opening along no wall, or away from its target', () => {
    expect(problems({ opens: { from: [16, 8], to: [16, 11] } })[0]).toContain('runs along no wall')
    expect(problems({ opens: { from: [15, 14], to: [15, 17] } })[0]).toContain('not under its target')
  })

  it('finds the wall under a target', () => {
    expect(wallUnder(target as never)).toEqual(opens)
  })
})
