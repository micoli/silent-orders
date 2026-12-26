import { distance, type Point } from '../geometry/polygon'
import { areFurther, distanceBetween } from '../geometry/segment'
import { BODY_RADIUS, fits, type Link, type Mission, NODE_STEP } from '../mission/compile'
import type { Spot } from '../mission/schema'
import { WALK_SPEED } from '../world/rules'
import { Heap } from './heap'

// A straight walk to a spot, or the way through a link that ends there.
export interface Leg {
  to: Spot
  link: Link | null
}

const NEIGHBOURS = [-1, 0, 1].flatMap((dy) => [-1, 0, 1].map((dx) => ({ dx, dy }))).filter(({ dx, dy }) => dx || dy)
const NEAREST_WITHIN = 1.5

const isFree = ({ levels, columns, rows }: Mission, level: number, column: number, row: number) =>
  column >= 0 && row >= 0 && column < columns && row < rows && levels[level]?.free[row * columns + column] === 1

export const canWalkStraight = (mission: Mission, level: number, a: Point, b: Point): boolean =>
  mission.levels[level]!.barriers.every((barrier) => {
    const gap = barrier.half + BODY_RADIUS
    return areFurther(barrier, a, b, gap) || distanceBetween(barrier, { a, b }) >= gap - 1e-6
  })

const nodesAround = ({ x, y }: Point, reach: number) => {
  const cells = Math.ceil(reach / NODE_STEP)
  const [column, row] = [Math.round(x / NODE_STEP), Math.round(y / NODE_STEP)]
  const offsets = Array.from({ length: cells * 2 + 1 }, (_, i) => i - cells)
  return offsets.flatMap((dy) => offsets.map((dx) => ({ column: column + dx, row: row + dy })))
}

const closestNodes = (mission: Mission, spot: Spot, reach: number) =>
  nodesAround(spot, reach)
    .filter(({ column, row }) => isFree(mission, spot.level, column, row))
    .map((node) => ({ ...node, gap: distance(spot, { x: node.column * NODE_STEP, y: node.row * NODE_STEP }) }))
    .filter(({ gap }) => gap <= reach)
    .sort((a, b) => a.gap - b.gap)

// The spot itself when a body fits there, else the closest place nearby where it does.
export const nearestFree = (mission: Mission, spot: Spot): Spot | null => {
  const level = mission.levels[spot.level]
  if (!level) return null
  if (fits(level, spot)) return spot
  const [closest] = closestNodes(mission, spot, NEAREST_WITHIN)
  return closest ? { level: spot.level, x: closest.column * NODE_STEP, y: closest.row * NODE_STEP } : null
}

const entryNode = (mission: Mission, spot: Spot): number | null => {
  const { columns, rows } = mission
  const node = closestNodes(mission, spot, 1).find(({ column, row }) =>
    canWalkStraight(mission, spot.level, spot, { x: column * NODE_STEP, y: row * NODE_STEP }),
  )
  return node ? (spot.level * rows + node.row) * columns + node.column : null
}

// Straightens a walk on one level by skipping the points that can be cut.
const straighten = (mission: Mission, level: number, points: Point[]): Point[] => {
  const kept: Point[] = []
  let anchor = points[0]!
  for (let i = 1; i < points.length; i++) {
    const next = points[i + 1]
    if (next && canWalkStraight(mission, level, anchor, next)) continue
    kept.push(points[i]!)
    anchor = points[i]!
  }
  return kept
}

interface Hop {
  node: number
  cost: number
  link: Link
}

const hopsOf = (mission: Mission): Map<number, Hop[]> => {
  const hops = new Map<number, Hop[]>()
  for (const link of mission.links) {
    const [from, to] = [entryNode(mission, link.from), entryNode(mission, link.to)]
    if (from === null || to === null) continue
    // Never cheaper than the distance it covers, so that the straight distance stays a lower bound.
    const cost = Math.max(link.seconds * WALK_SPEED, distance(link.from, link.to) + 2)
    hops.set(from, [...(hops.get(from) ?? []), { node: to, cost, link }])
    hops.set(to, [...(hops.get(to) ?? []), { node: from, cost, link: { ...link, from: link.to, to: link.from } }])
  }
  return hops
}

const hopsCache = new WeakMap<Mission, Map<number, Hop[]>>()

const cachedHops = (mission: Mission) => {
  const hops = hopsCache.get(mission) ?? hopsOf(mission)
  hopsCache.set(mission, hops)
  return hops
}

// The legs to walk, in order; empty when the goal cannot be reached.
export const findPath = (mission: Mission, from: Spot, goal: Spot, climbs = false): Leg[] => {
  if (from.level === goal.level && fits(mission.levels[goal.level]!, goal) && canWalkStraight(mission, from.level, from, goal)) {
    return [{ to: goal, link: null }]
  }
  const start = entryNode(mission, from)
  const end = entryNode(mission, goal)
  if (start === null || end === null) return []

  const { columns, rows, levels } = mission
  const hops = cachedHops(mission)
  const costs = new Float32Array(columns * rows * levels.length).fill(Number.POSITIVE_INFINITY)
  const parents = new Int32Array(costs.length).fill(-1)
  const through = new Map<number, Link | null>()
  const done = new Uint8Array(costs.length)
  const open = new Heap()
  const placeOf = (node: number): Spot => {
    const row = Math.floor(node / columns)
    return { level: Math.floor(row / rows), x: (node % columns) * NODE_STEP, y: (row % rows) * NODE_STEP }
  }
  const reach = (node: number, parent: number, cost: number, link: Link | null) => {
    if (cost >= costs[node]!) return
    costs[node] = cost
    parents[node] = parent
    through.set(node, link)
    open.push(node, cost + distance(placeOf(node), goal))
  }

  reach(start, -1, 0, null)
  while (open.size) {
    const node = open.pop()!
    if (node === end) break
    if (done[node]) continue
    done[node] = 1
    const column = node % columns
    const levelRow = Math.floor(node / columns)
    const level = Math.floor(levelRow / rows)
    const row = levelRow % rows
    for (const { dx, dy } of NEIGHBOURS) {
      if (!isFree(mission, level, column + dx, row + dy)) continue
      if (dx && dy && !(isFree(mission, level, column + dx, row) && isFree(mission, level, column, row + dy))) continue
      reach(node + dy * columns + dx, node, costs[node]! + Math.hypot(dx, dy) * NODE_STEP, null)
    }
    for (const hop of hops.get(node) ?? []) {
      if (hop.link.kind !== 'climb' || climbs) reach(hop.node, node, costs[node]! + hop.cost, hop.link)
    }
  }
  if (!Number.isFinite(costs[end]!)) return []

  const nodes: number[] = []
  for (let node = end; node !== -1; node = parents[node]!) nodes.unshift(node)
  const legs: Leg[] = []
  let walked: Point[] = [from]
  let level = from.level
  const endWalk = (last: Spot) => {
    for (const { x, y } of straighten(mission, level, [...walked, last])) legs.push({ to: { level, x, y }, link: null })
  }
  for (const node of nodes) {
    const link = through.get(node)
    if (link) {
      endWalk(link.from)
      legs.push({ to: link.to, link })
      level = link.to.level
      walked = [link.to]
    }
    walked.push(placeOf(node))
  }
  endWalk(goal)
  return legs
}
