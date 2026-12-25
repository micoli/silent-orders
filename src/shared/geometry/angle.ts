import type { Point } from './polygon'

export const angleTo = (from: Point, to: Point) => Math.atan2(to.y - from.y, to.x - from.x)

// The signed turn from `b` to `a`, the short way round.
export const angleGap = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b))

export const radians = (degrees: number) => (degrees * Math.PI) / 180
