import { describe, expect, it } from 'vitest'
import { missionProblems } from '../shared/mission/check'
import { compile } from '../shared/mission/compile'
import { VARIANTS } from '../shared/mission/missions'
import { replay } from './player'
import { SOLUTIONS } from './recorded'

describe.each(VARIANTS.map((mission) => [mission.id, mission] as const))('%s', (id, json) => {
  it('can be played', () => expect(missionProblems(json)).toEqual([]), 30_000)

  it('is won with every event fired', () => {
    const world = replay(compile(json), SOLUTIONS.get(id) ?? [])
    expect(world.outcome).toBe('won')
    expect(world.alarms).toBe(0)
    expect(world.events.every(({ fired }) => fired)).toBe(true)
  }, 30_000)
})
