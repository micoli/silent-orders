import { distance } from '../shared/geometry/polygon'
import { type Mission, NODE_STEP } from '../shared/mission/compile'
import type { Spot } from '../shared/mission/schema'
import { type WatchName, watchersOf } from '../shared/mission/watch'
import { CRAWL_SPEED, REFILL_SECONDS } from '../shared/world/rules'
import { waysOf } from '../shared/world/specialist'
import { World } from '../shared/world/world'
import { floorAir, secondsToAir } from './air'
import { Forecast, HORIZON, type Look } from './forecast'
import { type Failure, REST, STEADY } from './player'
import { goalsOf, wayBetween } from './routes'
import type { Step, Walkthrough } from './walkthrough'

// Who watches, and for how much of the time, from 0 to 1.
export interface Watcher {
  watch: WatchName
  share: number
}

// A part of the most direct way that is watched most of the time.
export interface Barrage {
  from: Spot
  to: Spot
  // Seconds it takes to crawl through.
  crossing: number
  // The longest time nobody looks at its worst spot, in seconds.
  opening: number
  watchers: Watcher[]
}

export interface Diagnosis extends Failure {
  order: Step | null
  // The quietest place to do it, null when there is none.
  goal: Spot | null
  // Cells left to walk, null when no way leads there.
  left: number | null
  // Seconds nobody must look at the goal, and the longest time nobody does.
  needed: number
  opening: number
  watchers: Watcher[]
  barrages: Barrage[]
  // How watched the way and the goal are, to compare two versions of a mission: 0 when nobody ever looks.
  exposure: number
  // Who sees where the ward was killed.
  wardWatchers?: Watcher[]
  // Said of a game lost for air: the seconds they had left, those a careful player keeps, and those of vacuum between them and air.
  lack?: { left: number; least: number; back: number }
}

const WATCHED = 0.5
const MOST_BARRAGES = 3
const MOST_GOALS = 60

const secondsFor = (step: Step | undefined): number => {
  if (!step || 'go' in step || 'hide' in step) return REST
  if ('stun' in step || 'knife' in step || 'drown' in step) return 0
  if ('refill' in step) return REFILL_SECONDS + STEADY.caution
  return ('charge' in step || 'breach' in step || 'cut' in step || 'disable' in step || 'hack' in step ? 4 : 1.5) + STEADY.caution
}

const longestOf = (forecast: Forecast, spot: Spot, look: Look): number =>
  Math.max(0, ...forecast.safeAt(spot, look).map(({ from, to }) => Math.min(to, HORIZON) - from))

const round = (value: number) => Math.round(value * 100) / 100
const tidied = ({ level, x, y }: Spot): Spot => ({ level, x: round(x), y: round(y) })

