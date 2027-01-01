import { describe, expect, it } from 'vitest'
import { missionOf } from '../shared/mission/mission.fixture'
import { playThrough, STEADY } from './player'

const at = (x: number, y: number) => ({ level: 0, x, y })
const name = { fr: 'Ambassadeur', en: 'Ambassador' }

const mission = missionOf(
  {
    wards: [{ name, look: 'ambassador', tied: true, members: [at(20, 6), at(21, 6)] }],
    objectives: [{ kind: 'escort', name, group: 0, level: 0, shape: { x: 2, y: 14, width: 6, height: 6 } }],
    guards: [{ kind: 'sentry', patrol: [{ ...at(14, 18), facing: 90 }] }],
    extraction: { level: 0, shape: { x: 24, y: 18, width: 5, height: 4 } },
  },
  { width: 30, height: 24 },
)

describe('the simulated player', () => {
  it('takes wards in charge, brings them to their zone and leaves', () => {
    const { world, failure } = playThrough(
      mission,
      [
        { who: 'infiltrator', escort: 0 },
        { who: 'infiltrator', go: [5, 17] },
      ],
      STEADY,
    )
    expect(failure).toBeNull()
    expect(world.wards.every(({ safe }) => safe)).toBe(true)
  })

  it('leads wards through a passing zone before leaving them safe', () => {
    const stop = { kind: 'escort' as const, name, group: 0, level: 0, shape: { x: 22, y: 2, width: 6, height: 6 }, passing: true }
    const { world, failure } = playThrough(
      { ...mission, objectives: [...mission.objectives, { ...stop, optional: false }] },
      [
        { who: 'infiltrator', escort: 0 },
        { who: 'infiltrator', go: [25, 5] },
        { who: 'infiltrator', go: [5, 17] },
      ],
      STEADY,
    )
    expect(failure).toBeNull()
    expect(world.done.every(Boolean)).toBe(true)
  })
})
