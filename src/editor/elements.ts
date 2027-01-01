import { distance, insidePolygon, type Point } from '../shared/geometry/polygon'
import { distanceToSegment, edgesOf } from '../shared/geometry/segment'
import { CATALOG } from '../shared/mission/catalog'
import { footprintOf } from '../shared/mission/compile'
import type { FurnitureJson, MissionJson, ObjectiveJson, ShapeJson, Spot, Stop } from '../shared/mission/schema'

type Pair = [number, number]

const SHAPES = ['floors', 'rooms', 'surfaces', 'extraction', 'restricted'] as const
const LINES = ['walls', 'fences', 'doors', 'panels'] as const
const ON_LEVEL = ['floors', 'surfaces', 'rooms', 'walls', 'fences', 'doors', 'furniture'] as const
const SINGLES = ['extraction', 'reinforcements'] as const
// From the last drawn, and first picked, to the first drawn.
export const LISTS = ['guards', 'cameras', 'drones', 'vehicles', 'team', 'wards', 'crowds', 'objectives', 'airStations', 'alarms', 'reinforcements', 'links', 'furniture', 'panels', 'doors', 'walls', 'fences', 'rooms', 'surfaces', 'extraction', 'restricted', 'floors'] as const // biome-ignore format: a list

export type ListName = (typeof LISTS)[number]

export interface Selection {
  list: ListName
  index: number
}

// Any element of a mission; each list knows how to read its own.
// biome-ignore lint/suspicious/noExplicitAny: the schema checks the whole mission after each edit
export type Element = any

const isOneOf = <T extends string>(names: readonly T[], name: string): name is T => (names as readonly string[]).includes(name)
export const isOnLevel = (list: ListName) => isOneOf(ON_LEVEL, list)
export const hasPatrol = (list: ListName) => list === 'guards' || list === 'vehicles' || list === 'drones' || list === 'crowds'
// The field of an element that holds its stops.
const stopsKey = (list: ListName) => (list === 'crowds' ? 'route' : 'patrol')
const isSingle = (list: ListName) => isOneOf(SINGLES, list)

export const same = (a: Selection, b: Selection) => a.list === b.list && a.index === b.index

export const elementsOf = (json: MissionJson, level: number, list: ListName): Element[] => {
  if (isOneOf(ON_LEVEL, list)) return json.levels[level]?.[list] ?? []
  if (list === 'extraction') return [json.extraction]
  if (list === 'reinforcements') return json.reinforcements ? [json.reinforcements] : []
  if (list === 'wards') return json.wards ?? []
  if (list === 'crowds') return json.crowds ?? []
  return json[
    list as
      | 'guards'
      | 'cameras'
      | 'drones'
      | 'vehicles'
      | 'team'
      | 'alarms'
      | 'airStations'
      | 'panels'
      | 'links'
      | 'objectives'
      | 'restricted'
  ]
}

export const elementAt = (json: MissionJson, level: number, { list, index }: Selection): Element | undefined =>
  elementsOf(json, level, list)[index]

export const withElements = (json: MissionJson, level: number, list: ListName, elements: Element[]): MissionJson => {
  if (isOnLevel(list)) return { ...json, levels: json.levels.map((each, i) => (i === level ? { ...each, [list]: elements } : each)) }
  if (isSingle(list)) return { ...json, [list]: elements[0] }
  return { ...json, [list]: elements }
}

// Where an objective is; a quiet mission is an objective without a place.
const placeOf = (objective: ObjectiveJson): { level: number } | null => {
  if (objective.kind === 'quiet') return null
  return objective.kind === 'take' ? objective.at : objective.kind === 'destroy' ? objective.target : objective
}

// Whether an element shows on a level.
export const isShown = (list: ListName, element: Element, level: number): boolean => {
  if (isOnLevel(list)) return true
  if (hasPatrol(list)) return element[stopsKey(list)].some((stop: Stop) => stop.level === level)
  if (list === 'team') return element.start.level === level
  if (list === 'wards') return element.members.some((member: Spot) => member.level === level)
  if (list === 'links') return element.from.level === level || element.to.level === level
  if (list === 'reinforcements') return element.entry.level === level
  if (list === 'objectives') return placeOf(element)?.level === level
  return element.level === level
}

const mapShape = (shape: ShapeJson, map: (point: Pair, part: number) => Pair): ShapeJson => {
  if ('points' in shape) return { points: shape.points.map((point, i) => map(point, i)) }
  const { x, y, width, height } = shape
  // Parts of a rectangle: its corners, clockwise from the top left.
  const corners: Pair[] = [
    [x, y],
    [x + width, y],
    [x + width, y + height],
    [x, y + height],
  ]
  const moved = corners.map((corner, i) => map(corner, i))
  const changed = moved.findIndex(([mx, my], i) => mx !== corners[i]![0] || my !== corners[i]![1])
  if (changed < 0) return shape
  const all = moved.every(([mx, my], i) => mx !== corners[i]![0] || my !== corners[i]![1])
  if (all) return { ...shape, x: moved[0]![0], y: moved[0]![1] }
  const [mx, my] = moved[changed]!
  const [ox, oy] = corners[(changed + 2) % 4]!
  return { x: Math.min(mx, ox), y: Math.min(my, oy), width: Math.max(0.5, Math.abs(mx - ox)), height: Math.max(0.5, Math.abs(my - oy)) }
}

