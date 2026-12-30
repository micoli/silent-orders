import { distance } from '../shared/geometry/polygon'
import { isInVacuum, type Link, type Mission, NODE_STEP } from '../shared/mission/compile'
import type { SpecialistKind, Spot } from '../shared/mission/schema'
import { Heap } from '../shared/space/heap'
import { canWalkStraight, gridOf, type Ways } from '../shared/space/path'
import { isPeopled } from '../shared/world/crowd'
import { CARRY_SPEED, CRAWL_SPEED, CROWD, SWIM_SPEED, WALK_SPEED, WARD } from '../shared/world/rules'
import type { Uniform } from '../shared/world/specialist'
import { breathRate, floorAir, leastAir, secondsToAir } from './air'
import type { Forecast, Interval, SafeInterval } from './forecast'

// Something to do on the way. Returns when it is done by someone safe at a spot from `from` to `to`, null when it cannot be done there.
export interface Phase {
  finish: (spot: Spot, from: number, to: number) => number | null
  // Where to look first.
  towards?: Spot
  // The map once it is done, when that changes it.
  opens?: Mission
  // Cannot be done lying down.
  upright?: boolean
  // Fills the air up.
  refills?: boolean
  // How long it takes, when it is something that no passer-by covers.
  lasts?: number
}

export interface Walker extends Spot {
  crawling: boolean
  uniform: Uniform | null
  carrying: boolean
  ways: Ways
  // For the air, which only counts in a vacuum: who breathes it, and the seconds they have left, all of it when not said.
  kind?: SpecialistKind
  supply?: number
  suitlessUniform?: boolean
  // The wards who follow, first of the file first.
  followers?: Spot[]
}

export interface Waypoint {
  spot: Spot
  crawling: boolean
  time: number
  // How many phases are over.
  phase: number
}

interface State extends Waypoint {
  node: number
  safe: SafeInterval
  parent: State | null
  // What it takes to come from the parent, and when a link lets them through.
  seconds: number
  during: Interval | null
  air: number
  // Another state is at least as good.
  beaten?: boolean
}

// A place on a way already found.
interface Known {
  way: State[]
  index: number
}

type Memory = Map<number, Known>

const POSTURE_SECONDS = 0.8
// How long they may stay inside an airlock door before going out, to meet what they wait for.
const DELAYS = [0, 4, 8, 12, 16, 24, 32, 40]
const MAX_STATES = 400000
// Above 1, a way slightly longer than the quickest is found much sooner.
const EAGERNESS = 1.3
const NEIGHBOURS = [-1, 0, 1].flatMap((dy) => [-1, 0, 1].map((dx) => ({ dx, dy }))).filter(({ dx, dy }) => dx || dy)

const nodeOf = ({ columns, rows }: Mission, { level, x, y }: Spot) =>
  (level * rows + Math.round(y / NODE_STEP)) * columns + Math.round(x / NODE_STEP)

const freeNodeNear = (mission: Mission, spot: Spot, ways: Ways): Spot | null => {
  const { columns, rows, levels } = mission
  const [column, row] = [Math.round(spot.x / NODE_STEP), Math.round(spot.y / NODE_STEP)]
  const around = [-2, -1, 0, 1, 2].flatMap((dy) => [-2, -1, 0, 1, 2].map((dx) => ({ column: column + dx, row: row + dy })))
  const [closest] = around
    .filter((node) => node.column >= 0 && node.row >= 0 && node.column < columns && node.row < rows)
    .filter((node) => gridOf(levels[spot.level]!, ways)[node.row * columns + node.column])
    .map((node) => ({ level: spot.level, x: node.column * NODE_STEP, y: node.row * NODE_STEP }))
    .filter((node) => canWalkStraight(mission, spot.level, spot, node, ways))
    .sort((a, b) => distance(a, spot) - distance(b, spot))
  return closest ?? null
}

const findLinks = (mission: Mission, ways: Ways) => {
  const found = new Map<number, { to: Spot; link: Link }[]>()
  for (const link of mission.links) {
    if ((link.kind === 'climb' && !ways.climbs) || link.locked) continue
    const [bottom, top] = [freeNodeNear(mission, link.from, ways), freeNodeNear(mission, link.to, ways)]
    if (!bottom || !top) continue
    for (const [from, to] of [[bottom, top], [top, bottom]] as const) found.set(nodeOf(mission, from), [...(found.get(nodeOf(mission, from)) ?? []), { to, link }]) // biome-ignore format: both ways
  }
  return found
}

