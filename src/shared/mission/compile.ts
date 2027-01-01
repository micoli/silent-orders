import { areaTwice, distance, insideAny, insidePolygon, type Point } from '../geometry/polygon'
import {
  areFurther,
  closestOn,
  distanceToSegment,
  edgesOf,
  lerp,
  outlineOf,
  runsAlong,
  type Segment,
  withoutOpenings,
} from '../geometry/segment'
import { AIRLOCK_SECONDS, VACUUM } from '../world/rules'
import { CATALOG } from './catalog'
import type { MissionEvent } from './events'
import type {
  CrowdJson,
  FurnitureJson,
  LevelJson,
  LinkKind,
  MissionJson,
  ObjectiveJson,
  ShapeJson,
  Spot,
  StrollersJson,
  SurfaceKind,
  WardGroupJson,
} from './schema'

export const LEVEL_HEIGHT = 3
export const BODY_RADIUS = 0.3
// Half the thickness of walls. With the body radius it keeps free nodes on both sides of a wall further apart than one diagonal step.
export const WALL_HALF = 0.1
export const NODE_STEP = 0.5
const LONE_WALL_HEIGHT = 2
export const STAIRS_HALF = 0.4
const LINK_SECONDS = { ladder: 2.4, stairs: 1.8, climb: 3, airlock: AIRLOCK_SECONDS }

// How far from a fence one can aim to cut it.
const CUT_REACH = 1.2

export type BarrierKind = 'wall' | 'fence' | 'door' | 'furniture' | 'water' | 'edge' | 'stairs'

// Stops people within `half` of its line, and sight up to `top` above the level; `top` is 0 when it can be seen through.
export interface Barrier extends Segment {
  kind: BarrierKind
  half: number
  top: number
}

// A locked door, whose barrier goes once it is unlocked.
export interface Lock {
  level: number
  door: Segment
  // How high it hides, 0 for a gate in a fence.
  top: number
}

export interface Level {
  index: number
  base: number
  floors: Point[][]
  rooms: { name: string; floor: SurfaceKind; points: Point[] }[]
  surfaces: { kind: SurfaceKind; points: Point[] }[]
  barriers: Barrier[]
  furniture: FurnitureJson[]
  // Ground taken by furniture and water.
  taken: Point[][]
  water: Point[][]
  // One flag per node of the walking grid: whether a body fits there.
  free: Uint8Array
  // The same for someone who swims, and which of these nodes are in the water.
  swim: Uint8Array
  wet: Uint8Array
}

export interface Link {
  kind: LinkKind
  from: Spot
  to: Spot
  seconds: number
  // Only said of an airlock.
  locked?: boolean
}

export interface Zone {
  level: number
  points: Point[]
}

// A room of an airless mission: the rooms of one compartment share its number, null once it lost its air.
export interface AirRoom {
  level: number
  points: Point[]
  compartment: number | null
}

export interface Panel {
  level: number
  opening: Segment
  // Just off the panel, on the side of the compartment.
  inside: Spot
  compartment: number
}

// A horizontal surface that stops sight.
export interface Slab {
  z: number
  polygons: Point[][]
}

export interface Mission {
  id: string
  era: MissionJson['era']
  faction: MissionJson['faction']
  ground: SurfaceKind
  light: MissionJson['light']
  width: number
  height: number
  columns: number
  rows: number
  levels: Level[]
  slabs: Slab[]
  links: Link[]
  locks: Lock[]
  team: MissionJson['team']
  guards: MissionJson['guards']
  cameras: MissionJson['cameras']
  dogs: NonNullable<MissionJson['dogs']>
  drones: MissionJson['drones']
  vehicles: MissionJson['vehicles']
  alarms: Spot[]
  wards: WardGroupJson[]
  crowds: CrowdJson[]
  strollers: StrollersJson[]
  // Null when there is air everywhere.
  airRooms: AirRoom[] | null
  airSupply: number
  airStations: Spot[]
  panels: Panel[]
  reinforcements: MissionJson['reinforcements']
  objectives: ObjectiveJson[]
  restricted: Zone[]
  extraction: Zone
  events: MissionEvent[]
}

