import { box, type Color } from './kit.ts'
import { move, type Part, rotate } from './mesh.ts'

// A hollow ring of straight pieces, lying flat around Z or standing and facing along Y.
export const halo = (x: number, y: number, z: number, r: number, thick: number, color: Color, facing: 'Y' | 'Z', sides = 12): Part[] => {
  const length = 2 * r * Math.tan(Math.PI / sides) + thick / 2
  return Array.from({ length: sides }, (_, i) => {
    const piece = rotate(box(0, r, -thick / 2, length, thick, thick, color), (i * 360) / sides, 'Z')
    return move(facing === 'Z' ? piece : rotate(piece, 90, 'X'), x, y, z)
  })
}
