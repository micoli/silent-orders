import { distance, insideAny, type Point } from '../geometry/polygon'
import { areFurther, distanceBetween, meetingAt } from '../geometry/segment'
import { type Barrier, BODY_RADIUS, fits, isInVacuum, type Link, type Mission, NODE_STEP } from '../mission/compile'
import type { Spot } from '../mission/schema'
import { SWIM_SPEED, WALK_SPEED } from '../world/rules'
import { Heap } from './heap'

// A straight walk to a spot, or the way through a link that ends there.
export interface Leg {
  to: Spot
  link: Link | null
}

// What someone can do besides walking.
export interface Ways {
  climbs?: boolean
  // False keeps them from going out into the vacuum.
  suit?: boolean
  swims?: boolean
  // Never leaves the water on the way.
  afloat?: boolean
  // As if no airlock were locked.
  ignoresLocks?: boolean
}
const ON_FOOT: Ways = {}

export const gridOf = ({ free, swim }: Mission['levels'][number], { swims }: Ways): Uint8Array => (swims ? swim : free)

export const isInWater = ({ levels }: Mission, { level, ...point }: Spot): boolean => insideAny(levels[level]?.water ?? [], point)

const NEIGHBOURS = [-1, 0, 1].flatMap((dy) => [-1, 0, 1].map((dx) => ({ dx, dy }))).filter(({ dx, dy }) => dx || dy)
const NEAREST_WITHIN = 1.5

const isOpen = (level: Mission['levels'][number], node: number, ways: Ways) =>
  gridOf(level, ways)[node] === 1 && (!ways.afloat || level.wet[node] === 1)

const isFreeNode = ({ levels, columns, rows }: Mission, level: number, column: number, row: number, ways = ON_FOOT) =>
  column >= 0 && row >= 0 && column < columns && row < rows && !!levels[level] && isOpen(levels[level], row * columns + column, ways)

// Side, in cells, of the squares by which barriers are sorted.
const TILE = 4

// The barriers of a level which may stop a walk, by the squares it spans. A level gets new barriers when they change.
const sorted = new WeakMap<Barrier[], Map<number, Barrier[]>>()

const inTheWay = (barriers: Barrier[], a: Point, b: Point): Barrier[] => {
  const west = Math.floor(Math.min(a.x, b.x) / TILE)
  const east = Math.floor(Math.max(a.x, b.x) / TILE)
  const north = Math.floor(Math.min(a.y, b.y) / TILE)
  const south = Math.floor(Math.max(a.y, b.y) / TILE)
  const key = ((west * 64 + east) * 64 + north) * 64 + south
  const areas = sorted.get(barriers) ?? new Map<number, Barrier[]>()
  sorted.set(barriers, areas)
  const known = areas.get(key)
  if (known) return known
  const [from, to] = [{ x: west * TILE, y: north * TILE }, { x: (east + 1) * TILE, y: (south + 1) * TILE }] // biome-ignore format: corners
  const found = barriers.filter((barrier) => !areFurther(barrier, from, to, barrier.half + BODY_RADIUS))
  areas.set(key, found)
  return found
}

// Someone who swims goes straight on land or in the water, never from one to the other, since they go at different speeds.
export const canWalkStraight = (mission: Mission, level: number, a: Point, b: Point, { swims } = ON_FOOT): boolean =>
  inTheWay(mission.levels[level]!.barriers, a, b).every((barrier) => {
    if (swims && barrier.kind === 'water') {
      const t = meetingAt({ a, b }, barrier)
      return t === null || t < 1e-6 || t > 1 - 1e-6
    }
    const gap = barrier.half + BODY_RADIUS
    return areFurther(barrier, a, b, gap) || distanceBetween(barrier, { a, b }) >= gap - 1e-6
  })

const nodesAround = ({ x, y }: Point, reach: number) => {
  const cells = Math.ceil(reach / NODE_STEP)
  const [column, row] = [Math.round(x / NODE_STEP), Math.round(y / NODE_STEP)]
  const offsets = Array.from({ length: cells * 2 + 1 }, (_, i) => i - cells)
  return offsets.flatMap((dy) => offsets.map((dx) => ({ column: column + dx, row: row + dy })))
}

const closestNodes = (mission: Mission, spot: Spot, reach: number, ways = ON_FOOT) =>
  nodesAround(spot, reach)
    .filter(({ column, row }) => isFreeNode(mission, spot.level, column, row, ways))
    .map((node) => ({ ...node, gap: distance(spot, { x: node.column * NODE_STEP, y: node.row * NODE_STEP }) }))
    .filter(({ gap }) => gap <= reach)
    .sort((a, b) => a.gap - b.gap)

// The spot itself when a body fits there, else the closest place nearby where it does.
export const nearestFree = (mission: Mission, spot: Spot, ways = ON_FOOT): Spot | null => {
  const level = mission.levels[spot.level]
  if (!level) return null
  if (fits(level, spot, ways.swims)) return spot
  const [closest] = closestNodes(mission, spot, NEAREST_WITHIN, ways)
  return closest ? { level: spot.level, x: closest.column * NODE_STEP, y: closest.row * NODE_STEP } : null
}

