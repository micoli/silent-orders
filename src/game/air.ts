import { distance } from '../shared/geometry/polygon'
import { isInVacuum, type Mission } from '../shared/mission/compile'
import type { Spot } from '../shared/mission/schema'
import { findPath, isInWater, type Leg, nearestFree } from '../shared/space/path'
import { LOW_AIR, VACUUM } from '../shared/world/rules'
import { paceOf, type Specialist, waysOf } from '../shared/world/specialist'

export type AirState = 'ok' | 'low' | 'out'

export const airStateOf = (share: number): AirState => (share <= 0 ? 'out' : share <= LOW_AIR ? 'low' : 'ok')

// Hidden when the supply is full and there is air around.
export const isAirShown = (share: number, outside: boolean): boolean => outside || share < 1

export type Walker = Pick<Specialist, 'kind' | 'crawling' | 'running' | 'carrying'>

// Running stands up whoever was crawling.
export const walkerOf = ({ kind, crawling, carrying }: Omit<Walker, 'running'>, running: boolean): Walker => {
  const runs = running && carrying === null
  return { kind, carrying, running: runs, crawling: crawling && !runs }
}

const SAMPLE = 0.25

// The seconds of supply a way costs, going by the rules of `World`: nothing inside, nor in an airlock.
export const airSpent = (mission: Mission, from: Spot, legs: Leg[], walker: Walker): number => {
  if (!mission.airRooms) return 0
  let seconds = 0
  let at = from
  for (const { to, link } of legs) {
    const start = link?.from ?? at
    at = to
    if (link?.kind === 'airlock') continue
    const length = distance(start, to)
    const pieces = Math.max(1, Math.ceil(length / SAMPLE))
    for (let i = 0; i < pieces; i++) {
      const t = (i + 0.5) / pieces
      const point = { level: start.level, x: start.x + (to.x - start.x) * t, y: start.y + (to.y - start.y) * t }
      if (!isInVacuum(mission, point)) continue
      const wet = walker.kind === 'diver' && !link && isInWater(mission, point)
      seconds += (link ? link.seconds : length / paceOf({ ...walker, wet })) / pieces
    }
  }
  return seconds * (walker.running ? VACUUM.running : 1) * (walker.kind === 'diver' ? VACUUM.diver : 1)
}

// `short` when the air left does not allow it, `low` when it leaves them in the warning.
export interface AirCost {
  percent: number
  tone: 'plain' | 'low' | 'short'
}

// Null when it costs nothing.
export const airCostOf = (mission: Mission, seconds: number, left: number): AirCost | null => {
  const percent = Math.ceil((seconds / mission.airSupply) * 100 - 1e-6)
  if (percent <= 0) return null
  if (seconds > left) return { percent, tone: 'short' }
  return { percent, tone: left - seconds <= LOW_AIR * mission.airSupply ? 'low' : 'plain' }
}

// The way a specialist would take, as the rules would find it.
export const legsTo = (mission: Mission, who: Pick<Specialist, 'kind' | 'carrying'>, from: Spot, to: Spot): Leg[] => {
  const ways = waysOf(who)
  const goal = nearestFree(mission, to, ways)
  return goal ? findPath(mission, from, goal, ways) : []
}
