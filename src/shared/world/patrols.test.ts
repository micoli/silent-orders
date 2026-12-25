import { describe, expect, it } from 'vitest'
import { missionOf } from '../mission/mission.fixture'
import { HEAT_CELL, patrolFrames, watchedShare } from './patrols'

describe('a patrol simulation', () => {
  const mission = missionOf({
    guards: [
      { kind: 'patroller', patrol: [{ level: 0, x: 3, y: 6 }, { level: 0, x: 9, y: 6 }] }, // biome-ignore format: stops
      { kind: 'sentry', patrol: [{ level: 0, x: 13, y: 2, facing: 0 }] },
    ],
  })
  const frames = patrolFrames(mission, 20, 0.25)

  it('goes on with nobody to look for', () => {
    expect(frames).toHaveLength(81)
    expect(new Set(frames.map(({ guards }) => Math.round(guards[0]!.x))).size).toBeGreaterThan(5)
  })

  it('tells the places always watched from those never watched', () => {
    const heat = watchedShare(mission, frames, 0)
    const at = (x: number, y: number) => heat[Math.floor(y / HEAT_CELL) * (mission.width / HEAT_CELL) + Math.floor(x / HEAT_CELL)]!
    expect(at(14.5, 2)).toBeCloseTo(1)
    expect(at(1, 1)).toBe(0)
    expect(at(6, 6)).toBeGreaterThan(0.3)
    expect(at(6, 6)).toBeLessThan(1)
  })
})