export const pointsOf = (shape: ShapeJson): Point[] => {
  if ('points' in shape) return shape.points.map(([x, y]) => ({ x, y }))
  const { x, y, width, height } = shape
  return [
    { x, y },
    { x: x + width, y },
    { x: x + width, y: y + height },
    { x, y: y + height },
  ]
}

export const footprintOf = ({ model, x, y, turn }: FurnitureJson): Point[] => {
  const { width, depth } = CATALOG.get(model)!
  const [w, d] = turn % 2 ? [depth, width] : [width, depth]
  return [
    { x: x - w / 2, y: y - d / 2 },
    { x: x + w / 2, y: y - d / 2 },
    { x: x + w / 2, y: y + d / 2 },
    { x: x - w / 2, y: y + d / 2 },
  ]
}

const isSolid = ({ model }: FurnitureJson) => CATALOG.get(model)!.solid

export const segmentOf = ({ from, to }: { from: [number, number]; to: [number, number] }): Segment => ({
  a: { x: from[0], y: from[1] },
  b: { x: to[0], y: to[1] },
})

// How high what a door runs along hides.
const topAlong = ({ rooms, walls }: LevelJson, door: Segment): number => {
  if (runsAlong(rooms.flatMap(({ shape }) => edgesOf(pointsOf(shape))), door)) return LEVEL_HEIGHT // biome-ignore format: a condition
  return runsAlong(walls.map(segmentOf), door) ? LONE_WALL_HEIGHT : 0
}

const locksOf = (json: LevelJson, level: number): Lock[] =>
  json.doors.filter(({ locked }) => locked).map((door) => ({ level, door: segmentOf(door), top: topAlong(json, segmentOf(door)) }))

// Open space is swum as water is.
const isSwum = (kind: SurfaceKind) => kind === 'water' || kind === 'space'

const barriersOf = (json: LevelJson, solids: FurnitureJson[], floors: Point[][], stairs: Barrier[]): Barrier[] => {
  const doors = json.doors.map(segmentOf)
  const built = (segments: Segment[], kind: BarrierKind, half: number, top: number): Barrier[] =>
    segments.flatMap((segment) => withoutOpenings(segment, doors)).map((segment) => ({ ...segment, kind, half, top }))
  return [
    ...built(
      json.rooms.flatMap(({ shape }) => edgesOf(pointsOf(shape))),
      'wall',
      WALL_HALF,
      LEVEL_HEIGHT,
    ),
    ...built(json.walls.map(segmentOf), 'wall', WALL_HALF, LONE_WALL_HEIGHT),
    ...built(json.fences.map(segmentOf), 'fence', WALL_HALF, 0),
    ...locksOf(json, 0).map(({ door, top }) => ({ ...door, kind: 'door' as const, half: WALL_HALF, top })),
    ...solids.flatMap((piece) =>
      edgesOf(footprintOf(piece)).map((edge) => ({ ...edge, kind: 'furniture' as const, half: 0, top: CATALOG.get(piece.model)!.cover })),
    ),
    ...json.surfaces
      .filter(({ kind }) => isSwum(kind))
      .flatMap(({ shape }) => edgesOf(pointsOf(shape)).map((edge) => ({ ...edge, kind: 'water' as const, half: 0, top: 0 }))),
    ...outlineOf(floors).map((edge) => ({ ...edge, kind: 'edge' as const, half: 0, top: 0 })),
    ...stairs,
  ]
}

// The flight of stairs itself, short of the end people step on at this level.
const stairsAt = (links: MissionJson['links'], index: number): Barrier[] =>
  links
    .filter(({ kind, from, to }) => kind === 'stairs' && (from.level === index || to.level === index))
    .map(({ from, to }) => {
      const [here, there] = from.level === index ? [from, to] : [to, from]
      const length = Math.hypot(there.x - here.x, there.y - here.y)
      const clear = Math.min(1, (STAIRS_HALF + BODY_RADIUS + 0.05) / Math.max(length, 0.01))
      return { a: lerp(here, there, clear), b: { x: there.x, y: there.y }, kind: 'stairs', half: STAIRS_HALF, top: 0 }
    })

type Ground = Pick<Level, 'floors' | 'barriers' | 'taken' | 'water'>

// How close to the line of a barrier a body cannot stand.
const reachOf = ({ half }: Barrier) => half + BODY_RADIUS - 1e-6

