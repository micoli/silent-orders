import type { Point } from '../shared/geometry/polygon'

export const SIZE = 208
const OUTER = SIZE / 2
const INNER = 42
// Between two sectors, in pixels.
const GAP = 5

const at = (radius: number, angle: number): Point => ({
  x: OUTER + radius * Math.sin(angle),
  y: OUTER - radius * Math.cos(angle),
})
const written = ({ x, y }: Point) => `${x.toFixed(1)} ${y.toFixed(1)}`

// The outline of one of the equal parts of a ring, the first one centred at the top.
export const sectorOf = (index: number, count: number): string => {
  const middle = (index / count) * 2 * Math.PI
  const half = Math.PI / count
  const [from, to] = [middle - half, middle + half]
  const [outer, inner] = [GAP / 2 / OUTER, GAP / 2 / INNER]
  const large = half * 2 - inner * 2 > Math.PI ? 1 : 0
  return [
    `M${written(at(OUTER, from + outer))}`,
    `A${OUTER} ${OUTER} 0 ${large} 1 ${written(at(OUTER, to - outer))}`,
    `L${written(at(INNER, to - inner))}`,
    `A${INNER} ${INNER} 0 ${large} 0 ${written(at(INNER, from + inner))}Z`,
  ].join('')
}

export const middleOf = (index: number, count: number): Point => at((OUTER + INNER) / 2, (index / count) * 2 * Math.PI)
