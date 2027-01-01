import { distance, type Point } from '../shared/geometry/polygon'
import type { SpecialistKind } from '../shared/mission/schema'
import { doubtOf, perceives } from '../shared/world/guardMind'
import type { Specialist } from '../shared/world/specialist'
import type { World } from '../shared/world/world'
import type { View } from './intro'

// Cells in view along the shorter side of the screen, and what is left around those in view.
const SPANS = { sighting: 9, action: 14 }
const MARGINS = { sighting: 2.5, action: 6 }
// How long someone stays in view once done, and a sighting once over.
const LINGER_SECONDS = 1.2
// How long the view is left to the player who moved it.
const YIELD_SECONDS = 5

export interface Shot extends Omit<View, 'yaw'> {
  // Who is in action, as indexes of the team.
  cast: number[]
}

interface Sighting {
  guard: number
  who: number
  until: number
}

const isActing = ({ condition, moving, climbed, order, worked }: Specialist): boolean =>
  condition === 'up' && (moving || climbed > 0 || order !== null || worked > 0)

const framing = (bodies: Point[], level: number, kind: keyof typeof SPANS): Omit<Shot, 'cast'> => {
  const [xs, ys] = [bodies.map(({ x }) => x), bodies.map(({ y }) => y)]
  const centre = { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2 }
  const reach = Math.max(...bodies.map((body) => distance(body, centre)))
  return { ...centre, level, span: Math.max(SPANS[kind], 2 * reach + MARGINS[kind]) }
}

// Chooses what a game being watched shows: whoever is in action, or a guard seeing one of them.
export class Director {
  private readonly acted = new Map<number, number>()
  private sighting: Sighting | null = null
  private yielded = 0

  // Leaves the view to the player for a while.
  yield(): void {
    this.yielded = YIELD_SECONDS
  }

  // Null to leave the view as it is. `ordered` says when each specialist last got an order, since some are over at once.
  direct(world: World, ordered: ReadonlyMap<SpecialistKind, number>, seconds: number, pace = 1): Shot | null {
    const linger = LINGER_SECONDS * pace
    this.yielded = Math.max(0, this.yielded - seconds)
    world.specialists.forEach((who, i) => {
      const at = isActing(who) ? world.time : ordered.get(who.kind)
      if (at !== undefined) this.acted.set(i, Math.max(at, this.acted.get(i) ?? at))
    })
    this.sighting = this.sightingIn(world, linger)
    if (this.yielded > 0) return null
    return this.sighting ? this.closeUp(world, this.sighting) : this.action(world, linger)
  }

  // The same one as long as it lasts, so that the view does not jump between guards.
  private sightingIn(world: World, linger: number): Sighting | null {
    const until = world.time + linger
    const { sighting } = this
    const isSeen = ({ guard, who }: Sighting) => {
      const watcher = world.guards.find(({ id }) => id === guard)
      return !!watcher && perceives(world, watcher, world.specialists[who]!)
    }
    if (sighting && isSeen(sighting)) return { ...sighting, until }
    const [closest] = world.guards
      .flatMap((guard) =>
        world.specialists.flatMap((who, i) =>
          perceives(world, guard, who)
            ? [{ guard: guard.id, who: i, until, threat: Math.max(guard.detection, doubtOf(world, guard)) }]
            : [],
        ),
      )
      .sort((a, b) => b.threat - a.threat)
    if (closest) return closest
    const isGone = !sighting || sighting.until <= world.time || !world.guards.some(({ id }) => id === sighting.guard)
    return isGone ? null : sighting
  }

  private closeUp(world: World, { guard, who }: Sighting): Shot {
    const target = world.specialists[who]!
    const watcher = world.guards.find(({ id }) => id === guard)!
    return { ...framing([target, watcher], target.level, 'sighting'), cast: [who] }
  }

  private action(world: World, linger: number): Shot | null {
    const cast = world.specialists.flatMap((_, i) => (world.time - (this.acted.get(i) ?? -Infinity) < linger ? [i] : []))
    if (!cast.length) return null
    const bodies = cast.map((i) => world.specialists[i]!)
    return { ...framing(bodies, Math.max(...bodies.map(({ level }) => level)), 'action'), cast }
  }
}
