import { distance } from '../shared/geometry/polygon'
import type { Mission } from '../shared/mission/compile'
import type { SpecialistKind, Spot } from '../shared/mission/schema'
import { findPath, nearestFree, type Ways } from '../shared/space/path'
import { heightOf, spotOf } from '../shared/world/body'
import { ABILITIES } from '../shared/world/commands'
import { placeOf } from '../shared/world/orders'
import { aheadUntil, type Step, stepsOf } from '../shared/world/plan'
import { waysOf } from '../shared/world/specialist'
import type { World } from '../shared/world/world'

export type High = Spot & { z: number }

export interface PlannedStep {
  step: Step
  // Its place among the steps of its specialist, from 1.
  number: number
  at: High
  // The way there from the step before.
  route: High[]
  // Whether there is no way there, and no step that may open one.
  cutOff: boolean
}

const MOST_KEPT = 200

const highOf = (spot: Spot): High => ({ ...spotOf(spot), z: heightOf(spot.level) })
const rounded = ({ level, x, y }: Spot): Spot => ({ level, x: Math.round(x * 2) / 2, y: Math.round(y * 2) / 2 })

const mayOpen = ({ command }: Step): boolean =>
  ['cut', 'disable', 'hack'].includes(command.do) || ('target' in command && 'panel' in command.target)

// Where the steps of a plan lead, along the ways the specialists would take now.
export class PlanRoutes {
  private readonly known = new Map<string, High[]>()
  private mission: Mission | null = null

  stepsOf(world: World): PlannedStep[] {
    return world.specialists.flatMap(({ kind }) => this.follow(world, kind, aheadUntil(world.plan, kind, null)))
  }

  // Where a specialist will be after an item of the plan.
  standingAfter(world: World, kind: SpecialistKind, after: number | null): High {
    const who = world.specialists.find((each) => each.kind === kind)!
    let stand: High = who
    for (const step of aheadUntil(world.plan, kind, after)) stand = this.next(world, step, stand).stand
    return stand
  }

  private follow(world: World, kind: SpecialistKind, ahead: Step[]): PlannedStep[] {
    const who = world.specialists.find((each) => each.kind === kind)!
    const all = stepsOf(world.plan, kind)
    // The way is not looked for again at each stride.
    let stand: High = who.moving ? { ...who, ...rounded(who) } : who
    const opens = stepsOf(world.plan).some(mayOpen)
    return ahead.map((step) => {
      const { at, route, stand: after } = this.next(world, step, stand)
      stand = after
      const isReady = step.state === 'ready'
      return { step, number: all.indexOf(step) + 1, at, route: isReady ? route : [], cutOff: isReady && !opens && !route.length }
    })
  }

  private next(world: World, { id, kind, command }: Step, stand: High): { at: High; route: High[]; stand: High } {
    const target = command.do === 'walk' ? highOf(command.to) : 'target' in command ? placeOf(world, command.target) : null
    // Nothing to tell of the way to someone out of sight.
    if (!target) return { at: stand, route: [stand], stand }
    const far = 'target' in command && ABILITIES[command.do].far && distance(stand, target) <= ABILITIES[command.do].reach
    if (far) return { at: target, route: [stand, target], stand }
    const laden = command.do !== 'carry' && world.isLadenAfter(kind, id)
    const ways = waysOf({ kind, carrying: laden ? 0 : null })
    const moves = 'target' in command && 'guard' in command.target
    const route = this.route(world.mission, stand, moves ? rounded(target) : target, ways)
    return { at: target, route, stand: route.at(-1) ?? stand }
  }

  private route(mission: Mission, from: High, to: Spot, ways: Ways): High[] {
    if (this.mission !== mission || this.known.size > MOST_KEPT) this.known.clear()
    this.mission = mission
    const key = JSON.stringify([spotOf(from), spotOf(to), ways])
    const known = this.known.get(key)
    if (known) return known
    const goal = nearestFree(mission, to, ways)
    const legs = goal ? findPath(mission, from, goal, ways) : []
    const route = legs.length ? [from, ...legs.flatMap(({ to, link }) => (link ? [highOf(link.from), highOf(to)] : [highOf(to)]))] : []
    this.known.set(key, route)
    return route
  }
}
