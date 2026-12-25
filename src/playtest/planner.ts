import { distance, type Point } from '../shared/geometry/polygon'
import { type Link, type Mission, NODE_STEP } from '../shared/mission/compile'
import type { Spot } from '../shared/mission/schema'
import { Heap } from '../shared/space/heap'
import { canWalkStraight } from '../shared/space/path'
import { CARRY_SPEED, CRAWL_SPEED, WALK_SPEED } from '../shared/world/rules'
import type { Uniform } from '../shared/world/specialist'
import type { Forecast, Interval } from './forecast'

// Something to do on the way. Returns when it is done by someone safe at a spot from `from` to `to`, null when it cannot be done there.
export interface Phase {
  finish: (spot: Spot, from: number, to: number) => number | null
  // Where to look first.
  towards?: Point
  // The map once it is done, when that changes it.
  opens?: Mission
}

export interface Walker extends Spot {
  crawling: boolean
  uniform: Uniform | null
  carrying: boolean
  climbs: boolean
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
  safe: Interval
  parent: State | null
}

const POSTURE_SECONDS = 0.8
const MAX_STATES = 400000
const NEIGHBOURS = [-1, 0, 1].flatMap((dy) => [-1, 0, 1].map((dx) => ({ dx, dy }))).filter(({ dx, dy }) => dx || dy)

const nodeOf = ({ columns, rows }: Mission, { level, x, y }: Spot) =>
  (level * rows + Math.round(y / NODE_STEP)) * columns + Math.round(x / NODE_STEP)

const freeNodeNear = (mission: Mission, spot: Spot): Spot | null => {
  const { columns, rows, levels } = mission
  const [column, row] = [Math.round(spot.x / NODE_STEP), Math.round(spot.y / NODE_STEP)]
  const around = [-2, -1, 0, 1, 2].flatMap((dy) => [-2, -1, 0, 1, 2].map((dx) => ({ column: column + dx, row: row + dy })))
  const [closest] = around
    .filter((node) => node.column >= 0 && node.row >= 0 && node.column < columns && node.row < rows)
    .filter((node) => levels[spot.level]!.free[node.row * columns + node.column])
    .map((node) => ({ level: spot.level, x: node.column * NODE_STEP, y: node.row * NODE_STEP }))
    .filter((node) => canWalkStraight(mission, spot.level, spot, node))
    .sort((a, b) => distance(a, spot) - distance(b, spot))
  return closest ?? null
}

const linksFrom = (mission: Mission, climbs: boolean) => {
  const ways = new Map<number, { to: Spot; link: Link }[]>()
  for (const link of mission.links) {
    if (link.kind === 'climb' && !climbs) continue
    const [bottom, top] = [freeNodeNear(mission, link.from), freeNodeNear(mission, link.to)]
    if (!bottom || !top) continue
    for (const [from, to] of [[bottom, top], [top, bottom]] as const) ways.set(nodeOf(mission, from), [...(ways.get(nodeOf(mission, from)) ?? []), { to, link }]) // biome-ignore format: both ways
  }
  return ways
}

// The quickest way through all the phases without ever being noticed, waiting and crawling where it takes. Null when there is none.
export const planWalk = (mission: Mission, forecast: Forecast, walker: Walker, time: number, phases: Phase[]): Waypoint[] | null => {
  const { uniform, carrying, climbs } = walker
  const start = freeNodeNear(mission, walker)
  if (!start) return null
  const maps = phases.map((_, i) => phases.slice(0, i).findLast(({ opens }) => opens)?.opens ?? mission)
  const links = linksFrom(mission, climbs)
  const best = new Map<string, number>()
  const states: State[] = []
  const open = new Heap()
  const paceOf = (crawling: boolean) => (carrying ? CARRY_SPEED : crawling ? CRAWL_SPEED : WALK_SPEED)

  const reach = (state: Omit<State, 'node'>) => {
    const node = nodeOf(mission, state.spot)
    const key = `${state.phase}/${node}/${state.crawling}/${state.safe.from}`
    if ((best.get(key) ?? Number.POSITIVE_INFINITY) <= state.time) return
    best.set(key, state.time)
    const { towards } = phases[state.phase]!
    open.push(states.push({ ...state, node }) - 1, state.time + (towards ? distance(state.spot, towards) / WALK_SPEED : 0))
  }
  // Goes to a spot in `seconds`, once it is safe there.
  const move = (parent: State, spot: Spot, crawling: boolean, seconds: number) => {
    for (const safe of forecast.safeAt(spot, { crawling, uniform })) {
      const arrival = Math.max(parent.time + seconds, safe.from)
      if (arrival - seconds > parent.safe.to) return
      if (arrival <= safe.to) reach({ spot, crawling, time: arrival, phase: parent.phase, safe, parent })
    }
  }

  const safeNow = forecast.safeAt(start, walker).find(({ from, to }) => time >= from && time <= to)
  // Someone already in sight has a moment to leave.
  reach({ spot: start, crawling: walker.crawling, time, phase: 0, safe: safeNow ?? { from: time, to: time + 1.5 }, parent: null })

  while (open.size && states.length < MAX_STATES) {
    const state = states[open.pop()!]!
    const { spot, crawling, phase, safe } = state
    if (best.get(`${phase}/${state.node}/${crawling}/${safe.from}`)! < state.time) continue
    const finished = phases[phase]!.finish(spot, state.time, safe.to)
    if (finished !== null) {
      const next = { ...state, phase: phase + 1, time: finished, parent: state }
      if (next.phase === phases.length) {
        const way: Waypoint[] = []
        for (let each: State | null = next; each; each = each.parent) way.unshift(each)
        return way
      }
      reach(next)
    }
    const { columns, rows, levels } = maps[phase]!
    const free = levels[spot.level]!.free
    const [column, row] = [Math.round(spot.x / NODE_STEP), Math.round(spot.y / NODE_STEP)]
    const isFree = (c: number, r: number) => c >= 0 && r >= 0 && c < columns && r < rows && free[r * columns + c] === 1
    for (const { dx, dy } of NEIGHBOURS) {
      if (!isFree(column + dx, row + dy)) continue
      if (dx && dy && !(isFree(column + dx, row) && isFree(column, row + dy))) continue
      const seconds = (Math.hypot(dx, dy) * NODE_STEP) / paceOf(crawling)
      move(state, { level: spot.level, x: (column + dx) * NODE_STEP, y: (row + dy) * NODE_STEP }, crawling, seconds)
    }
    for (const { to, link } of links.get(state.node) ?? [])
      if (state.time + link.seconds <= safe.to) move(state, to, crawling, link.seconds)
    if (!carrying) move(state, spot, !crawling, POSTURE_SECONDS)
  }
  return null
}