// Whether someone fits at a point; someone who swims also does in the water.
export const fits = ({ floors, barriers, taken, water }: Ground, point: Point, swims = false): boolean =>
  insideAny(floors, point) &&
  !insideAny(swims ? taken.filter((points) => !water.includes(points)) : taken, point) &&
  barriers.every((barrier) => {
    if (swims && barrier.kind === 'water') return true
    const reach = reachOf(barrier)
    return areFurther(barrier, point, point, reach) || distanceToSegment(barrier, point) >= reach
  })

// Visits the nodes of the walking grid within `margin` of the box around some points.
const eachNodeAround = (points: Point[], margin: number, columns: number, rows: number, visit: (i: number, node: Point) => void) => {
  const span = (values: number[], count: number) => [
    Math.max(0, Math.ceil((Math.min(...values) - margin) / NODE_STEP)),
    Math.min(count - 1, Math.floor((Math.max(...values) + margin) / NODE_STEP)),
  ]
  const [west, east] = span(points.map(({ x }) => x), columns) // biome-ignore format: a pair
  const [north, south] = span(points.map(({ y }) => y), rows) // biome-ignore format: a pair
  for (let row = north!; row <= south!; row++)
    for (let column = west!; column <= east!; column++) visit(row * columns + column, { x: column * NODE_STEP, y: row * NODE_STEP })
}

const insideGrid = (polygons: Point[][], columns: number, rows: number): Uint8Array => {
  const grid = new Uint8Array(columns * rows)
  for (const points of polygons)
    eachNodeAround(points, BODY_RADIUS, columns, rows, (i, node) => {
      if (!grid[i] && insidePolygon(points, node)) grid[i] = 1
    })
  return grid
}

// The same as `fits` on every node, but each obstacle only looks at the nodes around it.
const freeGrid = ({ floors, barriers, taken, water }: Ground, columns: number, rows: number, swims = false): Uint8Array => {
  const grid = insideGrid(floors, columns, rows)
  for (const points of taken) {
    if (swims && water.includes(points)) continue
    eachNodeAround(points, BODY_RADIUS, columns, rows, (i, node) => {
      if (grid[i] && insidePolygon(points, node)) grid[i] = 0
    })
  }
  for (const barrier of barriers) {
    if (swims && barrier.kind === 'water') continue
    const reach = reachOf(barrier)
    eachNodeAround([barrier.a, barrier.b], reach, columns, rows, (i, node) => {
      if (grid[i] && distanceToSegment(barrier, node) < reach) grid[i] = 0
    })
  }
  return grid
}

const levelOf = (json: LevelJson, index: number, mission: MissionJson, columns: number, rows: number): Level => {
  const outdoors = pointsOf({ x: 0, y: 0, width: mission.width, height: mission.height })
  const rooms = json.rooms.map(({ name, floor, shape }) => ({ name, floor, points: pointsOf(shape) }))
  const surfaces = json.surfaces.map(({ kind, shape }) => ({ kind, points: pointsOf(shape) }))
  const floors = index === 0 ? [outdoors] : [...json.floors.map(pointsOf), ...rooms.map(({ points }) => points)]
  const targets = mission.objectives.flatMap((each) => (each.kind === 'destroy' && each.target.level === index ? [each.target] : []))
  const solids = [...json.furniture, ...targets].filter(isSolid)
  const water = surfaces.filter(({ kind }) => isSwum(kind)).map(({ points }) => points)
  const level = {
    index,
    base: index * LEVEL_HEIGHT,
    floors,
    rooms,
    barriers: barriersOf(json, solids, floors, stairsAt(mission.links, index)),
    surfaces,
    furniture: json.furniture,
    taken: [...water, ...solids.map(footprintOf)],
    water,
  }
  const free = freeGrid(level, columns, rows)
  if (!water.length) return { ...level, free, swim: free, wet: new Uint8Array(free.length) }
  return { ...level, free, swim: freeGrid(level, columns, rows, true), wet: insideGrid(water, columns, rows) }
}

const nodeAt = (index: number, columns: number): Point => ({
  x: (index % columns) * NODE_STEP,
  y: Math.floor(index / columns) * NODE_STEP,
})

const CUT_HALF = 0.7

export interface Cut {
  level: number
  // The opening, along the fence.
  opening: Segment
}

