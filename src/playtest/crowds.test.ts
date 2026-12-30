import { describe, expect, it } from 'vitest'
import { missionOf } from '../shared/mission/mission.fixture'
import { at, sentry } from '../shared/world/world.fixture'
import { playThrough, replay, STEADY } from './player'

const SIZE = { width: 26, height: 16 }
const loop = { route: [at(2, 7.5), at(21, 7.5), at(21, 8.5), at(2, 8.5)], members: 10, gap: 1.2 }

// Two specialists to take across a square watched from above and below.
const square = (crowds: object[]) =>
  missionOf(
    {
      crowds,
      // A lane fenced on both sides, watched all along from behind the fences.
      levels: [
        {
          fences: [
            ...[3.5, 12.5].map((y) => ({ from: [5, y], to: [19, y] })),
            ...[5, 19].flatMap((x) => [
              { from: [x, 0], to: [x, 3.5] },
              { from: [x, 12.5], to: [x, 16] },
            ]),
          ],
        },
      ],
      guards: [7, 9, 11, 13, 15, 17].flatMap((x) => [sentry(x, 2.5, 90), sentry(x, 13.5, 270)]),
      extraction: { level: 0, shape: { x: 22, y: 6, width: 3, height: 3 } },
      team: [
        { specialist: 'infiltrator', start: at(2, 7) },
        { specialist: 'spy', start: at(2, 9) },
      ],
    },
    SIZE,
  )

describe('the simulated player among passers-by', () => {
  it('cannot cross a watched square without them', () => {
    const { world } = playThrough(square([]), [{ who: 'spy', go: [22, 7] }], STEADY)
    expect(world.outcome).toBe('playing')
  })

  it('crosses it along with a crowd, unnoticed, and its game replays', () => {
    const mission = square([loop])
    const { world, clicks, failure } = playThrough(mission, [{ who: 'spy', go: [22, 7] }], STEADY)
    expect(failure).toBeNull()
    expect(world.alerts).toBe(0)
    expect(replay(mission, clicks).outcome).toBe('won')
  })
})
