import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { distance, insideAny, type Point } from '../shared/geometry/polygon'
import { lerp, type Segment } from '../shared/geometry/segment'
import { WALL_HALF } from '../shared/mission/compile'

export const HULL_COLOUR = 0x9da2a8
const COLOURS = { plate: 0x8b9097, rib: 0xcfd1d2, stripe: 0x8e2f28, lamp: 0xffedc4 }

const PROBE = 0.3
const SAMPLE = 0.5
const RIB_SPACING = 1.6
const RIB_WIDTH = 0.22

// Height runs from -0.5 to 0.5, as that of the wall it covers, which is stretched to its own.
type Profile = [out: number, up: number][]

// Ridged plating, leaning against the wall.
const PLATING: Profile = [[0, -0.5], [0.34, -0.5], [0.34, -0.28], [0.25, -0.24], [0.27, -0.02], [0.18, 0.02], [0.2, 0.24], [0.1, 0.28], [0.11, 0.5], [0, 0.5]] // biome-ignore format: a profile
const BUTTRESS: Profile = [[0, -0.5], [0.52, -0.5], [0.52, -0.22], [0.2, 0.42], [0.2, 0.53], [0, 0.53]] // biome-ignore format: a profile
const FOOT: Profile = [[0, -0.5], [0.6, -0.5], [0.6, -0.3], [0.5, -0.2], [0, -0.2]] // biome-ignore format: a profile
const STRIPE: Profile = [[0, -0.2], [0.29, -0.2], [0.29, -0.1], [0, -0.1]] // biome-ignore format: a profile

// 1 at a corner the hull goes round, -1 in one it folds into, 0 where it simply stops.
type Mitre = -1 | 0 | 1

export interface Face extends Segment {
  // The side of the wall open to the outside: 1 for the one on the left of a to b, -1 for the other.
  side: 1 | -1
  start: Mitre
  end: Mitre
}

const frameOf = ({ a, b }: Segment) => {
  const length = distance(a, b)
  const along = { x: (b.x - a.x) / length, y: (b.y - a.y) / length }
  return { length, along, across: { x: -along.y, y: along.x } }
}

const shifted = (p: Point, by: Point, much: number): Point => ({ x: p.x + by.x * much, y: p.y + by.y * much })

const sideOf = (rooms: Point[][], middle: Point, across: Point): Face['side'] | 0 => {
  const [left, right] = [1, -1].map((side) => insideAny(rooms, shifted(middle, across, side * PROBE)))
  if (left === right) return 0
  return left ? -1 : 1
}

// The stretches of a wall with a room on one side only.
export const outerFaces = (rooms: Point[][], wall: Segment): Face[] => {
  const { length, along, across } = frameOf(wall)
  const count = Math.max(1, Math.round(length / SAMPLE))
  const runs: (Segment & { side: Face['side'] | 0 })[] = []
  for (let i = 0; i < count; i++) {
    const [a, b] = [lerp(wall.a, wall.b, i / count), lerp(wall.a, wall.b, (i + 1) / count)]
    const side = sideOf(rooms, lerp(a, b, 0.5), across)
    const last = runs.at(-1)
    if (last?.side === side) last.b = b
    else runs.push({ a, b, side })
  }
  const mitreAt = (end: Point, onwards: number, side: number): Mitre => {
    const beyond = shifted(end, along, onwards * PROBE)
    if (insideAny(rooms, shifted(beyond, across, side * PROBE))) return -1
    return insideAny(rooms, shifted(beyond, across, -side * PROBE)) ? 0 : 1
  }
  return runs.flatMap(({ a, b, side }) => (side ? [{ a, b, side, start: mitreAt(a, -1, side), end: mitreAt(b, 1, side) }] : []))
}

// A profile run along `width`, facing +z, its ends cut to meet those round the corner.
const extrude = (profile: Profile, width: number, start: Mitre = 0, end: Mitre = 0) => {
  const shape = new THREE.Shape(profile.map(([out, up]) => new THREE.Vector2(-out - WALL_HALF, up)))
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: width, bevelEnabled: false })
  geometry.rotateY(Math.PI / 2).translate(-width / 2, 0, 0)
  const position = geometry.getAttribute('position')
  for (let i = 0; i < position.count; i++) {
    const [x, z] = [position.getX(i), position.getZ(i)]
    position.setX(i, x < 0 ? x - start * z : x + end * z)
  }
  return geometry
}

const lampAt = (x: number) => new THREE.BoxGeometry(0.12, 0.08, 0.06).translate(x, 0.36, WALL_HALF + 0.24).toNonIndexed()

const partsOf = ({ a, b, start, end, side }: Face) => {
  const length = distance(a, b)
  const [first, last] = side === 1 ? [start, end] : [end, start]
  const count = Math.floor(length / RIB_SPACING)
  const ribs = Array.from({ length: count }, (_, i) => ((i + 0.5) / count - 0.5) * length)
  return {
    plate: [extrude(PLATING, length, first, last)],
    stripe: [extrude(STRIPE, length, first, last)],
    rib: ribs.flatMap((x) => [extrude(BUTTRESS, RIB_WIDTH).translate(x, 0, 0), extrude(FOOT, RIB_WIDTH * 1.8).translate(x, 0, 0)]),
    lamp: ribs.map(lampAt),
  }
}

// Armour on the outer side of a wall, to be added to its mesh: x runs along it from its middle.
export const hullCladding = (wall: Segment, faces: Face[]): THREE.Mesh[] => {
  const { along } = frameOf(wall)
  const middle = lerp(wall.a, wall.b, 0.5)
  const placed = faces.map((face) => {
    const centre = lerp(face.a, face.b, 0.5)
    const offset = (centre.x - middle.x) * along.x + (centre.y - middle.y) * along.y
    const parts = partsOf(face)
    for (const geometry of Object.values(parts).flat()) {
      if (face.side === -1) geometry.rotateY(Math.PI)
      geometry.translate(offset, 0, 0)
    }
    return parts
  })
  return (['plate', 'stripe', 'rib', 'lamp'] as const).flatMap((kind) => {
    const pieces = placed.flatMap((parts) => parts[kind])
    if (!pieces.length) return []
    const material =
      kind === 'lamp' ? new THREE.MeshBasicMaterial({ color: COLOURS.lamp }) : new THREE.MeshLambertMaterial({ color: COLOURS[kind] })
    const mesh = new THREE.Mesh(mergeGeometries(pieces), material)
    for (const piece of pieces) piece.dispose()
    mesh.castShadow = kind !== 'lamp'
    mesh.receiveShadow = true
    return [mesh]
  })
}
