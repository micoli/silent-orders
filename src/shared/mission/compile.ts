import { insideAny, type Point } from '../geometry/polygon'
import { distanceToSegment, edgesOf, lerp, outlineOf, type Segment, withoutOpenings } from '../geometry/segment'
import { CATALOG } from './catalog'
import type { FurnitureJson, LevelJson, MissionJson, ShapeJson, Spot, SurfaceKind } from './schema'

export const LEVEL_HEIGHT = 3
export const BODY_RADIUS = 0.3
// Half the thickness of walls. With the body radius it keeps free nodes on both sides of a wall further apart than one diagonal step.
export const WALL_HALF = 0.1
export const NODE_STEP = 0.5
const LONE_WALL_HEIGHT = 2
const STAIRS_HALF = 0.4
const LINK_SECONDS = { ladder: 2.4, stairs: 1.8 }

export type BarrierKind = 'wall' | 'fence' | 'furniture' | 'water' | 'edge' | 'stairs'

// Stops people within `half` of its line, and sight up to `top` above the level; `top` is 0 when it can be seen through.
export interface Barrier extends Segment {
  kind: BarrierKind
  half: number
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
  // One flag per node of the walking grid: whether a body fits there.
  free: Uint8Array
}

export interface Link {
  kind: 'ladder' | 'stairs'
  from: Spot
  to: Spot
  seconds: number
}

// A horizontal surface that stops sight.
export interface Slab {
  z: number
  polygons: Point[][]
}

export interface Mission {
  id: string
  era: MissionJson['era']
  ground: SurfaceKind
  light: MissionJson['light']
  width: number
  height: number
  columns: number
  rows: number
  levels: Level[]
  slabs: Slab[]
  links: Link[]
  team: MissionJson['team']
  guards: MissionJson['guards']
  alarms: Spot[]
  reinforcements: MissionJson['reinforcements']
  extraction: { level: number; points: Point[] }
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

const barriersOf = (json: LevelJson, floors: Point[][], stairs: Barrier[]): Barrier[] => {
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
    ...json.furniture
      .filter(isSolid)
      .flatMap((piece) =>
        edgesOf(footprintOf(piece)).map((edge) => ({ ...edge, kind: 'furniture' as const, half: 0, top: CATALOG.get(piece.model)!.cover })),
      ),
    ...json.surfaces
      .filter(({ kind }) => kind === 'water')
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

export const fits = ({ floors, barriers, taken }: Pick<Level, 'floors' | 'barriers' | 'taken'>, point: Point): boolean =>
  insideAny(floors, point) &&
  !insideAny(taken, point) &&
  barriers.every((barrier) => distanceToSegment(barrier, point) >= barrier.half + BODY_RADIUS - 1e-6)

const levelOf = (json: LevelJson, index: number, mission: MissionJson, columns: number, rows: number): Level => {
  const outdoors = pointsOf({ x: 0, y: 0, width: mission.width, height: mission.height })
  const rooms = json.rooms.map(({ name, floor, shape }) => ({ name, floor, points: pointsOf(shape) }))
  const surfaces = json.surfaces.map(({ kind, shape }) => ({ kind, points: pointsOf(shape) }))
  const floors = index === 0 ? [outdoors] : [...json.floors.map(pointsOf), ...rooms.map(({ points }) => points)]
  const level = {
    index,
    base: index * LEVEL_HEIGHT,
    floors,
    rooms,
    barriers: barriersOf(json, floors, stairsAt(mission.links, index)),
    surfaces,
    furniture: json.furniture,
    taken: [
      ...surfaces.filter(({ kind }) => kind === 'water').map(({ points }) => points),
      ...json.furniture.filter(isSolid).map(footprintOf),
    ],
  }
  const free = Uint8Array.from({ length: columns * rows }, (_, i) =>
    fits(level, { x: (i % columns) * NODE_STEP, y: Math.floor(i / columns) * NODE_STEP }) ? 1 : 0,
  )
  return { ...level, free }
}

export const compile = (json: MissionJson): Mission => {
  const columns = json.width / NODE_STEP + 1
  const rows = json.height / NODE_STEP + 1
  const levels = json.levels.map((level, index) => levelOf(level, index, json, columns, rows))
  const floors = levels.slice(1).map((level) => ({ z: level.base, polygons: level.floors }))
  const ceilings = levels
    .filter(({ rooms }) => rooms.length)
    .map(({ base, rooms }) => ({ z: base + LEVEL_HEIGHT, polygons: rooms.map(({ points }) => points) }))
  return {
    id: json.id,
    era: json.era,
    ground: json.ground,
    light: json.light,
    width: json.width,
    height: json.height,
    columns,
    rows,
    levels,
    slabs: [...floors, ...ceilings],
    links: json.links.map((link) => ({ ...link, seconds: LINK_SECONDS[link.kind] })),
    team: json.team,
    guards: json.guards,
    alarms: json.alarms,
    reinforcements: json.reinforcements,
    extraction: { level: json.extraction.level, points: pointsOf(json.extraction.shape) },
  }
}
