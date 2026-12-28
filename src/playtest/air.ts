import { distance } from '../shared/geometry/polygon'
import { isInVacuum, type Mission, NODE_STEP } from '../shared/mission/compile'
import type { SpecialistKind, Spot } from '../shared/mission/schema'
import { Heap } from '../shared/space/heap'
import { gridOf, type Ways } from '../shared/space/path'
import { ARM_REACH, REFILL_SECONDS, SWIM_SPEED, VACUUM, WALK_SPEED } from '../shared/world/rules'

// The share of the air a game is lost below, and the one a careful player plans to keep on top of it.
export const LEAST_AIR = 0.25
const SPARE_AIR = 0.1

export const leastAir = ({ airSupply }: Mission): number => airSupply * LEAST_AIR

export const floorAir = ({ airSupply }: Mission): number => airSupply * (LEAST_AIR + SPARE_AIR)

export const breathRate = (kind: SpecialistKind): number => (kind === 'diver' ? VACUUM.diver : 1)

const NEIGHBOURS = [-1, 0, 1].flatMap((dy) => [-1, 0, 1].map((dx) => ({ dx, dy }))).filter(({ dx, dy }) => dx || dy)

const fields = new WeakMap<Mission, Map<string, Float64Array>>()

// How long each node is from air, in seconds of vacuum: a room, or a station and the time to fill up there.
const measure = (mission: Mission, ways: Ways): Float64Array => {
  const { columns, rows, levels } = mission
  const costs = new Float64Array(columns * rows * levels.length).fill(Number.POSITIVE_INFINITY)
  const outside = new Uint8Array(costs.length)
  const open = new Heap()
  const reach = (node: number, cost: number) => {
    if (cost >= costs[node]!) return
    costs[node] = cost
    open.push(node, cost)
  }
  const spotOf = (node: number): Spot => {
    const row = Math.floor(node / columns)
    return { level: Math.floor(row / rows), x: (node % columns) * NODE_STEP, y: (row % rows) * NODE_STEP }
  }
  const nodeOf = ({ level, x, y }: Spot) => (level * rows + Math.round(y / NODE_STEP)) * columns + Math.round(x / NODE_STEP)

  levels.forEach((level, index) => {
    gridOf(level, ways).forEach((free, i) => {
      if (!free) return
      const node = index * columns * rows + i
      const spot = spotOf(node)
      outside[node] = isInVacuum(mission, spot) ? 1 : 0
      if (!outside[node]) return reach(node, 0)
      const isAtStation = mission.airStations.some((at) => at.level === index && distance(at, spot) <= ARM_REACH)
      if (isAtStation) reach(node, REFILL_SECONDS)
    })
  })

  const links = new Map<number, { node: number; seconds: number }[]>()
  for (const { kind, from, to, seconds, locked } of mission.links) {
    if (locked || (kind === 'climb' && !ways.climbs)) continue
    const cost = kind === 'airlock' ? 0 : seconds
    const [a, b] = [nodeOf(from), nodeOf(to)]
    links.set(a, [...(links.get(a) ?? []), { node: b, seconds: cost }])
    links.set(b, [...(links.get(b) ?? []), { node: a, seconds: cost }])
  }

  while (open.size) {
    const node = open.pop()!
    const level = Math.floor(node / (columns * rows))
    const [column, row] = [node % columns, Math.floor(node / columns) % rows]
    const pace = ways.swims && levels[level]!.wet[row * columns + column] ? SWIM_SPEED.surface : WALK_SPEED
    for (const { dx, dy } of NEIGHBOURS) {
      const [c, r] = [column + dx, row + dy]
      if (c < 0 || r < 0 || c >= columns || r >= rows || !gridOf(levels[level]!, ways)[r * columns + c]) continue
      const next = node + dy * columns + dx
      if (!outside[next]) continue
      reach(next, costs[node]! + (Math.hypot(dx, dy) * NODE_STEP) / pace)
    }
    for (const link of links.get(node) ?? []) reach(link.node, costs[node]! + link.seconds)
  }
  return costs
}

const fieldOf = (mission: Mission, ways: Ways): Float64Array => {
  const known = fields.get(mission) ?? new Map<string, Float64Array>()
  fields.set(mission, known)
  const key = `${!!ways.climbs}/${!!ways.swims}`
  const field = known.get(key) ?? measure(mission, ways)
  known.set(key, field)
  return field
}

// Zero where nothing is known, so that an odd place never stops anyone for good.
export const secondsToAir = (mission: Mission, spot: Spot, ways: Ways): number => {
  if (!isInVacuum(mission, spot)) return 0
  const { columns, rows } = mission
  const [column, row] = [Math.round(spot.x / NODE_STEP), Math.round(spot.y / NODE_STEP)]
  const seconds = fieldOf(mission, ways)[(spot.level * rows + row) * columns + column]!
  return Number.isFinite(seconds) ? seconds : 0
}
