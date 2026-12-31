import { angleTo } from '../geometry/angle'
import { distance, type Point } from '../geometry/polygon'
import { lerp } from '../geometry/segment'
import type { Mission } from '../mission/compile'
import type { Spot, StrollersJson } from '../mission/schema'

const SPEEDS = [0.7, 0.95, 0.55, 1.1, 0.8]
// Half the room between the two of a couple.
const ARM = 0.28
const DRIFT = { aside: 0.25, every: 7 }
const TURNING = 0.6

const legsOf = (route: StrollersJson['route']) =>
  route.map((from, i) => {
    const to = route[(i + 1) % route.length]!
    return { from, to, length: distance(from, to), wait: from.wait }
  })

const walkedAt = (legs: ReturnType<typeof legsOf>, speed: number, time: number) => {
  const total = legs.reduce((sum, { length }) => sum + length, 0)
  const round = total / speed + legs.reduce((sum, { wait }) => sum + wait, 0)
  let left = time % round
  let along = 0
  for (const { length, wait } of legs) {
    if (left < wait) return { along, moving: false }
    left -= wait
    if (left < length / speed) return { along: along + left * speed, moving: true }
    left -= length / speed
    along += length
  }
  return { along: total, moving: false }
}

const pointAlong = (legs: ReturnType<typeof legsOf>, along: number): Point => {
  const total = legs.reduce((sum, { length }) => sum + length, 0)
  let left = ((along % total) + total) % total
  for (const { from, to, length } of legs) {
    if (length && left <= length) return lerp(from, to, left / length)
    left -= length
  }
  return legs[0]!.from
}

export interface Stroller extends Spot {
  facing: number
  moving: boolean
  // How they walk, one of `WAYS_OF_WALKING`.
  gait: number
}

export const WAYS_OF_WALKING = { adult: 5, child: 2 }

// Where each walks beside the middle of the group, and how far behind it.
const PAIR = [
  { aside: -ARM, behind: 0, turn: 1 },
  { aside: ARM, behind: 0, turn: -1 },
]
// The first child between the parents, the second one trailing.
const CHILDREN = [
  { aside: 0, behind: 0.15, turn: 0 },
  { aside: 0.2, behind: 0.7, turn: 0 },
]

export const strollerCount = ({ strollers }: Pick<Mission, 'strollers'>): number =>
  strollers.reduce((sum, { couples, families = [] }) => sum + 2 * (couples + families.length) + families.reduce((a, b) => a + b, 0), 0)

// Like the passers-by, they are where the mission and the time put them.
export const strollersAt = ({ strollers }: Pick<Mission, 'strollers'>, time: number): Stroller[] => {
  let group = 0
  return strollers.flatMap(({ route, couples, families = [] }) => {
    const legs = legsOf(route)
    const { level } = route[0]!
    const total = legs.reduce((sum, { length }) => sum + length, 0)
    const children = [...Array.from({ length: couples }, () => 0), ...families]
    return children.flatMap((count, place) => {
      const index = group++
      const speed = SPEEDS[index % SPEEDS.length]!
      // Spread over the whole round, stops included.
      const round = total / speed + legs.reduce((sum, { wait }) => sum + wait, 0)
      const { along, moving } = walkedAt(legs, speed, time + (place * round) / children.length)
      const walker = ({ aside, behind, turn }: (typeof PAIR)[number], gait: number): Stroller => {
        const at = along - behind
        const middle = pointAlong(legs, at)
        const facing = angleTo(pointAlong(legs, at - TURNING), pointAlong(legs, at + TURNING))
        const off = Math.sin(at / DRIFT.every + index) * DRIFT.aside + aside
        return {
          level,
          x: middle.x - Math.sin(facing) * off,
          y: middle.y + Math.cos(facing) * off,
          // Stopped, the parents turn to each other.
          facing: moving ? facing : facing + (turn * Math.PI) / 3,
          moving,
          gait,
        }
      }
      return [
        ...PAIR.map((each, i) => walker(each, (index * 2 + i) % WAYS_OF_WALKING.adult)),
        ...CHILDREN.slice(0, count).map((each, i) => walker(each, WAYS_OF_WALKING.adult + ((index + i) % WAYS_OF_WALKING.child))),
      ]
    })
  })
}
