import * as THREE from 'three'
import { insidePolygon, type Point } from '../shared/geometry/polygon'
import { LEVEL_HEIGHT, type Level, type Mission } from '../shared/mission/compile'
import { fade, type LevelMesh, slab } from './levelMesh'

const WIDEST = 4
const POST = { size: 0.16, inset: 0.12 }
const RAIL_HEIGHTS = [0.5, 1]
const ROOF = { base: 2.35, rise: 0.6, overhang: 0.25 }
// High enough to clear what stands below.
const BRACE = { low: 1.5, under: 0.3 }
const DECK = 0.16
const GATE = 0.45
const WOOD = 0x6b5238
const ROOFING = 0x8a4b35

const boundsOf = (points: Point[]) => {
  const [xs, ys] = [points.map(({ x }) => x), points.map(({ y }) => y)]
  const [left, top] = [Math.min(...xs), Math.min(...ys)]
  return { left, top, width: Math.max(...xs) - left, depth: Math.max(...ys) - top }
}

// A small floor standing by itself in the open is that of a watchtower.
export const isWatchtower = ({ levels }: Mission, { index }: Level, floor: Point[]): boolean => {
  if (index === 0) return false
  const { left, top, width, depth } = boundsOf(floor)
  if (width > WIDEST || depth > WIDEST) return false
  const middle = { x: left + width / 2, y: top + depth / 2 }
  return !levels.some(({ rooms }) => rooms.some(({ points }) => insidePolygon(points, middle)))
}

const beam = (from: THREE.Vector3, to: THREE.Vector3, size: number, material: THREE.Material) => {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(size, size, from.distanceTo(to)), material)
  mesh.position.lerpVectors(from, to, 0.5)
  mesh.lookAt(to)
  mesh.castShadow = true
  mesh.receiveShadow = true
  return mesh
}

// Only drawn: guards see and people walk as if there were nothing but the floor.
export const createWatchtower = (mission: Mission, level: Level, floor: Point[]): LevelMesh => {
  const { left, top, width, depth } = boundsOf(floor)
  const { base, index } = level
  const [frame, deck, roof] = [new THREE.Group(), new THREE.Group(), new THREE.Group()]
  const wood = () => new THREE.MeshLambertMaterial({ color: WOOD })
  const [frameWood, deckWood, roofWood] = [wood(), wood(), wood()]

  const [x0, x1] = [left + POST.inset, left + width - POST.inset]
  const [y0, y1] = [top + POST.inset, top + depth - POST.inset]
  const corners: Point[] = [{ x: x0, y: y0 }, { x: x1, y: y0 }, { x: x1, y: y1 }, { x: x0, y: y1 }] // biome-ignore format: a square
  const at = ({ x, y }: Point, height: number) => new THREE.Vector3(x, height, y)
  const ladders = mission.links.filter(({ kind, to }) => kind !== 'airlock' && to.level === index && insidePolygon(floor, to)).map(({ from, to }) => ({ x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 })) // biome-ignore format: a list

  const ground = base - LEVEL_HEIGHT
  corners.forEach((a, i) => {
    const b = corners[(i + 1) % corners.length]!
    frame.add(beam(at(a, ground), at(a, base - DECK), POST.size, frameWood))
    roof.add(beam(at(a, base), at(a, base + ROOF.base), 0.1, roofWood))

    const side = new THREE.Line3(at(a, 0), at(b, 0))
    const ladder = ladders.map((point) => at(point, 0)).find((point) => side.closestPointToPoint(point, true, new THREE.Vector3()).distanceTo(point) < 0.5) // biome-ignore format: a search
    if (!ladder) {
      frame.add(beam(at(a, ground + BRACE.low), at(b, base - BRACE.under), 0.08, frameWood))
      frame.add(beam(at(b, ground + BRACE.low), at(a, base - BRACE.under), 0.08, frameWood))
    }
    const length = side.distance()
    const gate = ladder ? side.closestPointToPointParameter(ladder, true) * length : null
    const spans = gate === null ? [[0, length]] : [[0, gate - GATE], [gate + GATE, length]] // biome-ignore format: pairs
    for (const [from, to] of spans) {
      const [start, end] = [from!, to!].map((along) => side.at(along / length, new THREE.Vector3()))
      for (const height of RAIL_HEIGHTS) {
        deck.add(beam(start!.clone().setY(base + height), end!.clone().setY(base + height), 0.07, deckWood))
      }
    }
  })

  const planks = slab(floor, 'wood', base, DECK)
  planks.castShadow = true
  deck.add(planks)

  const cover = new THREE.Mesh(
    new THREE.ConeGeometry(Math.SQRT1_2, ROOF.rise, 4).rotateY(Math.PI / 4),
    new THREE.MeshLambertMaterial({ color: ROOFING, flatShading: true }),
  )
  cover.scale.set(width + ROOF.overhang * 2, 1, depth + ROOF.overhang * 2)
  cover.position.set(left + width / 2, base + ROOF.base + ROOF.rise / 2, top + depth / 2)
  roof.add(cover)

  const group = new THREE.Group()
  group.add(frame, deck, roof)
  group.traverse((object) => {
    object.userData.casts = object.castShadow
  })
  return {
    group,
    // What is under the floor, then who stands under the roof, must stay in sight.
    view: (viewed) => {
      fade(deck, viewed < index ? 0.45 : 1)
      fade(roof, viewed > index ? 1 : 0.4)
    },
  }
}

export const createWatchtowers = (mission: Mission): LevelMesh[] =>
  mission.levels.flatMap((level) =>
    level.floors.filter((floor) => isWatchtower(mission, level, floor)).map((floor) => createWatchtower(mission, level, floor)),
  )