// Where a fence would be cut when aiming at a spot, null when none is close enough.
export const cutAt = ({ levels }: Mission, { level, x, y }: Spot): Cut | null => {
  const near = (levels[level]?.barriers ?? [])
    .filter(({ kind }) => kind === 'fence')
    .map((fence) => ({ fence, gap: distanceToSegment(fence, { x, y }) }))
    .filter(({ gap }) => gap <= CUT_REACH)
    .sort((a, b) => a.gap - b.gap)[0]
  if (!near) return null
  const { a, b } = near.fence
  // Centred on a node of the walking grid whenever the fence runs along it.
  const onGrid = (value: number) => Math.round(value / NODE_STEP) * NODE_STEP
  const middle = closestOn(near.fence, { x: onGrid(x), y: onGrid(y) })
  const length = Math.hypot(b.x - a.x, b.y - a.y)
  const [dx, dy] = [((b.x - a.x) / length) * CUT_HALF, ((b.y - a.y) / length) * CUT_HALF]
  return { level, opening: { a: { x: middle.x - dx, y: middle.y - dy }, b: { x: middle.x + dx, y: middle.y + dy } } }
}

export const withCut = (mission: Mission, { level, opening }: Cut): Mission => {
  const barriers = mission.levels[level]!.barriers.flatMap((barrier) =>
    barrier.kind === 'fence' ? withoutOpenings(barrier, [opening]).map((segment) => ({ ...barrier, ...segment })) : [barrier],
  )
  return withOpening(mission, level, barriers, opening)
}

export const withUnlocked = (mission: Mission, lock: number): Mission => {
  const { level, door } = mission.locks[lock]!
  const isLock = ({ kind, a, b }: Barrier) => kind === 'door' && distance(a, door.a) < 1e-6 && distance(b, door.b) < 1e-6
  const barriers = mission.levels[level]!.barriers.filter((barrier) => !isLock(barrier))
  return withOpening(mission, level, barriers, door)
}

// The map with fewer barriers on a level, all of them along an opening.
const withOpening = (mission: Mission, level: number, barriers: Barrier[], opening: Segment): Mission => {
  const levels = mission.levels.map((each) => {
    if (each.index !== level) return each
    const opened = { ...each, barriers }
    const opens = (grid: Uint8Array, swims: boolean) =>
      grid.map((was, i) => {
        const point = nodeAt(i, mission.columns)
        return !was && distanceToSegment(opening, point) < 1 && fits(opened, point, swims) ? 1 : was
      })
    const free = opens(each.free, false)
    return { ...opened, free, swim: each.water.length ? opens(each.swim, true) : free }
  })
  return { ...mission, levels }
}

const isSamePolygon = (a: Point[], b: Point[]) => a.length === b.length && a.every((point, i) => distance(point, b[i]!) < 1e-6)

// The map once the charge of an objective has blown its target and the wall it stood on.
export const withBlown = (mission: Mission, objective: number): Mission => {
  const blown = mission.objectives[objective]
  if (blown?.kind !== 'destroy' || !blown.opens) return mission
  const { level } = blown.target
  const opening = segmentOf(blown.opens)
  const footprint = footprintOf(blown.target)
  const sides = edgesOf(footprint)
  const isOfTarget = ({ kind, a, b }: Barrier) =>
    kind === 'furniture' && sides.some((side) => distance(side.a, a) < 1e-6 && distance(side.b, b) < 1e-6)
  const barriers = mission.levels[level]!.barriers.filter((barrier) => !isOfTarget(barrier)).flatMap((barrier) =>
    barrier.kind === 'wall' ? withoutOpenings(barrier, [opening]).map((segment) => ({ ...barrier, ...segment })) : [barrier],
  )
  const levels = mission.levels.map((each) =>
    each.index === level ? { ...each, taken: each.taken.filter((points) => !isSamePolygon(points, footprint)) } : each,
  )
  return withOpening({ ...mission, levels }, level, barriers, opening)
}

// The objectives done whose charge opened a wall.
export const blownOf = ({ objectives }: Pick<Mission, 'objectives'>, done: boolean[]): number[] =>
  objectives.flatMap((each, i) => (each.kind === 'destroy' && each.opens && done[i] ? [i] : []))