// Where the water can be entered from around a spot, the closest first.
export const watersAround = (mission: Mission, spot: Spot, reach: number): Spot[] => {
  const { wet } = mission.levels[spot.level]!
  return closestNodes(mission, spot, reach, { swims: true })
    .filter(({ column, row }) => wet[row * mission.columns + column])
    .map(({ column, row }) => ({ level: spot.level, x: column * NODE_STEP, y: row * NODE_STEP }))
}

// Where someone who does not swim goes to be close to a spot: the closest bank, however far, when it is in the water.
export const groundNear = (mission: Mission, spot: Spot): Spot => {
  const near = nearestFree(mission, spot)
  if (near || !isInWater(mission, spot)) return near ?? spot
  let best = { ...spot, gap: Number.POSITIVE_INFINITY }
  mission.levels[spot.level]!.free.forEach((free, i) => {
    if (!free) return
    const node = { x: (i % mission.columns) * NODE_STEP, y: Math.floor(i / mission.columns) * NODE_STEP }
    const gap = distance(node, spot)
    if (gap < best.gap) best = { level: spot.level, ...node, gap }
  })
  return { level: spot.level, x: best.x, y: best.y }
}

const entryNode = (mission: Mission, spot: Spot, ways = ON_FOOT): number | null => {
  const { columns, rows } = mission
  const node = closestNodes(mission, spot, 1, ways).find(({ column, row }) =>
    canWalkStraight(mission, spot.level, spot, { x: column * NODE_STEP, y: row * NODE_STEP }, ways),
  )
  return node ? (spot.level * rows + node.row) * columns + node.column : null
}

// Straightens a walk on one level by skipping the points that can be cut.
const straighten = (mission: Mission, level: number, points: Point[], ways: Ways): Point[] => {
  const kept: Point[] = []
  let anchor = points[0]!
  for (let i = 1; i < points.length; i++) {
    const next = points[i + 1]
    if (next && canWalkStraight(mission, level, anchor, next, ways)) continue
    kept.push(points[i]!)
    anchor = points[i]!
  }
  return kept
}

interface Hop {
  node: number
  cost: number
  link: Link
  // Whether it ends in the water.
  swum: boolean
}

const hopsOf = (mission: Mission): Map<number, Hop[]> => {
  const hops = new Map<number, Hop[]>()
  for (const link of mission.links) {
    const dry = [entryNode(mission, link.from), entryNode(mission, link.to)] as const
    // An airlock may open onto open space, where only swimmers go.
    const swum = link.kind === 'airlock' && dry.includes(null)
    const [from, to] = swum ? [link.from, link.to].map((end) => entryNode(mission, end, { swims: true })) : dry
    if (from === null || from === undefined || to === null || to === undefined) continue
    // Never cheaper than the distance it covers, so that the straight distance stays a lower bound.
    const cost = Math.max(link.seconds * WALK_SPEED, distance(link.from, link.to) + 2)
    hops.set(from, [...(hops.get(from) ?? []), { node: to, cost, link, swum }])
    hops.set(to, [...(hops.get(to) ?? []), { node: from, cost, link: { ...link, from: link.to, to: link.from }, swum }])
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
export const findPath = (mission: Mission, from: Spot, goal: Spot, ways = ON_FOOT): Leg[] => {
  const { climbs, suit = true, swims, ignoresLocks } = ways
  if (
    from.level === goal.level &&
    fits(mission.levels[goal.level]!, goal, swims) &&
    canWalkStraight(mission, from.level, from, goal, ways)
  ) {
    return [{ to: goal, link: null }]
  }
  const start = entryNode(mission, from, ways)
  const end = entryNode(mission, goal, ways)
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
    const { wet } = levels[level]!
    const isOpen = (dx: number, dy: number) => isFreeNode(mission, level, column + dx, row + dy, ways)
    for (const { dx, dy } of NEIGHBOURS) {
      if (!isOpen(dx, dy) || (dx && dy && !(isOpen(dx, 0) && isOpen(0, dy)))) continue
      const slowness = swims && wet[(row + dy) * columns + column + dx] ? WALK_SPEED / SWIM_SPEED.surface : 1
      reach(node + dy * columns + dx, node, costs[node]! + Math.hypot(dx, dy) * NODE_STEP * slowness, null)
    }
    for (const hop of hops.get(node) ?? []) {
      const { kind, to } = hop.link
      if ((kind === 'climb' && !climbs) || (kind === 'airlock' && !suit && isInVacuum(mission, to))) continue
      if ((hop.swum && !swims) || (hop.link.locked && !ignoresLocks)) continue
      reach(hop.node, node, costs[node]! + hop.cost, hop.link)
    }
  }
  if (!Number.isFinite(costs[end]!)) return []

  const nodes: number[] = []
  for (let node = end; node !== -1; node = parents[node]!) nodes.unshift(node)
  const legs: Leg[] = []
  let walked: Point[] = [from]
  let level = from.level
  const endWalk = (last: Spot) => {
    for (const { x, y } of straighten(mission, level, [...walked, last], ways)) legs.push({ to: { level, x, y }, link: null })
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
