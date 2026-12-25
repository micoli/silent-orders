import * as THREE from 'three'
import type { Point } from '../shared/geometry/polygon'
import { distance } from '../shared/geometry/polygon'
import type { Segment } from '../shared/geometry/segment'
import { LEVEL_HEIGHT, type Level, type Link, type Mission, WALL_HALF } from '../shared/mission/compile'

const COLOURS = {
  ground: 0x6f7d60,
  floor: 0x9a8f7c,
  room: 0xb09a78,
  ceiling: 0x6e675c,
  wall: 0xb5ab98,
  fence: 0x59645f,
  furniture: 0x8f6a3e,
  link: 0xd9a441,
  extraction: 0x5fb3d9,
  alarm: 0xd0392b,
}
const SLAB = 0.16
// Walls of the level in view are cut low, so that they hide nobody behind them.
const CUT_HEIGHT = 1.1

const material = (color: number) => new THREE.MeshLambertMaterial({ color })

// Drawn upside down, so that lying flat turns its face up.
const shapeOf = (points: Point[]) => new THREE.Shape(points.map(({ x, y }) => new THREE.Vector2(x, -y)))

const slab = (points: Point[], color: number, lift: number, depth = 0) => {
  const geometry = depth
    ? new THREE.ExtrudeGeometry(shapeOf(points), { depth, bevelEnabled: false })
    : new THREE.ShapeGeometry(shapeOf(points))
  const mesh = new THREE.Mesh(geometry, material(color))
  mesh.rotation.x = -Math.PI / 2
  mesh.position.y = lift - depth
  mesh.receiveShadow = true
  return mesh
}

const boxAlong = ({ a, b }: Segment, height: number, half: number, color: number) => {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(distance(a, b) + half * 2, 1, half * 2), material(color))
  mesh.scale.y = height
  mesh.position.set((a.x + b.x) / 2, height / 2, (a.y + b.y) / 2)
  mesh.rotation.y = -Math.atan2(b.y - a.y, b.x - a.x)
  mesh.castShadow = true
  mesh.receiveShadow = true
  return mesh
}

const fenceAlong = ({ a, b }: Segment) => {
  const group = new THREE.Group()
  const posts = Math.max(1, Math.round(distance(a, b)))
  for (let i = 0; i <= posts; i++) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.2, 0.08), material(COLOURS.fence))
    post.position.set(a.x + ((b.x - a.x) * i) / posts, 0.6, a.y + ((b.y - a.y) * i) / posts)
    group.add(post)
  }
  for (const height of [0.4, 0.8, 1.15]) {
    const rail = boxAlong({ a, b }, 0.04, 0.02, COLOURS.fence)
    rail.position.y = height
    group.add(rail)
  }
  return group
}

const furnitureMesh = (points: Point[], height: number) => {
  const mesh = slab(points, COLOURS.furniture, height, height)
  mesh.castShadow = true
  return mesh
}

const ladder = ({ from, to }: Link) => {
  const group = new THREE.Group()
  const middle = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 }
  for (const side of [-0.22, 0.22]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.07, LEVEL_HEIGHT + 0.5, 0.07), material(COLOURS.link))
    rail.position.set(0, (LEVEL_HEIGHT + 0.5) / 2, side)
    group.add(rail)
  }
  for (let y = 0.3; y < LEVEL_HEIGHT; y += 0.4) {
    const rung = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.44), material(COLOURS.link))
    rung.position.y = y
    group.add(rung)
  }
  group.position.set(middle.x, 0, middle.y)
  group.rotation.y = -Math.atan2(to.y - from.y, to.x - from.x)
  return group
}

const stairs = ({ from, to }: Link) => {
  const group = new THREE.Group()
  const steps = 10
  const length = distance(from, to)
  for (let i = 0; i < steps; i++) {
    const height = (LEVEL_HEIGHT * (i + 1)) / steps
    const step = new THREE.Mesh(new THREE.BoxGeometry(length / steps, height, 0.8), material(COLOURS.link))
    step.position.set(((i + 0.5) / steps) * length, height / 2, 0)
    step.castShadow = true
    group.add(step)
  }
  group.position.set(from.x, 0, from.y)
  group.rotation.y = -Math.atan2(to.y - from.y, to.x - from.x)
  return group
}

const alarmBox = ({ x, y }: Point) => {
  const group = new THREE.Group()
  const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.2, 0.1), material(COLOURS.fence))
  post.position.y = 0.6
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.4), material(COLOURS.alarm))
  box.position.y = 1.3
  box.castShadow = true
  group.add(post, box)
  group.position.set(x, 0, y)
  return group
}

export interface LevelMesh {
  group: THREE.Group
  // Shows the level as seen while `viewed` is the level in view.
  view: (viewed: number) => void
}

const fade = (group: THREE.Group, opacity: number) =>
  group.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return
    const own = object.material as THREE.MeshLambertMaterial
    own.transparent = opacity < 1
    own.opacity = opacity
    own.depthWrite = opacity === 1
    object.castShadow = opacity === 1 && object.userData.casts
  })

export const createLevelMesh = (level: Level, mission: Mission): LevelMesh => {
  const group = new THREE.Group()
  group.position.y = level.base
  const outdoors = level.index === 0
  for (const points of level.floors) group.add(slab(points, outdoors ? COLOURS.ground : COLOURS.floor, 0, outdoors ? 0 : SLAB))
  for (const { points } of level.rooms) group.add(slab(points, COLOURS.room, 0.015))
  if (mission.extraction.level === level.index) group.add(slab(mission.extraction.points, COLOURS.extraction, 0.03))

  const walls = level.barriers
    .filter(({ kind }) => kind === 'wall')
    .map((wall) => ({ top: wall.top, mesh: boxAlong(wall, wall.top, WALL_HALF, COLOURS.wall) }))
  group.add(...walls.map(({ mesh }) => mesh))
  for (const barrier of level.barriers) if (barrier.kind === 'fence') group.add(fenceAlong(barrier))
  for (const { points, height } of level.furniture) group.add(furnitureMesh(points, height))
  for (const link of mission.links) {
    if (link.from.level === level.index) group.add(link.kind === 'ladder' ? ladder(link) : stairs(link))
  }
  for (const alarm of mission.alarms) if (alarm.level === level.index) group.add(alarmBox(alarm))
  group.traverse((object) => {
    object.userData.casts = object.castShadow
  })

  return {
    group,
    view: (viewed) => {
      fade(group, level.index > viewed ? 0.16 : 1)
      for (const { top, mesh } of walls) {
        // Just short of the floor above, which would otherwise show their tops.
        const height = level.index < viewed ? top - 0.02 : Math.min(top, CUT_HEIGHT)
        mesh.scale.y = height
        mesh.position.y = height / 2
      }
    },
  }
}

// The ceilings of the rooms that have no floor above them, seen only from higher up.
export const createCeilings = ({ levels }: Mission): LevelMesh[] =>
  levels.map((level) => {
    const group = new THREE.Group()
    group.position.y = level.base + LEVEL_HEIGHT - 0.02
    for (const { points } of level.rooms) group.add(slab(points, COLOURS.ceiling, 0, SLAB - 0.04))
    return {
      group,
      view: (viewed) => {
        group.visible = level.index < viewed
      },
    }
  })
