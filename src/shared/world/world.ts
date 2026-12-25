import { distance, insidePolygon } from '../geometry/polygon'
import { LEVEL_HEIGHT, type Mission } from '../mission/compile'
import type { SpecialistKind, Spot } from '../mission/schema'
import { findPath, type Leg, nearestFree } from '../space/path'
import type { Eye } from '../space/sight'
import { CHEST, CRAWL_SPEED, EYES, RUN_SPEED, WALK_SPEED } from './rules'

export interface Specialist extends Spot {
  kind: SpecialistKind
  // Height above the lowest level, between two levels while climbing.
  z: number
  facing: number
  crawling: boolean
  running: boolean
  moving: boolean
  legs: Leg[]
  // Seconds spent on the link of the first leg.
  climbed: number
}

const heightOf = (level: number) => level * LEVEL_HEIGHT

export const eyeOf = ({ x, y, z, crawling }: Specialist): Eye => ({ x, y, z: z + (crawling ? EYES.crawling : EYES.standing) })

export const chestAt = ({ level, x, y }: Spot, crawling = false): Eye => ({
  x,
  y,
  z: heightOf(level) + (crawling ? CHEST.crawling : CHEST.standing),
})

// The authoritative state of a mission. Its fields are plain data, so that a host can save it and hand it over.
export class World {
  readonly specialists: Specialist[]
  time = 0
  extracted = false

  constructor(readonly mission: Mission) {
    this.specialists = mission.team.map(({ specialist, start }) => ({
      ...start,
      kind: specialist,
      z: heightOf(start.level),
      facing: 0,
      crawling: false,
      running: false,
      moving: false,
      legs: [],
      climbed: 0,
    }))
  }

  // Sends a specialist as close as possible to a spot and returns where they will stop, or null when nowhere can be reached.
  walkTo(kind: SpecialistKind, spot: Spot, running = false): Spot | null {
    const who = this.specialist(kind)
    const goal = nearestFree(this.mission, spot)
    if (!who || !goal || this.extracted) return null
    // Halfway up a ladder there is no turning back: the new walk starts from its end.
    const climbing = who.climbed > 0 ? who.legs[0] : undefined
    const legs = findPath(this.mission, climbing ? climbing.to : who, goal)
    if (!legs.length) return null
    who.legs = climbing ? [climbing, ...legs] : legs
    who.running = running
    if (running) who.crawling = false
    return goal
  }

  toggleCrawl(kind: SpecialistKind): void {
    const who = this.specialist(kind)
    if (!who) return
    who.crawling = !who.crawling
    who.running = false
  }

  step(seconds: number): void {
    if (this.extracted) return
    this.time += seconds
    for (const who of this.specialists) this.advance(who, seconds)
    const { level, points } = this.mission.extraction
    this.extracted = this.specialists.every((who) => who.level === level && !who.climbed && insidePolygon(points, who))
  }

  private specialist(kind: SpecialistKind): Specialist | undefined {
    return this.specialists.find((who) => who.kind === kind)
  }

  private advance(who: Specialist, seconds: number): void {
    let left = seconds
    who.moving = who.legs.length > 0
    while (left > 1e-9 && who.legs.length) {
      const leg = who.legs[0]!
      left = leg.link ? this.climb(who, leg, left) : this.walk(who, leg, left)
    }
    if (!who.legs.length) who.running = false
  }

  // Both return the seconds left once the leg is over.
  private walk(who: Specialist, { to }: Leg, seconds: number): number {
    const speed = who.crawling ? CRAWL_SPEED : who.running ? RUN_SPEED : WALK_SPEED
    const gap = distance(who, to)
    if (gap > 1e-6) who.facing = Math.atan2(to.y - who.y, to.x - who.x)
    const reach = speed * seconds
    if (reach < gap) {
      who.x += ((to.x - who.x) / gap) * reach
      who.y += ((to.y - who.y) / gap) * reach
      return 0
    }
    who.x = to.x
    who.y = to.y
    who.legs.shift()
    return seconds - gap / speed
  }

  private climb(who: Specialist, { to, link }: Leg, seconds: number): number {
    const { from, seconds: total } = link!
    if (distance(from, to) > 1e-6) who.facing = Math.atan2(to.y - from.y, to.x - from.x)
    who.climbed += seconds
    const done = Math.min(1, who.climbed / total)
    who.x = from.x + (to.x - from.x) * done
    who.y = from.y + (to.y - from.y) * done
    who.z = heightOf(from.level) + (heightOf(to.level) - heightOf(from.level)) * done
    if (done < 1) return 0
    const rest = who.climbed - total
    who.level = to.level
    who.climbed = 0
    who.legs.shift()
    return rest
  }
}
