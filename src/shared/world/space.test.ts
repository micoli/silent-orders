import { describe, expect, it } from 'vitest'
import { missionProblems } from '../mission/check'
import { isInSpace } from '../mission/compile'
import { planOf } from '../mission/mission.fixture'
import { findPath } from '../space/path'
import { closestSeen } from './guardMind'
import { AIR, TICK_SECONDS } from './rules'
import { waysOf } from './specialist'
import type { World } from './world'
import { at, run, sentry, worldOf } from './world.fixture'

const AIRLESS = { era: '2350', faction: 'tharsis', airless: true }

const space = { kind: 'space', shape: { x: 2, y: 2, width: 6, height: 10 } }
const post = { name: 'post', shape: { x: 8, y: 4, width: 6, height: 6 } }
const airlock = { kind: 'airlock', from: at(7, 7), to: at(9, 7) }

// Open space on the left of a room, and an airlock between them.
const yard = { ...AIRLESS, levels: [{ rooms: [post], surfaces: [space] }], links: [airlock] }

const team = [
  { specialist: 'diver', start: at(10, 8) },
  { specialist: 'infiltrator', start: at(12, 8) },
]

const yardWorld = (more: object = {}) => worldOf({ ...yard, team, ...more })

const goOut = (world: World) => {
  world.walkTo('diver', at(4, 7))
  run(world, 10)
  return world.specialists[0]!
}

describe('open space', () => {
  it('is reached through an airlock by the diver only', () => {
    const world = yardWorld()
    const diver = goOut(world)
    expect(diver).toMatchObject({ x: 4, y: 7, wet: true })
    expect(isInSpace(world.mission, diver)).toBe(true)
    expect(findPath(world.mission, at(12, 8), at(4, 7))).toEqual([])
    expect(findPath(world.mission, at(12, 8), at(4, 7), waysOf({ kind: 'infiltrator', carrying: null }))).toEqual([])
    expect(world.walkTo('infiltrator', at(4, 7))).toBeNull()
  })

  it('spends the air supply at half the rate, and the breath only with thrusters off', () => {
    const world = yardWorld()
    const diver = goOut(world)
    const supply = diver.supply
    run(world, 10)
    expect(supply - diver.supply).toBeCloseTo(5)
    expect(diver.air).toBe(AIR.seconds)
    world.toggleCrawl('diver')
    run(world, 10)
    expect(diver.air).toBeCloseTo(AIR.seconds - 10)
    expect(supply - diver.supply).toBeCloseTo(10)
    run(world, 6)
    expect(diver.crawling).toBe(false)
  })

  it('hides a diver with thrusters off from a guard', () => {
    const levels = [{ surfaces: [space] }]
    const world = worldOf({
      ...yard,
      levels,
      links: [],
      team: [{ specialist: 'diver', start: at(5, 7) }, team[1]!],
      guards: [sentry(11, 7, 180)],
    })
    const guard = world.guards[0]!
    world.step(TICK_SECONDS)
    expect(closestSeen(world, guard, 0)).not.toBeNull()
    world.toggleCrawl('diver')
    world.step(TICK_SECONDS)
    expect(closestSeen(world, guard, 0)).toBeNull()
  })

  it('takes a guard who stands at its edge', () => {
    const levels = [{ surfaces: [space] }]
    const diver = { specialist: 'diver', start: at(4, 7) }
    const world = worldOf({ ...yard, levels, links: [], team: [diver, { ...team[1]!, start: at(20, 20) }], guards: [sentry(9, 7, 0)] })
    world.step(TICK_SECONDS)
    expect(world.order('diver', { do: 'drown', target: { guard: 0 } })).toBe(true)
    run(world, 8, () => !world.guards.length)
    expect(world.guards).toEqual([])
    expect(world.specialists[0]!.wet).toBe(true)
  })
})

describe('the check', () => {
  const small = { era: '2350', faction: 'tharsis', airless: true, team: undefined }
  const strip = { kind: 'space', shape: { x: 4, y: 1, width: 3, height: 3 } }
  const problems = (more: object) => missionProblems(planOf({ ...more }))
  const refused = 'Only an airless mission of 2350 has open space'

  it('accepts an airlock onto open space', () => {
    const levels = [{ rooms: [post], surfaces: [space] }]
    const plan = planOf({ ...yard, levels, team }, { width: 18, height: 14 })
    expect(missionProblems({ ...plan, extraction: { level: 0, shape: { x: 10, y: 5, width: 3, height: 3 } } })).toEqual([])
  })

  it('refuses open space outside an airless mission of 2350', () => {
    const levels = [{ surfaces: [strip] }]
    expect(problems({ levels })).toEqual([refused])
    expect(problems({ ...small, team: team.map((who) => ({ ...who, start: at(2, 8) })), airless: false, levels })).toEqual([refused])
  })

  it('refuses it as a ground, as a floor, or in a room', () => {
    const only = 'Open space is only painted as a surface, neither as the ground nor as the floor of a room'
    const who = {
      team: [
        { specialist: 'diver', start: at(2, 2) },
        { specialist: 'spy', start: at(2, 4) },
      ],
    }
    expect(problems({ ...AIRLESS, ...who, ground: 'space' })).toContain(only)
    expect(problems({ ...AIRLESS, ...who, levels: [{ rooms: [{ ...post, floor: 'space' }] }] })).toContain(only)
    const levels = [{ rooms: [post], surfaces: [{ kind: 'space', shape: { x: 6, y: 5, width: 5, height: 3 } }] }]
    expect(problems({ ...AIRLESS, ...who, levels })).toContain('Open space of level 0 reaches into a room')
  })
})