const mapSpot = <T extends Spot>(spot: T, map: (point: Pair, part: number) => Pair, part: number): T => {
  const [x, y] = map([spot.x, spot.y], part)
  return { ...spot, x, y }
}

const mapObjective = (objective: ObjectiveJson, map: (point: Pair, part: number) => Pair): ObjectiveJson => {
  if (objective.kind === 'take') return { ...objective, at: mapSpot(objective.at, map, 0) }
  if (objective.kind === 'destroy') {
    const target = mapSpot(objective.target, map, 0)
    if (!objective.opens) return { ...objective, target }
    const [dx, dy] = [target.x - objective.target.x, target.y - objective.target.y]
    const moved = ([x, y]: Pair): Pair => [x + dx, y + dy]
    return { ...objective, target, opens: { from: moved(objective.opens.from), to: moved(objective.opens.to) } }
  }
  return objective.kind === 'reach' || objective.kind === 'escort' ? { ...objective, shape: mapShape(objective.shape, map) } : objective
}

// Applies a change to every point of an element, or to the one named by `part`.
export const mapPoints = (list: ListName, element: Element, map: (point: Pair, part: number) => Pair): Element => {
  if (list === 'objectives') return mapObjective(element, map)
  if (isOneOf(SHAPES, list)) return { ...element, ...shapeWith(list, mapShape(shapeOf(list, element), map)) }
  if (isOneOf(LINES, list)) return { ...element, from: map(element.from, 0), to: map(element.to, 1) }
  if (hasPatrol(list)) {
    const key = stopsKey(list)
    return { ...element, [key]: element[key].map((stop: Stop, i: number) => mapSpot(stop, map, i)) }
  }
  if (list === 'wards') return { ...element, members: element.members.map((member: Spot, i: number) => mapSpot(member, map, i)) }
  if (list === 'team') return { ...element, start: mapSpot(element.start, map, 0) }
  if (list === 'reinforcements') return { ...element, entry: mapSpot(element.entry, map, 0) }
  if (list === 'links') return { ...element, from: mapSpot(element.from, map, 0), to: mapSpot(element.to, map, 1) }
  return mapSpot(element, map, 0)
}

// A floor is its own shape; the others carry one.
const shapeOf = (list: ListName, element: Element): ShapeJson => (list === 'floors' ? element : element.shape)
const shapeWith = (list: ListName, shape: ShapeJson) => (list === 'floors' ? shape : { shape })

export const pointsIn = (list: ListName, element: Element): Point[] => {
  const points: Point[] = []
  mapPoints(list, element, (point) => {
    points.push({ x: point[0], y: point[1] })
    return point
  })
  return points
}

const PICK = 0.5

const isUnder = (list: ListName, element: Element, point: Point): boolean => {
  const points = pointsIn(list, element)
  if (isOneOf(SHAPES, list)) {
    // Large zones are picked by their edge, so that what lies inside stays within reach.
    return list === 'surfaces' || list === 'extraction' || list === 'restricted'
      ? insidePolygon(points, point)
      : edgesOf(points).some((edge) => distanceToSegment(edge, point) < PICK / 2)
  }
  if (list === 'objectives' && points.length > 1) return insidePolygon(points, point)
  if (list === 'objectives' && element.kind === 'destroy' && CATALOG.has(element.target.model)) {
    return insidePolygon(footprintOf(element.target), point)
  }
  if (list === 'furniture') {
    return CATALOG.has(element.model) ? insidePolygon(footprintOf(element as FurnitureJson), point) : distance(points[0]!, point) < PICK
  }
  if (isOneOf(LINES, list) || list === 'links') return distanceToSegment({ a: points[0]!, b: points[1]! }, point) < PICK / 2
  return points.some((each) => distance(each, point) < PICK)
}

export const pick = (json: MissionJson, level: number, point: Point): Selection | null => {
  for (const list of LISTS) {
    const elements = elementsOf(json, level, list)
    for (let index = elements.length - 1; index >= 0; index--) {
      if (isShown(list, elements[index], level) && isUnder(list, elements[index], point)) return { list, index }
    }
  }
  return null
}

export const pickWithin = (json: MissionJson, level: number, a: Point, b: Point): Selection[] => {
  const [left, right] = [Math.min(a.x, b.x), Math.max(a.x, b.x)]
  const [top, bottom] = [Math.min(a.y, b.y), Math.max(a.y, b.y)]
  return LISTS.flatMap((list) =>
    elementsOf(json, level, list).flatMap((element, index) => {
      if (!isShown(list, element, level)) return []
      return pointsIn(list, element).every(({ x, y }) => x >= left && x <= right && y >= top && y <= bottom) ? [{ list, index }] : []
    }),
  )
}
