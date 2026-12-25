import { describe, expect, it } from 'vitest'
import { missionProblems } from '../shared/mission/check'
import { compile } from '../shared/mission/compile'
import { MISSIONS } from '../shared/mission/missions'
import { TICK_SECONDS } from '../shared/world/rules'
import { replay } from './player'
import { SOLUTIONS, WALKTHROUGHS } from './recorded'
import { rushThrough } from './rush'

// What one person can give without a pause.
const MOST_CLICKS_A_MINUTE = 30
const LEAST_GAP = 0.25
const REPLAY_MS = 30_000

it('ranks the missions one after the other', () => {
  expect(MISSIONS.map(({ rank }) => rank)).toEqual(MISSIONS.map((_, i) => i))
})

describe.each(MISSIONS.map((mission) => [mission.id, mission] as const))('%s', (id, json) => {
  it('can be played', () => {
    expect(missionProblems(json)).toEqual([])
  })

  it(
    'is won by one person, one order at a time',
    () => {
      const clicks = SOLUTIONS.get(id) ?? []
      const world = replay(compile(json), clicks)
      expect(world.outcome).toBe('won')
      expect(world.alarms).toBe(0)
      expect(world.time).toBeLessThanOrEqual(json.par)
      expect((clicks.length / world.time) * 60).toBeLessThan(MOST_CLICKS_A_MINUTE)
      const gaps = clicks.slice(1).map(({ tick }, i) => (tick - clicks[i]!.tick) * TICK_SECONDS)
      expect(Math.min(...gaps)).toBeGreaterThanOrEqual(LEAST_GAP - 1e-9)
    },
    REPLAY_MS,
  )

  it(
    'is not won without looking at the guards',
    () => {
      const world = rushThrough(compile(json), WALKTHROUGHS.get(id) ?? [])
      expect(world.outcome === 'won' && world.alerts === 0).toBe(false)
    },
    REPLAY_MS,
  )
})
