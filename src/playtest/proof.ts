import { describe, expect, it } from 'vitest'
import { missionProblems } from '../shared/mission/check'
import { compile, type Mission } from '../shared/mission/compile'
import { MISSIONS } from '../shared/mission/missions'
import { TICK_SECONDS } from '../shared/world/rules'
import { World } from '../shared/world/world'
import { replay } from './player'
import { SOLUTIONS, WALKTHROUGHS } from './recorded'
import { rushThrough } from './rush'

// What one person can give without a pause.
const MOST_CLICKS_A_MINUTE = 30
const LEAST_GAP = 0.25
const REPLAY_MS = 30_000
const STUDY_SECONDS = 300

const PARTS = 8

// Split among several files, which the tests run at the same time.
export const proveMissions = (part: number) =>
  describe.each(MISSIONS.filter((_, i) => i % PARTS === part).map((mission) => [mission.id, mission] as const))('%s', (id, json) => {
    let compiled: Mission | undefined
    const mission = () => (compiled ??= compile(json))

    it('can be played', () => expect(missionProblems(json)).toEqual([]), REPLAY_MS)

    it(
      'leaves all the time to study the map before the first order',
      () => {
        const world = new World(mission())
        for (let i = 0; i < STUDY_SECONDS / TICK_SECONDS; i++) world.step(TICK_SECONDS)
        expect(world.guards.every(({ detection, state }) => detection === 0 && state === 'calm')).toBe(true)
      },
      REPLAY_MS,
    )

    it(
      'is won by one person, one order at a time',
      () => {
        const clicks = SOLUTIONS.get(id) ?? []
        const world = replay(mission(), clicks)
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
        const world = rushThrough(mission(), WALKTHROUGHS.get(id) ?? [])
        expect(world.outcome === 'won' && world.alerts === 0).toBe(false)
      },
      REPLAY_MS,
    )
  })
