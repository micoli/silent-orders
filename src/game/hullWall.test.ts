import { describe, expect, it } from 'vitest'
import { pointsOf } from '../shared/mission/compile'
import { hullCladding, outerFaces } from './hullWall'

const room = (x: number, y: number, width: number, height: number) => pointsOf({ x, y, width, height })
const wall = (ax: number, ay: number, bx: number, by: number) => ({ a: { x: ax, y: ay }, b: { x: bx, y: by } })

describe('the outer faces of walls', () => {
  it('faces away from the room, round both of its corners', () => {
    const [face] = outerFaces([room(0, 0, 4, 4)], wall(0, 0, 4, 0))
    expect(face).toMatchObject({ side: -1, start: 1, end: 1 })
  })

  it('leaves alone a wall between two rooms', () => {
    expect(outerFaces([room(0, 0, 4, 4), room(0, 4, 4, 4)], wall(0, 4, 4, 4))).toEqual([])
  })

  it('keeps the part of a wall which no other room covers, folding into it', () => {
    const faces = outerFaces([room(0, 0, 4, 4), room(0, 4, 2, 2)], wall(0, 4, 4, 4))
    expect(faces).toHaveLength(1)
    expect(faces[0]).toMatchObject({ a: { x: 2, y: 4 }, b: { x: 4, y: 4 }, start: -1, end: 1 })
  })

  it('clads only the side out of the room', () => {
    const segment = wall(0, 0, 4, 0)
    for (const mesh of hullCladding(segment, outerFaces([room(0, 0, 4, 4)], segment))) {
      mesh.geometry.computeBoundingBox()
      expect(mesh.geometry.boundingBox!.max.z).toBeLessThan(0)
    }
  })
})