const linked = new WeakMap<Mission, Map<string, ReturnType<typeof findLinks>>>()

const linksFrom = (mission: Mission, ways: Ways) => {
  const known = linked.get(mission) ?? new Map<string, ReturnType<typeof findLinks>>()
  linked.set(mission, known)
  const key = `${!!ways.climbs}/${!!ways.swims}/${ways.suit ?? true}/${!!ways.afloat}/${!!ways.ignoresLocks}`
  const links = known.get(key) ?? findLinks(mission, ways)
  known.set(key, links)
  return links
}

const isWet = ({ levels }: Mission, level: number, node: number, { swims }: Ways) => !!swims && levels[level]!.wet[node] === 1

const fields = new WeakMap<Mission, Map<string, Float32Array>>()

// How far each node is from the surroundings of a spot, on foot and whatever the guards do.
const fieldTo = (mission: Mission, goal: Spot, ways: Ways): Float32Array => {
  const known = fields.get(mission) ?? new Map<string, Float32Array>()
  fields.set(mission, known)
  const key = `${goal.level}/${goal.x}/${goal.y}/${!!ways.climbs}/${!!ways.swims}`
  const field = known.get(key) ?? measure(mission, goal, ways)
  known.set(key, field)
  return field
}

const memories = new WeakMap<Forecast, WeakMap<Mission, WeakMap<Phase, Map<string, Memory>>>>()

const within = <K extends object, V>(map: WeakMap<K, V>, key: K, make: () => V): V => {
  const value = map.get(key) ?? make()
  map.set(key, value)
  return value
}

// The ways already found to the same end, as long as the guards do what was foreseen.
const memoryOf = (forecast: Forecast, mission: Mission, phases: Phase[], { uniform, carrying, ways }: Walker): Memory => {
  const byMission = within(memories, forecast, () => new WeakMap())
  const byPhase = within(byMission, mission, () => new WeakMap())
  const byLook = within(byPhase, phases.at(-1)!, () => new Map<string, Memory>())
  const key = `${phases.length}/${uniform}/${carrying}/${!!ways.climbs}/${!!ways.swims}`
  const memory = byLook.get(key) ?? new Map<number, Known>()
  byLook.set(key, memory)
  return memory
}

const keyOf = ({ safe, crawling, phase }: Pick<State, 'safe' | 'crawling' | 'phase'>) => (safe.id * 2 + (crawling ? 1 : 0)) * 8 + phase

// The rest of a known way, from the moment someone gets on it. Null when that is too late.
const follow = (phases: Phase[], state: State, { way, index }: Known): State[] | null => {
  const followed: State[] = []
  let last = state
  for (const step of way.slice(index + 1)) {
    const time = timeOf(phases, last, step)
    if (time === null) return null
    last = { ...step, time, parent: null }
    followed.push(last)
  }
  return followed
}

const timeOf = (phases: Phase[], last: State, { phase, seconds, during, safe }: State): number | null => {
  if (phase !== last.phase) return phases[last.phase]!.finish(last.spot, last.time, last.safe.to)
  const leaving = Math.max(last.time, safe.from - seconds, during?.from ?? 0)
  const arrival = leaving + seconds
  return leaving > last.safe.to || arrival > safe.to || (during && arrival > during.to) ? null : arrival
}

const remember = (memory: Memory, way: State[]) => {
  way.forEach((state, index) => {
    if (state.safe.id) memory.set(keyOf(state), { way, index })
  })
}

const AROUND = 2.5

