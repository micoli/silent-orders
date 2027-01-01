import { describe, expect, it } from 'vitest'
import { missionProblems } from '../shared/mission/check'
import { compile } from '../shared/mission/compile'
import { isDeadline } from '../shared/mission/events'
import { VARIANTS } from '../shared/mission/missions'
import { replay } from './player'
import { SOLUTIONS } from './recorded'

const PARTS = 8

// Split among several files, which the tests run at the same time.
export const proveVariants = (part: number) =>
  describe.each(VARIANTS.filter((_, i) => i % PARTS === part).map((mission) => [mission.id, mission] as const))('%s', (id, json) => {
    it('can be played', () => expect(missionProblems(json)).toEqual([]), 30_000)

    it('is won with every event fired', () => {
      const world = replay(compile(json), SOLUTIONS.get(id) ?? [])
      expect(world.outcome).toBe('won')
      expect(world.alarms).toBe(0)
      expect(world.events.every(({ fired }, i) => fired || isDeadline(world.mission.events[i]!))).toBe(true)
    }, 30_000)
  })
