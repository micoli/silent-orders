import { describe, expect, it } from 'vitest'
import { compile } from '../shared/mission/compile'
import { MISSIONS } from '../shared/mission/missions'
import { wildlandOf } from './surroundings'

describe('the land around a map', () => {
  it.each(MISSIONS.map((mission) => [mission.id, mission] as const))('grows only outside the map of %s', (_, json) => {
    const mission = compile(json)
    for (const { x, y } of wildlandOf(mission)) {
      expect(x < 0 || y < 0 || x > mission.width || y > mission.height).toBe(true)
    }
  })

  it('is the same for every player', () => {
    const [first, second] = [compile(MISSIONS[1]!), compile(MISSIONS[1]!)]
    expect(wildlandOf(first).length).toBeGreaterThan(0)
    expect(wildlandOf(first)).toEqual(wildlandOf(second))
  })
})
