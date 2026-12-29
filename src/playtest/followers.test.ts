import { describe, expect, it } from 'vitest'
import { distance } from '../shared/geometry/polygon'
import { missionOf } from '../shared/mission/mission.fixture'
import type { Spot } from '../shared/mission/schema'
import { diagnose, explain } from './diagnosis'
import type { Forecast, SafeInterval } from './forecast'
import { planWalk } from './planner'

const ALWAYS = Number.POSITIVE_INFINITY
// A strip watched from 4 s to 40 s, and further on a place nobody can enter before 10 s.
const isStrip = ({ x }: Spot) => x >= 4.5 && x <= 5.5
const windowsOf = (spot: Spot) => (isStrip(spot) ? [[0, 4], [40, ALWAYS]] : spot.x >= 6.5 ? [[10, ALWAYS]] : [[0, ALWAYS]]) // biome-ignore format: a table
const forecast = {
  safeAt: (spot: Spot): SafeInterval[] =>
    windowsOf(spot).map(([from, to], i) => ({ id: 1 + i + 2 * (spot.x * 2 + spot.y * 200), from: from!, to: to! })),
} as unknown as Forecast

describe('the way of someone with a ward', () => {
  it('does not stop where the one behind would stand in sight', () => {
    const goal = { level: 0, x: 10, y: 6 }
    const walker = {
      level: 0,
      x: 3,
      y: 6,
      crawling: false,
      uniform: null,
      carrying: false,
      ways: {},
      followers: [{ level: 0, x: 2, y: 6 }],
    }
    const way = planWalk(missionOf(), forecast, walker, 0, [
      { towards: goal, finish: (spot, from) => (distance(spot, goal) < 0.5 ? from : null) },
    ])!
    const stops = way.flatMap((here, i) => {
      const next = way[i + 1]
      if (!next || next.time - here.time < 2) return []
      const behind = way.slice(0, i).findLast(({ spot }) => distance(spot, here.spot) >= 1)!
      return [{ behind: behind.spot, from: here.time, to: next.time }]
    })
    expect(way.length).toBeGreaterThan(1)
    expect(stops.filter(({ behind, to }) => isStrip(behind) && to > 4)).toEqual([])
  })
})

describe('the diagnosis of a game lost with a ward', () => {
  it('says which ward was killed and where', () => {
    const mission = missionOf()
    const ward = { id: 1, group: 0, at: { level: 0, x: 4, y: 6 } }
    const lost = diagnose(mission, [], { reason: 'lost', step: 0, who: 'spy', at: { level: 0, x: 2, y: 4 }, ward })
    expect(explain(lost)).toContain('ward 1 of group 0 was killed at 4, 6, watched by nobody')
  })
})
