import { cross, distance, insideAny, onSegment, type Point } from './polygon'

export interface Segment {
  a: Point
  b: Point
}

const EPSILON = 1e-9
const SIDE = 0.01

export const lerp = (a: Point, b: Point, t: number): Point => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t })

export const edgesOf = (points: Point[]): Segment[] => points.map((a, i) => ({ a, b: points[(i + 1) % points.length]! }))

const alongOf = ({ a, b }: Segment, p: Point) =>
  ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / ((b.x - a.x) ** 2 + (b.y - a.y) ** 2)

export const closestOn = (segment: Segment, p: Point): Point => {
  const { a, b } = segment
  if (distance(a, b) < EPSILON) return a
  return lerp(a, b, Math.max(0, Math.min(1, alongOf(segment, p))))
}

export const distanceToSegment = (segment: Segment, p: Point): number => {
  return distance(p, closestOn(segment, p))
}

// How far along `ray`, from 0 to 1, it meets the segment; null when they do not meet or are parallel.
export const meetingAt = (ray: Segment, { a, b }: Segment): number | null => {
  const dx = ray.b.x - ray.a.x
  const dy = ray.b.y - ray.a.y
  const ex = b.x - a.x
  const ey = b.y - a.y
  const denominator = dx * ey - dy * ex
  if (Math.abs(denominator) < EPSILON) return null
  const t = ((a.x - ray.a.x) * ey - (a.y - ray.a.y) * ex) / denominator
  const u = ((a.x - ray.a.x) * dy - (a.y - ray.a.y) * dx) / denominator
  if (t < 0 || t > 1 || u < -EPSILON || u > 1 + EPSILON) return null
  return t
}

export const distanceBetween = (s: Segment, t: Segment): number => {
  if (meetingAt(s, t) !== null) return 0
  return Math.min(distanceToSegment(s, t.a), distanceToSegment(s, t.b), distanceToSegment(t, s.a), distanceToSegment(t, s.b))
}

// Told from their bounding boxes alone: false when it takes a closer look.
export const areFurther = ({ a, b }: Segment, c: Point, d: Point, gap: number): boolean =>
  Math.min(a.x, b.x) - Math.max(c.x, d.x) > gap ||
  Math.min(c.x, d.x) - Math.max(a.x, b.x) > gap ||
  Math.min(a.y, b.y) - Math.max(c.y, d.y) > gap ||
  Math.min(c.y, d.y) - Math.max(a.y, b.y) > gap

const piecesOf = (segment: Segment, cuts: number[]): Segment[] => {
  const stops = [0, ...cuts.filter((t) => t > EPSILON && t < 1 - EPSILON), 1].sort((p, q) => p - q)
  return stops
    .slice(1)
    .map((stop, i) => ({ a: lerp(segment.a, segment.b, stops[i]!), b: lerp(segment.a, segment.b, stop) }))
    .filter(({ a, b }) => distance(a, b) > 1e-6)
}

const isAlong = (segment: Segment, opening: Segment) =>
  distanceToSegment(segment, lerp(opening.a, opening.b, 0.5)) < SIDE &&
  Math.abs(cross(segment.a, segment.b, opening.a)) < SIDE * distance(segment.a, segment.b) &&
  Math.abs(cross(segment.a, segment.b, opening.b)) < SIDE * distance(segment.a, segment.b)

// What is left of a segment once the openings that run along it are removed.
export const withoutOpenings = (segment: Segment, openings: Segment[]): Segment[] => {
  const own = openings.filter((opening) => isAlong(segment, opening))
  const cuts = own.flatMap(({ a, b }) => [alongOf(segment, a), alongOf(segment, b)])
  return piecesOf(segment, cuts).filter(({ a, b }) => !own.some((opening) => distanceToSegment(opening, lerp(a, b, 0.5)) < SIDE))
}

export const runsAlong = (segments: Segment[], opening: Segment) =>
  segments.some((segment) => isAlong(segment, opening) && onSegmentNearly(segment, opening.a) && onSegmentNearly(segment, opening.b))

const onSegmentNearly = (segment: Segment, p: Point) => distanceToSegment(segment, p) < SIDE

// The border of the union of polygons: the pieces of their edges with floor on one side only.
export const outlineOf = (polygons: Point[][]): Segment[] => {
  const edges = polygons.flatMap(edgesOf)
  return edges.flatMap((edge) => {
    const cuts = edges.flatMap((other) => {
      if (other === edge) return []
      const ends = [other.a, other.b].filter((p) => onSegment(edge.a, edge.b, p)).map((p) => alongOf(edge, p))
      const crossing = meetingAt(edge, other)
      return crossing === null ? ends : [...ends, crossing]
    })
    const length = distance(edge.a, edge.b)
    const normal = { x: (-(edge.b.y - edge.a.y) / length) * SIDE, y: ((edge.b.x - edge.a.x) / length) * SIDE }
    return piecesOf(edge, cuts).filter(({ a, b }) => {
      const middle = lerp(a, b, 0.5)
      const front = insideAny(polygons, { x: middle.x + normal.x, y: middle.y + normal.y })
      const back = insideAny(polygons, { x: middle.x - normal.x, y: middle.y - normal.y })
      return front !== back
    })
  })
}