// The stretch of wall under a target, from end to end of its longer side.
export const wallUnder = (target: FurnitureJson): { from: [number, number]; to: [number, number] } => {
  const [a, b, c, d] = footprintOf(target) as [Point, Point, Point, Point]
  const isWide = distance(a, b) >= distance(b, c)
  const [from, to] = isWide ? [lerp(a, d, 0.5), lerp(b, c, 0.5)] : [lerp(a, b, 0.5), lerp(d, c, 0.5)]
  return { from: [from.x, from.y], to: [to.x, to.y] }
}

export const withBreach = (mission: Mission, panel: number): Mission => {
  const { level, opening, compartment } = mission.panels[panel]!
  const barriers = mission.levels[level]!.barriers.flatMap((barrier) =>
    barrier.kind === 'wall' ? withoutOpenings(barrier, [opening]).map((segment) => ({ ...barrier, ...segment })) : [barrier],
  )
  const airRooms = mission.airRooms!.map((room) => (room.compartment === compartment ? { ...room, compartment: null } : room))
  return { ...withOpening(mission, level, barriers, opening), airRooms }
}

export const airlocksOf = ({ links }: Pick<Mission, 'links'>): Link[] => links.filter(({ kind }) => kind === 'airlock')

// Whether someone on their way through is in this airlock, told from where they are alone, which guests know too.
export const isThrough = ({ from, to }: Link, at: Spot): boolean =>
  from.level === at.level && distance(from, at) + distance(at, to) - distance(from, to) < 0.05

// The map with these airlocks locked, by their place among them, and all the others open.
export const withAirlocks = (mission: Mission, locked: number[]): Mission => {
  const airlocks = airlocksOf(mission)
  const links = mission.links.map((link) => (link.kind === 'airlock' ? { ...link, locked: locked.includes(airlocks.indexOf(link)) } : link))
  return { ...mission, links }
}

export const isInSpace = ({ levels }: Mission, { level, x, y }: Spot): boolean =>
  !!levels[level]?.surfaces.some(({ kind, points }) => kind === 'space' && insidePolygon(points, { x, y }))

export const isIndoors = ({ airRooms }: Mission, spot: Spot): boolean => !!airRooms && !!roomAt(airRooms, spot)

// The smallest room around a spot, its walls included, so that a room within another is told from it.
const roomAt = (rooms: AirRoom[], { level, x, y }: Spot): AirRoom | undefined =>
  rooms.find((room) => room.level === level && insidePolygon(room.points, { x, y }))

const DOOR_SAMPLE = 0.25
const BESIDE = 0.05

// The rooms on both sides of a door, all along it.
export const doorSides = (rooms: AirRoom[], level: number, { a, b }: Segment): [AirRoom | undefined, AirRoom | undefined][] => {
  const length = distance(a, b)
  const [dx, dy] = [(-(b.y - a.y) / length) * BESIDE, ((b.x - a.x) / length) * BESIDE]
  const count = Math.ceil(length / DOOR_SAMPLE)
  return Array.from({ length: count }, (_, i) => {
    const { x, y } = lerp(a, b, (i + 0.5) / count)
    return [roomAt(rooms, { level, x: x + dx, y: y + dy }), roomAt(rooms, { level, x: x - dx, y: y - dy })]
  })
}

const airRoomsOf = ({ levels, links }: MissionJson): AirRoom[] => {
  const rooms: AirRoom[] = levels
    .flatMap((each, level) => each.rooms.map(({ shape }) => ({ level, points: pointsOf(shape), compartment: 0 })))
    .sort((a, b) => Math.abs(areaTwice(a.points)) - Math.abs(areaTwice(b.points)))
  rooms.forEach((room, i) => {
    room.compartment = i
  })
  const join = (a?: AirRoom, b?: AirRoom) => {
    if (!a || !b || a.compartment === b.compartment) return
    const gone = b.compartment
    for (const room of rooms) if (room.compartment === gone) room.compartment = a.compartment
  }
  levels.forEach(({ doors }, level) => {
    for (const door of doors) for (const [a, b] of doorSides(rooms, level, segmentOf(door))) join(a, b)
  })
  for (const { kind, from, to } of links) if (kind !== 'airlock') join(roomAt(rooms, from), roomAt(rooms, to))
  return rooms
}

const PANEL_INSIDE = 0.3