const measure = (mission: Mission, goal: Spot, ways: Ways): Float32Array => {
  const { columns, rows, levels } = mission
  const costs = new Float32Array(columns * rows * levels.length).fill(Number.POSITIVE_INFINITY)
  const links = linksFrom(mission, ways)
  const open = new Heap()
  const reach = (node: number, cost: number) => {
    if (cost >= costs[node]!) return
    costs[node] = cost
    open.push(node, cost)
  }
  gridOf(levels[goal.level]!, ways).forEach((free, i) => {
    const gap = Math.hypot((i % columns) * NODE_STEP - goal.x, Math.floor(i / columns) * NODE_STEP - goal.y)
    if (free && gap <= AROUND) reach(goal.level * columns * rows + i, gap / 2)
  })
  while (open.size) {
    const node = open.pop()!
    const level = Math.floor(node / (columns * rows))
    const [column, row] = [node % columns, Math.floor(node / columns) % rows]
    for (const { dx, dy } of NEIGHBOURS) {
      const [c, r] = [column + dx, row + dy]
      if (c < 0 || r < 0 || c >= columns || r >= rows || !gridOf(levels[level]!, ways)[r * columns + c]) continue
      const slowness = isWet(mission, level, r * columns + c, ways) ? WALK_SPEED / SWIM_SPEED.surface : 1
      reach(node + dy * columns + dx, costs[node]! + Math.hypot(dx, dy) * NODE_STEP * slowness)
    }
    for (const { to, link } of links.get(node) ?? []) reach(nodeOf(mission, to), costs[node]! + link.seconds * WALK_SPEED)
  }
  return costs
}