// Why a game was lost, told from the calm patrols: what stood between a specialist and what they were after.
export const diagnose = (mission: Mission, steps: Walkthrough, failure: Failure): Diagnosis => {
  const { reason, step, who, at } = failure
  const forecast = new Forecast(mission, new World(mission), STEADY.caution)
  const look: Look = { crawling: true, uniform: null }
  const names = watchersOf(mission)
  const watching = (spots: Spot[]): Watcher[] => {
    const shares = new Map<WatchName, number>()
    for (const spot of spots)
      for (const [id, share] of forecast.watchersAt(spot, look)) shares.set(names[id]!, (shares.get(names[id]!) ?? 0) + share)
    return [...shares]
      .map(([watch, share]) => ({ watch, share: round(Math.min(1, share / spots.length)) }))
      .filter(({ share }) => share > 0)
      .sort((a, b) => b.share - a.share)
  }
  const watchedShare = (spot: Spot) => {
    const quiet = forecast.safeAt(spot, look).reduce((sum, { from, to }) => sum + Math.min(to, HORIZON) - from, 0)
    return Math.min(1, Math.max(0, 1 - quiet / HORIZON))
  }

  const goals = goalsOf(mission, steps[step])
    .toSorted((a, b) => distance(a, at) - distance(b, at))
    .slice(0, MOST_GOALS)
    .map((spot) => ({ spot, opening: longestOf(forecast, spot, look) }))
    .sort((a, b) => b.opening - a.opening)
  const ways = goals.slice(0, 5).map(({ spot }) => wayBetween(mission, at, spot, waysOf({ kind: who, carrying: null })))
  const chosen = Math.max(0, ways.findIndex((way) => way.length)) // biome-ignore format: a search
  const goal = goals[chosen]
  const way = ways[chosen] ?? []

  const shares = way.map(watchedShare)
  const stretches: Spot[][] = []
  way.forEach((spot, i) => {
    if (shares[i]! < WATCHED) return
    if (i && shares[i - 1]! >= WATCHED) stretches.at(-1)!.push(spot)
    else stretches.push([spot])
  })
  const barrages = stretches
    .toSorted((a, b) => b.length - a.length)
    .slice(0, MOST_BARRAGES)
    .map((spots) => ({
      from: tidied(spots[0]!),
      to: tidied(spots.at(-1)!),
      crossing: round((spots.length * NODE_STEP) / CRAWL_SPEED),
      opening: round(Math.min(...spots.map((spot) => longestOf(forecast, spot, look)))),
      watchers: watching(spots),
    }))
  const needed = secondsFor(steps[step])
  const missing = goal ? Math.max(0, needed - goal.opening) / Math.max(1, needed) : 1
  const isForAir = !!mission.airRooms && /short of air|enough air/.test(reason)
  const lack = isForAir && {
    left: round(failure.air ?? 0),
    least: round(floorAir(mission)),
    back: round(secondsToAir(mission, at, waysOf({ kind: who, carrying: null }))),
  }
  return {
    ...failure,
    ...(lack && { lack }),
    ...(failure.ward && { ward: { ...failure.ward, at: tidied(failure.ward.at) }, wardWatchers: watching([failure.ward.at]) }),
    at: tidied(at),
    order: steps[step] ?? null,
    goal: goal ? tidied(goal.spot) : null,
    left: way.length ? round(way.length * NODE_STEP) : null,
    needed,
    opening: round(goal?.opening ?? 0),
    watchers: goal ? watching([goal.spot]) : [],
    barrages,
    exposure: round(shares.reduce((sum, share) => sum + share, 0) * NODE_STEP + missing * 10),
  }
}

const place = ({ level, x, y }: Spot) => `${x}, ${y}${level ? ` of level ${level}` : ''}`
const named = (watchers: Watcher[]) => watchers.map(({ watch, share }) => `${watch} (${Math.round(share * 100)}%)`).join(', ') || 'nobody'

// One conclusion a line. Guards, vehicles, cameras and drones are numbered from 0, as in the definition.
export const explain = (diagnosis: Diagnosis): string[] => {
  const { reason, step, order, who, at, goal, left, needed, opening, watchers, barrages } = diagnosis
  const what = order ? `step ${step} ${JSON.stringify(order)}` : 'the extraction'
  const lines = [`${what}: the ${who} at ${place(at)}, ${reason}`]
  const { lack, ward } = diagnosis
  if (ward)
    lines.push(`ward ${ward.id} of group ${ward.group} was killed at ${place(ward.at)}, watched by ${named(diagnosis.wardWatchers ?? [])}`)
  if (lack)
    lines.push(
      `lost for air: ${lack.left} s left where ${lack.least} s are kept, ${lack.back} s of vacuum from air: add a station or bring it closer`,
    )
  if (!goal) return [...lines, 'there is no free place to do it']
  if (left === null) return [...lines, `no way leads to ${place(goal)}`]
  lines.push(`${left} cells left to ${place(goal)}`)
  if (opening < needed) lines.push(`nobody must look there for ${needed} s, the longest time is ${opening} s: ${named(watchers)}`)
  for (const each of barrages)
    lines.push(
      `from ${place(each.from)} to ${place(each.to)}: ${each.crossing} s to crawl through, at worst ${each.opening} s unwatched: ${named(each.watchers)}`,
    )
  if (opening >= needed && !barrages.length)
    lines.push('nothing on the direct way is watched most of the time: look at places to hide on it')
  return lines
}
