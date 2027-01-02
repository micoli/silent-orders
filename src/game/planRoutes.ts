import { distance } from '../shared/geometry/polygon'
import type { Mission } from '../shared/mission/compile'
import type { SpecialistKind, Spot } from '../shared/mission/schema'
import { findPath, type Leg, nearestFree, type Ways } from '../shared/space/path'
import { heightOf, spotOf } from '../shared/world/body'
import { ABILITIES } from '../shared/world/commands'
import { placeOf } from '../shared/world/orders'
import { aheadUntil, type Step, stepsOf, takesBody } from '../shared/world/plan'
import { type Specialist, waysOf } from '../shared/world/specialist'
import type { World } from '../shared/world/world'
import { type AirCost, airCostOf, airSpent, type Walker, walkerOf } from './air'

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
  // What the walk of this step costs, after those before it.
  air: AirCost | null
}

const MOST_KEPT = 200

interface Way {
  points: High[]
  legs: Leg[]
}

// How someone would be, and with how much air, at some point of their plan.
export interface Breath {
  supply: number
  crawling: boolean
}

const highOf = (spot: Spot): High => ({ ...spotOf(spot), z: heightOf(spot.level) })
const rounded = ({ level, x, y }: Spot): Spot => ({ level, x: Math.round(x * 2) / 2, y: Math.round(y * 2) / 2 })

const mayOpen = ({ command }: Step): boolean =>
  ['cut', 'disable', 'hack'].includes(command.do) || ('target' in command && 'panel' in command.target)

type Walk = { key: string; from: Spot; legs: Leg[] } | null

const wayKey = (from: Spot, to: Spot, ways: Ways) => JSON.stringify([spotOf(from), spotOf(to), ways])

// Where the steps of a plan lead, along the ways the specialists would take now.
export class PlanRoutes {
  private readonly known = new Map<string, Way>()
  private readonly costs = new Map<string, number>()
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

  // The air a specialist will have left after an item of the plan.
  airAfter(world: World, kind: SpecialistKind, after: number | null): Breath {
    const who = world.specialists.find((each) => each.kind === kind)!
    const breath = { supply: who.supply, crawling: who.crawling }
    let stand: High = who
    for (const step of aheadUntil(world.plan, kind, after)) {
      const next = this.next(world, step, stand)
      stand = next.stand
      this.breathe(world, who, step, next.walk, breath)
    }
    return breath
  }

  // Takes a step off the air left, and returns what its walk costs.
  private breathe(world: World, who: Specialist, { id, command }: Step, walk: Walk, breath: Breath): AirCost | null {
    if (command.do === 'crawl') breath.crawling = !breath.crawling
    const running = command.do === 'walk' && command.running
    const laden = !takesBody(command.do) && world.isLadenAfter(who.kind, id)
    const walker = walkerOf({ kind: who.kind, crawling: breath.crawling, carrying: laden ? 0 : null }, running)
    if (running) breath.crawling = walker.crawling
    const seconds = walk ? this.spent(world.mission, walk, walker) : 0
    const cost = airCostOf(world.mission, seconds, breath.supply)
    breath.supply = command.do === 'refill' ? world.mission.airSupply : Math.max(0, breath.supply - seconds)
    return cost
  }

  private spent(mission: Mission, { key, from, legs }: NonNullable<Walk>, walker: Walker): number {
    const cacheKey = `${key}${JSON.stringify(walker)}`
    const known = this.costs.get(cacheKey)
    if (known !== undefined) return known
    const seconds = airSpent(mission, from, legs, walker)
    this.costs.set(cacheKey, seconds)
    return seconds
  }

  private follow(world: World, kind: SpecialistKind, ahead: Step[]): PlannedStep[] {
    const who = world.specialists.find((each) => each.kind === kind)!
    const all = stepsOf(world.plan, kind)
    // The way is not looked for again at each stride.
    let stand: High = who.moving ? { ...who, ...rounded(who) } : who
    const opens = stepsOf(world.plan).some(mayOpen)
    const breath = { supply: who.supply, crawling: who.crawling }
    return ahead.map((step) => {
      const { at, route, stand: after, walk } = this.next(world, step, stand)
      stand = after
      const isReady = step.state === 'ready'
      const air = world.mission.airRooms ? this.breathe(world, who, step, walk, breath) : null
      return { step, number: all.indexOf(step) + 1, at, route: isReady ? route : [], cutOff: isReady && !opens && !route.length, air }
    })
  }

  private next(world: World, { id, kind, command }: Step, stand: High): { at: High; route: High[]; stand: High; walk: Walk } {
    const target = command.do === 'walk' ? highOf(command.to) : 'target' in command ? placeOf(world, command.target) : null
    // Nothing to tell of the way to someone out of sight.
    if (!target) return { at: stand, route: [stand], stand, walk: null }
    const far = 'target' in command && ABILITIES[command.do].far && distance(stand, target) <= ABILITIES[command.do].reach
    if (far) return { at: target, route: [stand, target], stand, walk: null }
    const laden = !takesBody(command.do) && world.isLadenAfter(kind, id)
    const ways = waysOf({ kind, carrying: laden ? 0 : null })
    const moves = 'target' in command && 'guard' in command.target
    const goal = moves ? rounded(target) : target
    const { points: route, legs } = this.route(world.mission, stand, goal, ways)
    const walk = { key: wayKey(stand, goal, ways), from: stand, legs }
    return { at: target, route, stand: route.at(-1) ?? stand, walk }
  }

  private route(mission: Mission, from: High, to: Spot, ways: Ways): Way {
    if (this.mission !== mission || this.known.size > MOST_KEPT) {
      this.known.clear()
      this.costs.clear()
    }
    this.mission = mission
    const key = wayKey(from, to, ways)
    const known = this.known.get(key)
    if (known) return known
    const goal = nearestFree(mission, to, ways)
    const legs = goal ? findPath(mission, from, goal, ways) : []
    const points = legs.length ? [from, ...legs.flatMap(({ to, link }) => (link ? [highOf(link.from), highOf(to)] : [highOf(to)]))] : []
    const way = { points, legs }
    this.known.set(key, way)
    return way
  }
}