// The quickest way through all the phases without ever being noticed, waiting and crawling where it takes. Null when there is none.
// Thinking `ahead`, nobody counts on being late.
export const planWalk = (
  mission: Mission,
  forecast: Forecast,
  walker: Walker,
  time: number,
  phases: Phase[],
  ahead = false,
): Waypoint[] | null => {
  const { uniform, carrying, ways, kind } = walker
  // Null when there is air everywhere.
  const breath = mission.airRooms ? { rate: breathRate(kind ?? 'infiltrator'), floor: floorAir(mission), least: leastAir(mission) } : null
  const supply = walker.supply ?? mission.airSupply
  const start = freeNodeNear(mission, walker, ways)
  if (!start) return null
  const maps = phases.map((_, i) => phases.slice(0, i).findLast(({ opens }) => opens)?.opens ?? mission)
  const isSwum = ({ level, x, y }: Spot) =>
    isWet(mission, level, Math.round(y / NODE_STEP) * mission.columns + Math.round(x / NODE_STEP), ways)
  // In the water they stay at the surface, where only a head shows.
  const suitless = walker.suitlessUniform
  const lookAt = (spot: Spot, crawling: boolean) => ({ crawling: crawling || isSwum(spot), uniform, suitless, bare: carrying })
  const onFoot = linksFrom(mission, ways)
  const followers = walker.followers ?? []
  const trail = (followers.length * WARD.gap) / WALK_SPEED
  const safeAt = (spot: Spot, look: Parameters<Forecast['safeAt']>[1], bold = false) => {
    const found = forecast.safeAt(spot, look, bold)
    return trail ? found.map((each) => ({ ...each, to: each.to - trail })).filter(({ from, to }) => to >= from) : found
  }
  // Airlocks are locked and unlocked on the way.
  const links = maps.map((map) => (breath && map !== mission ? linksFrom(map, ways) : onFoot))
  const best = new Map<number, number>()
  const fronts = new Map<number, State[]>()
  // A known way tells nothing of where those who follow would stand.
  const hasCrowds = isPeopled(mission)
  // Nor of when the passers-by will be there.
  const memory = breath || followers.length || hasCrowds ? null : memoryOf(forecast, mission, phases, walker)
  // Asked of every step, so kept for the spots of the grid: 0 unknown, 1 inside, 2 outside.
  const vacuum = new Map<Mission, Uint8Array>()
  const isOutside = (phase: number, spot: Spot) => {
    if (!breath) return false
    const map = maps[phase]!
    const [column, row] = [spot.x / NODE_STEP, spot.y / NODE_STEP]
    if (!Number.isInteger(column) || !Number.isInteger(row)) return isInVacuum(map, spot)
    let known = vacuum.get(map)
    if (!known) vacuum.set(map, (known = new Uint8Array(mission.columns * mission.rows * mission.levels.length)))
    const node = nodeOf(mission, spot)
    known[node] ||= isInVacuum(map, spot) ? 2 : 1
    return known[node] === 2
  }
  const toAir = (phase: number, spot: Spot) => secondsToAir(maps[phase]!, spot, ways)
  // Whoever already has less may still get back to air.
  let floor = breath?.floor ?? 0
  const canBreathe = (air: number, phase: number, spot: Spot) => !breath || air - breath.rate * toAir(phase, spot) >= floor - 1e-9
  // The air left after `spent` seconds in the vacuum.
  const after = (air: number, spent: number) => (breath ? air - breath.rate * spent : air)
  const states: State[] = []
  const open = new Heap()
  const distances = phases.map(({ towards }, i) => towards && fieldTo(maps[i]!, towards, ways))
  const paceAt = (spot: Spot, crawling: boolean) =>
    carrying ? CARRY_SPEED : isSwum(spot) ? SWIM_SPEED.surface : crawling ? CRAWL_SPEED : WALK_SPEED

  // With a vacuum, arriving later with more air is worth keeping.
  const isBeaten = (key: number, state: State): boolean => {
    if (!breath) {
      if ((best.get(key) ?? Number.POSITIVE_INFINITY) <= state.time) return true
      best.set(key, state.time)
      return false
    }
    const outside = isOutside(state.phase, state.spot)
    const covers = (a: State, b: State) => a.time <= b.time && after(a.air, outside ? b.time - a.time : 0) >= b.air - 1e-9
    const front = fronts.get(key)
    if (!front) {
      fronts.set(key, [state])
      return false
    }
    // None covers another, so the later of two has more to offer: the last one no later than `state` is the only one to ask.
    let [first, end] = [0, front.length]
    while (first < end) {
      const middle = (first + end) >> 1
      if (front[middle]!.time <= state.time) first = middle + 1
      else end = middle
    }
    if (first && covers(front[first - 1]!, state)) return true
    while (first && front[first - 1]!.time === state.time) first--
    let last = first
    while (last < front.length && covers(state, front[last]!)) front[last++]!.beaten = true
    front.splice(first, last - first, state)
    return false
  }

  const reach = (from: Omit<State, 'node'>) => {
    const node = nodeOf(mission, from.spot)
    const state: State = { ...from, node, beaten: false }
    if (isBeaten(keyOf(state), state)) return
    const left = distances[state.phase]?.[node] ?? 0
    if (left === Number.POSITIVE_INFINITY) return
    open.push(states.push(state) - 1, state.time + (EAGERNESS * left) / WALK_SPEED)
  }
  // Where those who follow stand when someone stops: one gap apart along the way walked, then where they were at the start.
  const behind = (state: State): Spot[] => {
    const spots: Spot[] = []
    let walked = 0
    for (let each = state; each.parent && spots.length < followers.length; each = each.parent) {
      walked += distance(each.spot, each.parent.spot)
      while (walked >= (spots.length + 1) * WARD.gap && spots.length < followers.length) spots.push(each.parent.spot)
    }
    return [...spots, ...followers.slice(0, followers.length - spots.length)]
  }

  // How long someone may stay where they are, without them or those behind being noticed.
  const stayOf = (state: State): number => {
    if (!followers.length) return state.safe.to
    const ends = behind(state).map((spot) => {
      const look = { crawling: state.crawling, uniform: null, bare: true }
      return forecast.safeAt(spot, look).find(({ from, to }) => state.time >= from && state.time <= to)?.to ?? state.time
    })
    return Math.max(state.time, Math.min(state.safe.to, ...ends))
  }

  // When a phase started from a state would be over. What no crowd covers waits for nobody to look.
  const finishOf = (state: State): number | null => {
    const { finish, lasts } = phases[state.phase]!
    const stay = stayOf(state)
    if (lasts === undefined || !hasCrowds) return finish(state.spot, state.time, stay)
    for (const { from, to } of safeAt(state.spot, { ...lookAt(state.spot, state.crawling), bare: true })) {
      if (to < state.time || from > stay) continue
      const finished = finish(state.spot, Math.max(state.time, from), Math.min(stay, to))
      if (finished !== null) return finished
    }
    return null
  }

  // Goes to a spot in `seconds`, once it is safe there.
  const move = (parent: State, spot: Spot, crawling: boolean, seconds: number) => {
    const stay = stayOf(parent)
    for (const safe of safeAt(spot, lookAt(spot, crawling))) {
      const arrival = Math.max(parent.time + seconds, safe.from)
      if (arrival - seconds > stay) return
      if (arrival > safe.to) continue
      let air = parent.air
      if (breath) {
        const outside = isOutside(parent.phase, parent.spot)
        const waited = outside ? arrival - parent.time - seconds : 0
        air = after(air, waited + (outside || isOutside(parent.phase, spot) ? seconds : 0))
        if (!canBreathe(air, parent.phase, spot)) continue
      }
      reach({ spot, crawling, time: arrival, phase: parent.phase, safe, parent, seconds, during: null, air })
    }
  }

  const takeLink = (parent: State, spot: Spot, link: Link) => {
    const look = { crawling: parent.crawling, uniform, suitless }
    const airlock = link.kind === 'airlock'
    const outside = isOutside(parent.phase, parent.spot)
    const delays = airlock && breath && !outside && isOutside(parent.phase, spot) ? DELAYS : [0]
    const stay = stayOf(parent)
    for (const during of forecast.safeOn(link, look)) {
      for (const safe of safeAt(spot, look)) {
        for (const delay of delays) {
          const leaving = Math.max(parent.time + delay, during.from, safe.from - link.seconds)
          const arrival = leaving + link.seconds
          if (leaving > stay || arrival > during.to || arrival > safe.to) continue
          let air = parent.air
          if (breath) {
            const crossing = !airlock && (outside || isOutside(parent.phase, spot)) ? link.seconds : 0
            air = after(air, (outside ? leaving - parent.time : 0) + crossing)
            if (!canBreathe(air, parent.phase, spot)) continue
          }
          reach({ ...parent, spot, time: arrival, safe, parent, seconds: link.seconds, during, air })
        }
      }
    }
  }

  const holdsNow = ({ from, to }: Interval) => time >= from && time <= to
  const look = lookAt(start, walker.crawling)
  const calmNow = safeAt(start, look).find(holdsNow)
  if (ahead && !calmNow) return null
  const safeNow = calmNow ?? safeAt(start, look, true).find(holdsNow)
  // Someone already in sight has a moment to leave.
  const safe = safeNow ?? { id: 0, from: time, to: time + 1.5 }
  if (breath) floor = Math.min(floor, supply - breath.rate * toAir(0, start))
  reach({ spot: start, crawling: walker.crawling, time, phase: 0, safe, parent: null, seconds: 0, during: null, air: supply })
  const wayTo = (state: State, rest: State[]): Waypoint[] => {
    const way = [...rest]
    for (let each: State | null = state; each; each = each.parent) way.unshift(each)
    if (memory) remember(memory, way)
    return way
  }

  while (open.size && states.length < MAX_STATES) {
    const state = states[open.pop()!]!
    const { spot, crawling, phase } = state
    if (breath ? state.beaten : best.get(keyOf(state))! < state.time) continue
    const known = memory?.get(keyOf(state))
    const rest = known && follow(phases, state, known)
    if (rest) return wayTo(state, rest)
    const { upright, refills } = phases[phase]!
    const finished = upright && crawling ? null : finishOf(state)
    if (finished !== null) {
      const next = { ...state, phase: phase + 1, time: finished, parent: state, seconds: 0, during: null }
      let fits = true
      if (breath) {
        next.air = after(state.air, isOutside(phase, spot) ? finished - state.time : 0)
        fits = refills ? next.air >= breath.least : canBreathe(next.air, phase, spot)
        if (refills) next.air = mission.airSupply
      }
      if (fits && next.phase === phases.length) return wayTo(next, [])
      if (fits) reach(next)
    }
    const { columns, rows, levels } = maps[phase]!
    const free = gridOf(levels[spot.level]!, ways)
    const swum = isSwum(spot)
    const [column, row] = [Math.round(spot.x / NODE_STEP), Math.round(spot.y / NODE_STEP)]
    const isFree = (c: number, r: number) => c >= 0 && r >= 0 && c < columns && r < rows && free[r * columns + c] === 1
    for (const { dx, dy } of NEIGHBOURS) {
      if (!isFree(column + dx, row + dy)) continue
      if (dx && dy && !(isFree(column + dx, row) && isFree(column, row + dy))) continue
      const next = { level: spot.level, x: (column + dx) * NODE_STEP, y: (row + dy) * NODE_STEP }
      // Crawling into the water is diving, which they never do.
      if (crawling && isSwum(next)) continue
      const isAmong = hasCrowds && !crawling && !carrying && forecast.isCovered(spot, state.time)
      move(state, next, crawling, (Math.hypot(dx, dy) * NODE_STEP) / (isAmong ? CROWD.speed : paceAt(next, crawling)))
    }
    for (const { to, link } of links[phase]!.get(state.node) ?? []) takeLink(state, to, link)
    if (!carrying && !swum) move(state, spot, !crawling, POSTURE_SECONDS)
  }
  return null
}
