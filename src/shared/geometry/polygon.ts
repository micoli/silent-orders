export interface Point {
  x: number
  y: number
}

const EPSILON = 1e-9

export const cross = (a: Point, b: Point, c: Point) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)

export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)

export const onSegment = (a: Point, b: Point, p: Point) =>
  Math.abs(cross(a, b, p)) < EPSILON &&
  p.x >= Math.min(a.x, b.x) - EPSILON &&
  p.x <= Math.max(a.x, b.x) + EPSILON &&
  p.y >= Math.min(a.y, b.y) - EPSILON &&
  p.y <= Math.max(a.y, b.y) + EPSILON

// The border counts as inside.
export const insidePolygon = (points: Point[], { x, y }: Point): boolean => {
  let inside = false
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const a = points[i]!
    const b = points[j]!
    if (onSegment(a, b, { x, y })) return true
    if (a.y > y !== b.y > y && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) inside = !inside
  }
  return inside
}

export const insideAny = (polygons: Point[][], point: Point) => polygons.some((points) => insidePolygon(points, point))

const segmentsTouch = (a: Point, b: Point, c: Point, d: Point): boolean => {
  const sides = [cross(a, b, c), cross(a, b, d), cross(c, d, a), cross(c, d, b)] as const
  if (sides[0] * sides[1] < 0 && sides[2] * sides[3] < 0) return true
  return onSegment(a, b, c) || onSegment(a, b, d) || onSegment(c, d, a) || onSegment(c, d, b)
}

const crossesItself = (points: Point[]): boolean =>
  points.some((a, i) =>
    points.some((c, k) => {
      if (k <= i + 1 || (i === 0 && k === points.length - 1)) return false
      return segmentsTouch(a, points[(i + 1) % points.length]!, c, points[(k + 1) % points.length]!)
    }),
  )

export const areaTwice = (points: Point[]) =>
  points.reduce((sum, a, i) => {
    const b = points[(i + 1) % points.length]!
    return sum + a.x * b.y - b.x * a.y
  }, 0)

export const polygonProblem = (points: Point[]): string | null => {
  if (points.length < 3) return 'needs at least three vertices'
  if (crossesItself(points)) return 'crosses itself'
  if (Math.abs(areaTwice(points)) < EPSILON) return 'has no area'
  return null
}

// The part of a polygon on the left of the line from a to b, or on its right.
const halfOf = (points: Point[], a: Point, b: Point, side: 1 | -1): Point[] =>
  points.flatMap((p, i) => {
    const q = points[(i + 1) % points.length]!
    const [here, there] = [cross(a, b, p) * side, cross(a, b, q) * side]
    const kept = here >= 0 ? [p] : []
    if (here * there >= 0) return kept
    const t = here / (here - there)
    return [...kept, { x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t }]
  })

const hasArea = (points: Point[]) => points.length > 2 && Math.abs(areaTwice(points)) > EPSILON

// What is left of a polygon around a convex hole, in pieces.
export const withoutConvex = (points: Point[], hole: Point[]): Point[][] => {
  const inward = areaTwice(hole) > 0 ? 1 : -1
  const pieces: Point[][] = []
  let rest = points
  for (const [i, a] of hole.entries()) {
    const b = hole[(i + 1) % hole.length]!
    pieces.push(halfOf(rest, a, b, inward === 1 ? -1 : 1))
    rest = halfOf(rest, a, b, inward)
  }
  return hasArea(rest) ? pieces.filter(hasArea) : [points]
}
