import { describe, expect, it } from 'vitest'
import { distance } from '../geometry/polygon'
import { World } from '../world/world'
import { missionProblems } from './check'
import { compile } from './compile'
import { extrasFor, withExtra } from './extra'
import { planOf } from './mission.fixture'
import { MISSIONS } from './missions'

describe('the extra specialist', () => {
  it('is one the mission does not call for', () => {
    const json = planOf()
    expect(extrasFor(json)).toEqual(['marksman', 'sapper', 'diver', 'technician'])
    expect(withExtra(json, 'spy')).toBe(json)
    expect(withExtra(json, null)).toBe(json)
  })

  it('starts beside a teammate, on the same side of the walls', () => {
    const levels = [{ walls: [{ from: [3, 0], to: [3, 12] }] }]
    const { team } = withExtra(planOf({ levels }), 'sapper')
    const { specialist, start } = team[2]!
    expect(specialist).toBe('sapper')
    expect(start.x).toBeLessThan(3)
    expect(Math.min(...team.slice(0, 2).map((mate) => distance(mate.start, start)))).toBe(1)
  })

  it('obeys orders and has to be extracted too', () => {
    const world = new World(compile(withExtra(planOf(), 'sapper')))
    for (const kind of ['infiltrator', 'spy'] as const) world.walkTo(kind, { level: 0, x: 13, y: 9 })
    for (let i = 0; i < 400; i++) world.step(0.05)
    expect(world.outcome).toBe('playing')
    world.walkTo('sapper', { level: 0, x: 13, y: 10 })
    for (let i = 0; i < 400; i++) world.step(0.05)
    expect(world.outcome).toBe('won')
  })

  // Some missions call for everyone.
  const roomy = MISSIONS.filter((json) => extrasFor(json).length)

  it.each(roomy.map((json) => [json.id, json] as const))(
    'fits in %s',
    (_, json) => {
      const extra = extrasFor(json).at(-1)!
      const joined = withExtra(json, extra)
      const { start } = joined.team.at(-1)!
      expect(json.team.every((mate) => mate.start.level !== start.level || distance(mate.start, start) >= 1)).toBe(true)
      expect(missionProblems(joined)).toEqual([])
      // The largest missions take seconds to check on a shared runner.
    },
    30_000,
  )
})
