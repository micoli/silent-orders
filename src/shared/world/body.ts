import { angleTo } from '../geometry/angle'
import { distance } from '../geometry/polygon'
import { isInVacuum, LEVEL_HEIGHT, type Link, type Mission } from '../mission/compile'
import type { Spot } from '../mission/schema'
import { findPath, type Leg, type Ways } from '../space/path'

// Anyone who walks the map. Plain data, like all the state of a world, so that a host can save it and hand it over.
export interface Body extends Spot {
  // Height above the lowest level, between two levels while climbing.
  z: number
  facing: number
  moving: boolean
  legs: Leg[]
  // Seconds spent on the link of the first leg.
  climbed: number
}

export const heightOf = (level: number) => level * LEVEL_HEIGHT

export const bodyAt = ({ level, x, y }: Spot, facing = 0): Body => ({
  level,
  x,
  y,
  z: heightOf(level),
  facing,
  moving: false,
  legs: [],
  climbed: 0,
})

export const spotOf = ({ level, x, y }: Spot): Spot => ({ level, x, y })

// Halfway up a ladder there is no turning back: whatever comes next starts from its end.
const climbing = (body: Body): Leg[] => (body.climbed > 0 ? body.legs.slice(0, 1) : [])

export const inAirlock = ({ climbed, legs }: Body): boolean => climbed > 0 && legs[0]?.link?.kind === 'airlock'

const isSameSpot = (a: Spot, b: Spot) => a.level === b.level && a.x === b.x && a.y === b.y

const isSameAirlock = (a: Link, { from, to }: Link): boolean => {
  if (isSameSpot(a.from, from)) return isSameSpot(a.to, to)
  return isSameSpot(a.from, to) && isSameSpot(a.to, from)
}

// Whether one of these is going through an airlock, either way.
export const isTaken = (link: Link, bodies: Body[]): boolean =>
  bodies.some((body) => inAirlock(body) && isSameAirlock(body.legs[0]!.link!, link))

// Whether a body still has to enter an airlock on its way.
export const isBoundFor = (body: Body, airlock: Link): boolean =>
  body.legs.some(({ link }, i) => (i > 0 || !body.climbed) && link?.kind === 'airlock' && isSameAirlock(link, airlock))

export const halt = (body: Body): void => {
  body.legs = climbing(body)
}

// Whether there is a way; the body keeps to what it was doing when there is none.
export const sendTo = (mission: Mission, body: Body, goal: Spot, ways?: Ways): boolean => {
  const first = climbing(body)
  const legs = findPath(mission, first[0]?.to ?? body, goal, ways)
  if (!legs.length) return false
  body.legs = [...first, ...legs]
  return true
}

// The same for a guard: they stop at a locked airlock, and without a suit at the one that would take them out.
export const approach = (mission: Mission, guard: Body & { suit: boolean }, goal: Spot): boolean => {
  if (sendTo(mission, guard, goal, { suit: guard.suit })) return true
  if (!mission.links.some(({ kind }) => kind === 'airlock')) return false
  const first = climbing(guard)
  const legs = findPath(mission, first[0]?.to ?? guard, goal, { ignoresLocks: true })
  const out = legs.findIndex(({ link }) => link?.kind === 'airlock' && (link.locked || (!guard.suit && isInVacuum(mission, link.to))))
  if (out < 0) return false
  guard.legs = [...first, ...legs.slice(0, out)]
  return true
}

export const near = (a: Spot, b: Spot, reach: number) => a.level === b.level && distance(a, b) <= reach

// Both return the seconds left once the leg is over.
const walk = (body: Body, { to }: Leg, speed: number, seconds: number): number => {
  const gap = distance(body, to)
  const reach = speed * seconds
  if (reach < gap) {
    body.x += ((to.x - body.x) / gap) * reach
    body.y += ((to.y - body.y) / gap) * reach
    return 0
  }
  body.x = to.x
  body.y = to.y
  body.legs.shift()
  return seconds - gap / speed
}

const climb = (body: Body, { to, link }: Leg, seconds: number): number => {
  const { from, seconds: total } = link!
  body.climbed += seconds
  const done = Math.min(1, body.climbed / total)
  body.x = from.x + (to.x - from.x) * done
  body.y = from.y + (to.y - from.y) * done
  body.z = heightOf(from.level) + (heightOf(to.level) - heightOf(from.level)) * done
  if (done < 1) return 0
  const rest = body.climbed - total
  body.level = to.level
  body.climbed = 0
  body.legs.shift()
  return rest
}

// Moves along the legs and returns the way it is heading, null when it does not move. Whoever finds an airlock busy waits in front of it.
export const advance = (body: Body, speed: number, seconds: number, isBusy: (link: Link) => boolean = () => false): number | null => {
  let left = seconds
  let heading: number | null = null
  while (left > 1e-9 && body.legs.length) {
    const leg = body.legs[0]!
    if (leg.link?.kind === 'airlock' && !body.climbed && isBusy(leg.link)) break
    const from = leg.link?.from ?? body
    if (distance(from, leg.to) > 1e-6) heading = angleTo(from, leg.to)
    left = leg.link ? climb(body, leg, left) : walk(body, leg, speed, left)
  }
  body.moving = heading !== null
  return heading
}
