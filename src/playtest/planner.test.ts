import { expect, it } from 'vitest'
import { distance } from '../shared/geometry/polygon'
import { missionOf } from '../shared/mission/mission.fixture'
import type { Spot } from '../shared/mission/schema'
import { World } from '../shared/world/world'
import { Forecast } from './forecast'
import { type Phase, planWalk, type Walker } from './planner'

const goal = { level: 0, x: 13, y: 2 }
const reachingWith = () => {
  const tried: Spot[] = []
  const phase: Phase = {
    towards: goal,
    finish: (spot, from) => {
      tried.push(spot)
      return distance(spot, goal) < 0.5 ? from : null
    },
  }
  return { phase, tried }
}
const mission = missionOf({ guards: [{ kind: 'sentry', patrol: [{ level: 0, x: 10, y: 11, facing: 270 }] }] })
const walker: Walker = { level: 0, x: 2, y: 2, crawling: false, uniform: null, carrying: false, ways: {} }

it('takes up a known way without looking for it again', () => {
  const forecast = new Forecast(mission, new World(mission), 1)
  const { phase, tried } = reachingWith()
  const way = planWalk(mission, forecast, walker, 0, [phase])!
  tried.length = 0
  const { spot, crawling, time } = way[4]!
  const rest = planWalk(mission, forecast, { ...walker, ...spot, crawling }, time, [phase])!
  expect(tried).toHaveLength(1)
  expect(rest.map((each) => each.spot)).toEqual(way.slice(4).map((each) => each.spot))
  expect(rest.at(-1)!.time).toBeCloseTo(way.at(-1)!.time)
})

it('forgets the known ways once the guards are foreseen anew', () => {
  const { phase, tried } = reachingWith()
  const search = () => {
    tried.length = 0
    planWalk(mission, new Forecast(mission, new World(mission), 1), walker, 0, [phase])
    return tried.length
  }
  expect(search()).toBe(search())
  expect(tried.length).toBeGreaterThan(1)
})
