import { angleTo } from '../geometry/angle'
import { distance, insidePolygon, type Point } from '../geometry/polygon'
import { lerp, meetingAt, type Segment } from '../geometry/segment'
import type { Mission } from '../mission/compile'
import type { CrowdJson, Spot } from '../mission/schema'
import { CROWD } from './rules'
import type { Specialist } from './specialist'
import { strollersAt } from './strollers'
import type { Ward } from './ward'

export interface Passer extends Spot {
  facing: number
  moving: boolean
  // Its crowd, and its place in it from the head.
  crowd: number
  place: number
}

// How far members walk from the route, alternately on each side.
const ASIDE = 0.25
// Over which the side changes at a corner, rather than all at once.
const TURNING = 0.5

interface Route {
  legs: { from: Point; to: Point; start: number; length: number; wait: number }[]
  length: number
  // Seconds for the head to go all the way round.
  round: number
}

const routes = new WeakMap<CrowdJson, Route>()

const routeOf = (crowd: CrowdJson): Route => {
  const known = routes.get(crowd)
  if (known) return known
  let length = 0
  const legs = crowd.route.map((from, i) => {
    const to = crowd.route[(i + 1) % crowd.route.length]!
    const leg = { from, to, start: length, length: distance(from, to), wait: from.wait }
    length += leg.length
    return leg
  })
  const round = length / CROWD.speed + legs.reduce((sum, { wait }) => sum + wait, 0)
  const route = { legs, length, round }
  routes.set(crowd, route)
  return route
}

// The whole crowd stops when its head does.
const headAt = ({ legs, length, round }: Route, time: number): { along: number; moving: boolean } => {
  // A route being drawn may still be a single point.
  if (!length) return { along: 0, moving: false }
  const laps = Math.floor(time / round)
  let left = time - laps * round
  for (const leg of legs) {
    if (left < leg.wait) return { along: laps * length + leg.start, moving: false }
    left -= leg.wait
    const walking = leg.length / CROWD.speed
    if (left < walking) return { along: laps * length + leg.start + left * CROWD.speed, moving: true }
    left -= walking
  }
  return { along: (laps + 1) * length, moving: false }
}

const pointAlong = ({ legs, length }: Route, along: number): Point => {
  const left = length ? ((along % length) + length) % length : 0
  const leg = legs.findLast(({ start }) => start <= left)!
  return lerp(leg.from, leg.to, leg.length ? (left - leg.start) / leg.length : 0)
}

const computed = new WeakMap<CrowdJson[], { time: number; passers: Passer[] }>()

// Where the passers-by are depends on nothing but the mission and the time.
export const passersAt = ({ crowds }: Pick<Mission, 'crowds'>, time: number): Passer[] => {
  const known = computed.get(crowds)
  if (known?.time === time) return known.passers
  const passers = crowds.flatMap((crowd, index) => {
    const route = routeOf(crowd)
    const { along, moving } = headAt(route, time)
    const { level } = crowd.route[0]!
    return Array.from({ length: crowd.members }, (_, place): Passer => {
      const at = along - place * crowd.gap
      const middle = pointAlong(route, at)
      const facing = angleTo(pointAlong(route, at - TURNING), pointAlong(route, at + TURNING))
      const aside = place % 2 ? ASIDE : -ASIDE
      const [x, y] = [middle.x - Math.sin(facing) * aside, middle.y + Math.cos(facing) * aside]
      return { level, x, y, facing, moving, crowd: index, place }
    })
  })
  computed.set(crowds, { time, passers })
  return passers
}

// Anyone among whom a specialist can blend: the passers-by and the strolling couples.
export const peopleAt = (mission: Pick<Mission, 'crowds' | 'strollers'>, time: number): Spot[] => [
  ...passersAt(mission, time),
  ...strollersAt(mission, time),
]

export const isPeopled = ({ crowds, strollers }: Pick<Mission, 'crowds' | 'strollers'>): boolean => crowds.length + strollers.length > 0

// What can stand between someone at a spot and the passers-by around: walls, fences and locked doors.
export const partitionsAround = ({ levels }: Pick<Mission, 'levels'>, { level, x, y }: Spot, reach: number): Segment[] =>
  levels[level]!.barriers.filter(
    ({ kind, a, b }) =>
      (kind === 'wall' || kind === 'fence' || kind === 'door') &&
      Math.min(a.x, b.x) <= x + reach &&
      Math.max(a.x, b.x) >= x - reach &&
      Math.min(a.y, b.y) <= y + reach &&
      Math.max(a.y, b.y) >= y - reach,
  )

export const isParted = (partitions: Segment[], a: Point, b: Point): boolean =>
  partitions.some((each) => {
    const t = meetingAt({ a, b }, each)
    return t !== null && t >= 0 && t <= 1
  })

// Whether enough passers-by are around a spot to hide someone there.
export const isCovered = (
  mission: Pick<Mission, 'crowds' | 'strollers' | 'levels'>,
  spot: Spot,
  time: number,
  reach = CROWD.reach,
): boolean => {
  if (!isPeopled(mission)) return false
  const close = peopleAt(mission, time).filter((each) => each.level === spot.level && distance(each, spot) <= reach)
  if (close.length < CROWD.around) return false
  const partitions = partitionsAround(mission, spot, reach)
  return close.filter((each) => !isParted(partitions, spot, each)).length >= CROWD.around
}

export const isRestricted = ({ restricted }: Pick<Mission, 'restricted'>, spot: Spot): boolean =>
  restricted.some(({ level, points }) => level === spot.level && insidePolygon(points, spot))

// Whether the passers-by around hide a specialist from the guards.
export const isBlended = (mission: Mission, who: Specialist, time: number): boolean => {
  if (!isPeopled(mission) || who.condition !== 'up' || who.crawling || who.wet || who.running || who.climbed) return false
  if (who.carrying !== null || who.armedFor > 0 || who.order !== null) return false
  return !isRestricted(mission, who) && isCovered(mission, who, time)
}

// A ward has no gesture nor weapon to give them away, only their posture.
export const isWardBlended = (mission: Mission, ward: Ward, time: number): boolean => {
  if (!isPeopled(mission) || ward.crawling || ward.running || ward.climbed) return false
  return !isRestricted(mission, ward) && isCovered(mission, ward, time)
}
