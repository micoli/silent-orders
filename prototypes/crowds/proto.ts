// Throwaway: can the planner cross a watched square under the cover of a crowd, without a "follow" step? See docs/crowds.md.
import { distance } from '../../src/shared/geometry/polygon'
import { missionOf } from '../../src/shared/mission/mission.fixture'
import { NODE_STEP } from '../../src/shared/mission/compile'
import type { Spot } from '../../src/shared/mission/schema'
import { World } from '../../src/shared/world/world'
import { FRAME, Forecast, HORIZON, type Look, type SafeInterval } from '../../src/playtest/forecast'
import { type Phase, planWalk, type Walker, type Waypoint } from '../../src/playtest/planner'

// Close to CARRY_SPEED, so that a "carrying" walker is at the pace of the crowd and never crawls.
const CROWD = { around: 3, reach: 3, speed: 1.6 }

interface Crowd {
  route: [number, number][]
  members: number
  gap: number
}

const placeOn = ({ route }: Crowd, along: number) => {
  const sides = route.map((from, i) => ({ from, to: route[(i + 1) % route.length]! }))
  const lengths = sides.map(({ from, to }) => Math.hypot(to[0] - from[0], to[1] - from[1]))
  const total = lengths.reduce((sum, each) => sum + each, 0)
  let left = ((along % total) + total) % total
  let i = 0
  while (left > lengths[i]!) left -= lengths[i++]!
  const { from, to } = sides[i]!
  const done = left / lengths[i]!
  return { x: from[0] + (to[0] - from[0]) * done, y: from[1] + (to[1] - from[1]) * done }
}

const isCovered = (crowds: Crowd[], spot: { x: number; y: number }, time: number) => {
  let around = 0
  for (const crowd of crowds)
    for (let i = 0; i < crowd.members; i++)
      if (distance(spot, placeOn(crowd, CROWD.speed * time - i * crowd.gap)) <= CROWD.reach) around++
  return around >= CROWD.around
}

const FRAMES = HORIZON / FRAME + 1

// The forecast, where being in a crowd is as good as being unseen.
const withCrowds = (forecast: Forecast, crowds: Crowd[]): Forecast => {
  const known = new Map<string, SafeInterval[]>()
  let ids = 1e6
  const safeAt = (spot: Spot, look: Look, bold = false) => {
    const node = { level: spot.level, x: Math.round(spot.x / NODE_STEP) * NODE_STEP, y: Math.round(spot.y / NODE_STEP) * NODE_STEP }
    const key = `${node.x}/${node.y}/${look.crawling}/${bold}`
    const found = known.get(key)
    if (found) return found
    const unseen = forecast.safeAt(node, look, bold)
    const merged: SafeInterval[] = []
    let from: number | null = null
    for (let i = 0; i <= FRAMES; i++) {
      const time = i * FRAME
      const safe =
        i < FRAMES && (unseen.some((each) => time >= each.from && time <= each.to) || (!look.crawling && isCovered(crowds, node, time)))
      if (safe && from === null) from = time
      if (safe || from === null) continue
      merged.push({ id: ++ids, from, to: i === FRAMES ? Number.POSITIVE_INFINITY : (i - 1) * FRAME })
      from = null
    }
    known.set(key, merged)
    return merged
  }
  return Object.assign(Object.create(forecast), { safeAt }) as Forecast
}

const SIZE = { width: 24, height: 16 }
const sentry = (x: number, y: number, facing: number) => ({ kind: 'sentry', patrol: [{ level: 0, x, y, facing }] })
const mission = missionOf(
  {
    extraction: { level: 0, shape: { x: 21, y: 7, width: 2, height: 2 } },
    guards: [sentry(10, 0.5, 90), sentry(10, 15.5, 270), sentry(15, 0.5, 90), sentry(15, 15.5, 270)],
  },
  SIZE,
)
const start = { level: 0, x: 2, y: 8 }
const goal = { level: 0, x: 22, y: 8 }
const walker: Walker = { ...start, crawling: false, uniform: null, carrying: true, ways: {} }

const loop = (left: number, right: number, members: number, y = 7.5): Crowd => ({
  route: [[left, y], [right, y], [right, y + 1], [left, y + 1]], // biome-ignore format: a flat loop
  members,
  gap: 1.2,
})

const SCENARIOS: Record<string, Crowd[]> = {
  'no crowd': [],
  'one crowd, all the way': [loop(2, 22, 8)],
  'two crowds, to change at the centre': [loop(3, 13.5, 8), loop(11.5, 22, 8)],
  'two crowds, sparse': [loop(3, 13.5, 4), loop(11.5, 22, 4)],
  'two crowds, apart': [loop(3, 11, 8), loop(14, 22, 8)],
}

// Time spent along the way neither covered nor unseen, sampled every tick.
const exposedSeconds = (forecast: Forecast, crowds: Crowd[], way: Waypoint[]) => {
  let exposed = 0
  for (let i = 1; i < way.length; i++) {
    const [from, to] = [way[i - 1]!, way[i]!]
    const walking = distance(from.spot, to.spot) / CROWD.speed
    for (let time = from.time; time < to.time; time += 0.05) {
      const done = walking ? Math.max(0, 1 - (to.time - time) / walking) : 0
      const spot = { level: 0, x: from.spot.x + (to.spot.x - from.spot.x) * done, y: from.spot.y + (to.spot.y - from.spot.y) * done }
      if (!isCovered(crowds, spot, time) && !forecast.isSafe(spot, { crawling: false, uniform: null }, time, true)) exposed += 0.05
    }
  }
  return exposed
}

export const main = () => {
  const forecast = new Forecast(mission, new World(mission), 1)
  for (const [name, crowds] of Object.entries(SCENARIOS)) {
    let tried = 0
    const phase: Phase = {
      towards: goal,
      finish: (spot, from) => {
        tried++
        return distance(spot, goal) < 0.5 ? from : null
      },
    }
    const covered = withCrowds(forecast, crowds)
    const began = performance.now()
    // Every phase of the loops against the departure, so that a lucky start proves nothing.
    const starts = Array.from({ length: 12 }, (_, i) => i * 2.5)
    const ways = starts.flatMap((time) => {
      const way = planWalk(mission, covered, walker, time, [phase])
      return way ? [{ lasted: way.at(-1)!.time - time, exposed: exposedSeconds(forecast, crowds, way) }] : []
    })
    const spent = Math.round(performance.now() - began)
    const span = (values: number[]) => `${Math.min(...values).toFixed(1)}–${Math.max(...values).toFixed(1)} s`
    const result = ways.length
      ? `${ways.length}/${starts.length} starts, takes ${span(ways.map((w) => w.lasted))}, exposed ${span(ways.map((w) => w.exposed))}`
      : 'no way'
    console.log(`${name}: ${result} (${tried} states, ${spent} ms)`)
  }
}