const panelOf = (rooms: AirRoom[], json: MissionJson['panels'][number]): Panel => {
  const { level } = json
  const opening = segmentOf(json)
  const { a, b } = opening
  const middle = lerp(a, b, 0.5)
  const length = distance(a, b) || 1
  const [dx, dy] = [(-(b.y - a.y) / length) * PANEL_INSIDE, ((b.x - a.x) / length) * PANEL_INSIDE]
  const sides = [1, -1].map((side) => ({ level, x: middle.x + dx * side, y: middle.y + dy * side }))
  const inside = sides.find((spot) => roomAt(rooms, spot)) ?? sides[0]!
  return { level, opening, inside, compartment: roomAt(rooms, inside)?.compartment ?? -1 }
}

// Null in the vacuum, and everywhere in a mission which has none.
export const compartmentAt = ({ airRooms }: Mission, spot: Spot): number | null =>
  airRooms ? (roomAt(airRooms, spot)?.compartment ?? null) : null

export const isInVacuum = (mission: Mission, spot: Spot): boolean => !!mission.airRooms && compartmentAt(mission, spot) === null

// Whether nothing airtight stands between two spots: always in a mission without vacuum.
export const sameSide = (mission: Mission, a: Spot, b: Spot): boolean => compartmentAt(mission, a) === compartmentAt(mission, b)

// Whether someone going from stop to stop has to go out.
export const needsSuit = (mission: Pick<Mission, 'airRooms' | 'links'>, stops: Spot[]): boolean => {
  const { airRooms, links } = mission
  if (!airRooms) return false
  const at = (spot: Spot) => roomAt(airRooms, spot)?.compartment ?? null
  const compartments = stops.map(at)
  if (compartments.includes(null)) return true
  const reached = new Set(compartments.slice(0, 1))
  // A set also goes through what is added to it on the way.
  for (const compartment of reached) {
    for (const { kind, from, to } of links) {
      if (kind !== 'airlock') continue
      const [a, b] = [at(from), at(to)]
      if (a === compartment && b !== null) reached.add(b)
      if (b === compartment && a !== null) reached.add(a)
    }
  }
  return !compartments.every((each) => reached.has(each))
}

// Whether a noise made at a spot can be heard at another, however far.
export const carries = (mission: Mission, from: Spot, to: Spot): boolean => {
  if (!mission.airRooms) return true
  const compartment = compartmentAt(mission, from)
  return compartment !== null && compartment === compartmentAt(mission, to)
}

export const compile = (json: MissionJson): Mission => {
  const columns = json.width / NODE_STEP + 1
  const rows = json.height / NODE_STEP + 1
  const levels = json.levels.map((level, index) => levelOf(level, index, json, columns, rows))
  const zoneOf = ({ level, shape }: { level: number; shape: ShapeJson }): Zone => ({ level, points: pointsOf(shape) })
  const floors = levels.slice(1).map((level) => ({ z: level.base, polygons: level.floors }))
  const ceilings = levels
    .filter(({ rooms }) => rooms.length)
    .map(({ base, rooms }) => ({ z: base + LEVEL_HEIGHT, polygons: rooms.map(({ points }) => points) }))
  const airRooms = json.airless ? airRoomsOf(json) : null
  return {
    id: json.id,
    era: json.era,
    faction: json.faction,
    ground: json.ground,
    light: json.light,
    width: json.width,
    height: json.height,
    columns,
    rows,
    levels,
    slabs: [...floors, ...ceilings],
    links: json.links.map((link) => ({ ...link, seconds: LINK_SECONDS[link.kind] })),
    locks: json.levels.flatMap(locksOf),
    team: json.team,
    guards: json.guards,
    cameras: json.cameras,
    dogs: json.dogs ?? [],
    drones: json.drones,
    vehicles: json.vehicles,
    alarms: json.alarms,
    wards: json.wards ?? [],
    crowds: json.crowds ?? [],
    strollers: json.strollers ?? [],
    airRooms,
    airSupply: json.air ?? VACUUM.supply,
    airStations: json.airStations,
    panels: json.panels.map((panel) => panelOf(airRooms ?? [], panel)),
    reinforcements: json.reinforcements,
    objectives: json.objectives,
    restricted: json.restricted.map(zoneOf),
    extraction: zoneOf(json.extraction),
    events: json.events ?? [],
  }
}
