import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { distance, type Point, withoutConvex } from '../shared/geometry/polygon'
import { distanceToSegment, lerp, type Segment, withoutOpenings } from '../shared/geometry/segment'
import { LEVEL_HEIGHT, type Level, type Link, type Mission, pointsOf, STAIRS_HALF, WALL_HALF } from '../shared/mission/compile'
import type { SurfaceKind } from '../shared/mission/schema'
import type { World } from '../shared/world/world'
import { createAirlocks } from './airlocks'
import { boundsBreached, breachedRooms, chill } from './coldRooms'
import { inEra } from './eras'
import { HULL_COLOUR, hullCladding, outerFaces } from './hullWall'
import { extended, isLoose, landMaterial, reachesBorder } from './land'
import { loadModel, meshesOf } from './models'
import { isOrbital, spaceMaterial } from './orbit'
import { createProps, type Placed } from './props'
import { surfaceMaterial } from './surfaces'
import { wallMaterial } from './wallSurface'
import { isWatchtower } from './watchtower'

const COLOURS = {
  ceiling: 0x6e675c,
  wall: 0xb5ab98,
  fence: 0x59645f,
  door: 0xa8742c,
  lock: 0xe0b03a,
  link: 0xd9a441,
  extraction: 0x5fb3d9,
  reach: 0xd9a441,
  restricted: 0xc8402e,
  ivy: 0x3f7a45,
  ivyLight: 0x5d9a55,
  coldWall: 0x54627c,
  coldFloor: 0x08142e,
}
const SLAB = 0.16
// Walls of the level in view are cut low, so that they hide nobody behind them.
const CUT_HEIGHT = 1.1

const material = (color: number) => new THREE.MeshLambertMaterial({ color })

// Drawn upside down, so that lying flat turns its face up.
const shapeOf = (points: Point[]) => new THREE.Shape(points.map(({ x, y }) => new THREE.Vector2(x, -y)))

const materialOf = (look: number | SurfaceKind | THREE.Material) => {
  if (typeof look === 'number') return material(look)
  if (look === 'space') return spaceMaterial()
  return typeof look === 'string' ? surfaceMaterial(look) : look
}

export const slab = (points: Point[], look: number | SurfaceKind | THREE.Material, lift: number, depth = 0) => {
  const geometry = depth
    ? new THREE.ExtrudeGeometry(shapeOf(points), { depth, bevelEnabled: false })
    : new THREE.ShapeGeometry(shapeOf(points))
  const mesh = new THREE.Mesh(geometry, materialOf(look))
  mesh.rotation.x = -Math.PI / 2
  mesh.position.y = lift - depth
  mesh.receiveShadow = true
  return mesh
}

const stairwellOf = ({ from, to }: Link): Point[] => {
  const length = distance(from, to)
  const [x, y] = [((from.y - to.y) / length) * STAIRS_HALF, ((to.x - from.x) / length) * STAIRS_HALF]
  return [
    { x: from.x + x, y: from.y + y },
    { x: to.x + x, y: to.y + y },
    { x: to.x - x, y: to.y - y },
    { x: from.x - x, y: from.y - y },
  ]
}

// A floor, left open over the stairs that come up through it.
const openedOver = (points: Point[], { links }: Mission, level: number): Point[][] =>
  links
    .filter(({ kind, to }) => kind === 'stairs' && to.level === level)
    .map(stairwellOf)
    .reduce((pieces, hole) => pieces.flatMap((piece) => withoutConvex(piece, hole)), [points])

// Room for an edge that strays outwards.
const STRAY = 0.5

const boundsOf = (points: Point[]): Point[] => {
  const [xs, ys] = [points.map(({ x }) => x), points.map(({ y }) => y)]
  const [left, right] = [Math.min(...xs) - STRAY, Math.max(...xs) + STRAY]
  const [top, bottom] = [Math.min(...ys) - STRAY, Math.max(...ys) + STRAY]
  return [
    { x: left, y: top },
    { x: right, y: top },
    { x: right, y: bottom },
    { x: left, y: bottom },
  ]
}

const outdoorSurface = (points: Point[], kind: SurfaceKind, lift: number, mission: Mission) => {
  // Neither open space nor a deck in orbit goes on past the map: stars do.
  const stops = kind === 'space' || isOrbital(mission)
  if (stops || (!isLoose(kind) && !reachesBorder(points, mission))) return slab(points, kind, lift)
  const outline = extended(points, mission)
  const mesh = slab(boundsOf(outline), landMaterial(kind, mission, outline), lift)
  mesh.userData.blended = true
  // After the land around the map, in the order they are painted.
  mesh.renderOrder = lift - 0.5
  return mesh
}

const boxAlong = ({ a, b }: Segment, height: number, half: number, look: number | THREE.Material) => {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(distance(a, b) + half * 2, 1, half * 2),
    typeof look === 'number' ? material(look) : look,
  )
  mesh.scale.y = height
  mesh.position.set((a.x + b.x) / 2, height / 2, (a.y + b.y) / 2)
  mesh.rotation.y = -Math.atan2(b.y - a.y, b.x - a.x)
  mesh.castShadow = true
  mesh.receiveShadow = true
  return mesh
}

interface Wall {
  top: number
  mesh: THREE.Object3D
}

// One draw call for all the plain walls that share a height and a colour, still stretched as one wall is.
const joined = (walls: Wall[]): Wall[] => {
  const isPlain = (mesh: THREE.Object3D): mesh is THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial> =>
    mesh instanceof THREE.Mesh && !mesh.children.length
  const alike = Map.groupBy(walls, ({ top, mesh }) => (isPlain(mesh) ? `${top} ${mesh.material.color.getHex()}` : mesh))
  return [...alike.values()].flatMap((group) => {
    const meshes = group.map(({ mesh }) => mesh).filter(isPlain)
    if (meshes.length < 2) return group
    const placed = meshes.map(({ geometry, position, rotation }) => geometry.rotateY(rotation.y).translate(position.x, 0, position.z))
    const mesh = new THREE.Mesh(mergeGeometries(placed)!, meshes[0]!.material)
    for (const geometry of placed) geometry.dispose()
    for (const { material } of meshes.slice(1)) material.dispose()
    mesh.scale.y = group[0]!.top
    mesh.position.y = group[0]!.top / 2
    mesh.castShadow = true
    mesh.receiveShadow = true
    return [{ top: group[0]!.top, mesh }]
  })
}

// A dashed line on the ground around a zone.
const outline = (points: Point[], color: number) => {
  const corners = [...points, points[0]!].map(({ x, y }) => new THREE.Vector3(x, 0.07, y))
  const line = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(corners),
    new THREE.LineDashedMaterial({ color, dashSize: 0.4, gapSize: 0.25 }),
  )
  return line.computeLineDistances()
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

// A marker beside the ivy, which alone is easy to miss.
const climbSign = (reach: number) => {
  const geometry = new THREE.ConeGeometry(0.45, 1.2, 4)
  const sign = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color: COLOURS.link }))
  sign.rotation.x = Math.PI
  sign.position.set(-reach, LEVEL_HEIGHT + 0.9, 0)
  return sign
}

// Ivy, for the infiltrator to climb.
const climbable = ({ from, to }: Link) => {
  const group = new THREE.Group()
  const middle = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 }
  for (let i = 0; i < 14; i++) {
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.34, 0.3), material(i % 3 ? COLOURS.ivy : COLOURS.ivyLight))
    leaf.position.set(0, 0.15 + (i / 14) * LEVEL_HEIGHT, Math.sin(i * 2.4) * 0.25)
    leaf.rotation.x = Math.sin(i * 1.7) * 0.6
    group.add(leaf)
  }
  group.add(climbSign(distance(from, to) / 2))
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
    const step = new THREE.Mesh(new THREE.BoxGeometry(length / steps, height, STAIRS_HALF * 2), material(COLOURS.link))
    step.position.set(((i + 0.5) / steps) * length, height / 2, 0)
    step.castShadow = true
    group.add(step)
  }
  group.position.set(from.x, 0, from.y)
  group.rotation.y = -Math.atan2(to.y - from.y, to.x - from.x)
  return group
}

// An airlock is drawn apart, since it changes during a mission.
const LINK_MESHES = { ladder, stairs, climb: climbable, airlock: () => new THREE.Group() }

const DOOR_HEIGHT = 1.1

// Shut across its opening, or swung aside once unlocked.
const lockedDoor = ({ a, b }: Segment, shut: boolean) => {
  const group = new THREE.Group()
  const leaf = boxAlong({ a, b }, DOOR_HEIGHT, 0.05, COLOURS.door)
  const length = distance(a, b)
  leaf.position.set(length / 2, DOOR_HEIGHT / 2, 0)
  leaf.rotation.y = 0
  group.add(leaf)
  if (shut) {
    const lock = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, 0.2), material(COLOURS.lock))
    lock.position.set(length - 0.2, 0.6, 0)
    group.add(lock)
  }
  group.position.set(a.x, 0, a.y)
  group.rotation.y = -Math.atan2(b.y - a.y, b.x - a.x) - (shut ? 0 : OPEN_ANGLE)
  return group
}
const OPEN_ANGLE = (100 * Math.PI) / 180

const doorsOf = (mission: Mission, { index, barriers }: Level) =>
  mission.locks
    .filter(({ level }) => level === index)
    .map(({ door }) =>
      lockedDoor(
        door,
        barriers.some(({ kind, a, b }) => kind === 'door' && distance(a, door.a) + distance(b, door.b) < 1e-6),
      ),
    )

// The panels and airlocks take the place of the wall they stand in.
const OPENING_HALF = 0.65
const PANEL_STRETCH = 2

const airlockOpenings = ({ links }: Mission, { index }: Level): Segment[] =>
  links
    .filter(({ kind, from }) => kind === 'airlock' && from.level === index)
    .map(({ from, to }) => {
      const middle = lerp(from, to, 0.5)
      const length = distance(from, to)
      const across = { x: ((to.y - from.y) / length) * OPENING_HALF, y: ((from.x - to.x) / length) * OPENING_HALF }
      return { a: { x: middle.x + across.x, y: middle.y + across.y }, b: { x: middle.x - across.x, y: middle.y - across.y } }
    })

// A drawing loaded into a group at once, its front turned inwards and its width that of the opening.
const panelModel = (name: string, { opening, inside }: Mission['panels'][number], onLoad: (copy: THREE.Object3D) => void) => {
  const group = new THREE.Group()
  const { a, b } = opening
  const middle = lerp(a, b, 0.5)
  group.position.set(middle.x, 0, middle.y)
  group.rotation.y = Math.atan2(inside.x - middle.x, inside.y - middle.y)
  void loadModel(name).then((model) => {
    const copy = model.clone(true)
    copy.scale.x = distance(a, b) / PANEL_STRETCH
    for (const mesh of meshesOf(copy)) {
      mesh.material = (mesh.material as THREE.Material).clone()
      mesh.castShadow = true
      mesh.receiveShadow = true
      mesh.userData.casts = true
      mesh.userData.shared = true
    }
    group.add(copy)
    onLoad(copy)
  })
  return group
}

// Whole, it is one unit high and stretched like a wall; blown, it keeps its own height.
const panelsOf = (mission: Mission, { index, barriers }: Level, onLoad: () => void) =>
  mission.panels
    .filter(({ level }) => level === index)
    .map((panel) => {
      const middle = lerp(panel.opening.a, panel.opening.b, 0.5)
      const isWhole = barriers.some((barrier) => barrier.kind === 'wall' && distanceToSegment(barrier, middle) < 0.05)
      if (!isWhole) return { top: null, mesh: panelModel('hull-panel-broken', panel, onLoad) }
      // Centred on its height, as walls are.
      const centred = (copy: THREE.Object3D) => {
        copy.position.y = -0.5
        onLoad()
      }
      return { top: LEVEL_HEIGHT, mesh: panelModel('hull-panel', panel, centred) }
    })

// What changes during a mission: fences are cut, doors unlocked, panels blown and rooms left without air.
const openablesOf = (mission: Mission, level: Level, onLoad: () => void) => {
  const { barriers } = level
  const group = new THREE.Group()
  const cold = breachedRooms(mission, level.index)
  const panels = panelsOf(mission, level, onLoad)
  const openings = [...mission.panels.filter((panel) => panel.level === level.index).map(({ opening }) => opening), ...airlockOpenings(mission, level)] // biome-ignore format: a list
  const raised: Wall[] = barriers
    .filter(({ kind }) => kind === 'wall')
    .flatMap((wall) => (openings.length ? withoutOpenings(wall, openings).map((segment) => ({ ...wall, ...segment })) : [wall]))
    .map((wall) => {
      const faces =
        mission.era === '2350'
          ? outerFaces(
              level.rooms.map(({ points }) => points),
              wall,
            )
          : []
      const plain = faces.length ? HULL_COLOUR : COLOURS.wall
      const color = boundsBreached(cold, lerp(wall.a, wall.b, 0.5)) ? COLOURS.coldWall : plain
      const mesh = boxAlong(wall, wall.top, WALL_HALF, wallMaterial(color, mission.era))
      if (faces.length) mesh.add(...hullCladding(wall, faces))
      return { top: wall.top, mesh }
    })
  for (const { top, mesh } of panels) {
    if (top === null) group.add(mesh)
    else raised.push({ top, mesh })
  }
  const walls = joined(raised)
  for (const door of doorsOf(mission, level)) group.add(door)
  for (const barrier of barriers) if (barrier.kind === 'fence') group.add(fenceAlong(barrier))
  for (const { mesh } of walls) group.add(mesh)
  group.traverse((object) => {
    object.userData.casts = object.castShadow
  })
  // A dark veil over the floor of each room without air, which `view` shows or hides rather than fades.
  const veils = cold.map(({ points }) => {
    const veil = slab(points, new THREE.MeshBasicMaterial({ color: COLOURS.coldFloor, transparent: true, opacity: 0.5, depthWrite: false }), 0.042) // biome-ignore format: a call
    veil.userData.blended = true
    return veil
  })
  if (veils.length) group.add(...veils)
  return { group, walls, veils, cold }
}

const release = (group: THREE.Group) =>
  group.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return
    // The geometry of a model is shared with the other copies.
    if (!object.userData.shared) object.geometry.dispose()
    ;(object.material as THREE.Material).dispose()
  })

export interface LevelMesh {
  group: THREE.Group
  // Shows the level as seen while `viewed` is the level in view.
  // `tall` leaves the walls of that level whole.
  view: (viewed: number, tall?: boolean) => void
  // Shows the fences, doors, panels and rooms as they are now that some were cut, unlocked or blown.
  refence?: (level: Level, mission: Mission) => void
  // Shows what changes while the mission is otherwise the same: who is in the airlocks, and whether they are locked.
  update?: (world: World) => void
}

export const fade = (group: THREE.Group, opacity: number) =>
  group.traverse((object) => {
    if (!(object instanceof THREE.Mesh) || object.userData.blended) return
    const own = object.material as THREE.Material
    own.transparent = opacity < 1
    own.opacity = opacity
    own.depthWrite = opacity === 1
    object.castShadow = opacity === 1 && object.userData.casts
  })

export const createLevelMesh = (level: Level, mission: Mission): LevelMesh => {
  const group = new THREE.Group()
  group.position.y = level.base
  const outdoors = level.index === 0
  for (const points of level.floors) {
    if (isWatchtower(mission, level, points)) continue
    for (const piece of openedOver(points, mission, level.index)) {
      group.add(slab(piece, outdoors ? mission.ground : 'concrete', 0, outdoors ? 0 : SLAB))
    }
  }
  level.surfaces.forEach(({ kind, points }, i) => {
    const lift = 0.005 + (0.02 * i) / level.surfaces.length
    if (outdoors) group.add(outdoorSurface(points, kind, lift, mission))
    else for (const piece of openedOver(points, mission, level.index)) group.add(slab(piece, kind, lift))
  })
  for (const { points, floor } of level.rooms) {
    for (const piece of openedOver(points, mission, level.index)) group.add(slab(piece, floor, 0.03))
  }
  const exitOf = ({ extraction }: Mission) =>
    extraction.level === level.index ? slab(extraction.points, COLOURS.extraction, 0.035) : new THREE.Group()
  // An event may move it.
  let shownExit = mission.extraction
  let exit: THREE.Object3D = exitOf(mission)
  group.add(exit)

  for (const objective of mission.objectives) {
    if ((objective.kind === 'reach' || objective.kind === 'escort') && objective.level === level.index)
      group.add(outline(pointsOf(objective.shape), COLOURS.reach))
  }
  for (const zone of mission.restricted) if (zone.level === level.index) group.add(outline(zone.points, COLOURS.restricted))

  let opacity = 1
  // What arrives late is faded like the rest.
  const catchUp = () => fade(group, opacity)
  let openables = openablesOf(mission, level, catchUp)
  group.add(openables.group)
  for (const link of mission.links) {
    if (link.from.level === level.index) group.add(LINK_MESHES[link.kind](link))
  }
  group.traverse((object) => {
    object.userData.casts = object.castShadow
  })
  const airlocks = createAirlocks(mission, level.index, catchUp)
  group.add(airlocks.group)
  const alarms: Placed[] = mission.alarms
    .filter((alarm) => alarm.level === level.index)
    .map(({ x, y }) => ({ model: 'alarm', x, y, turn: 0 }))
  const furniture = level.furniture.map((piece) => ({ ...piece, model: inEra(piece.model, mission.era) }))
  const stations: Placed[] = mission.airStations
    .filter((station) => station.level === level.index)
    .map(({ x, y }) => ({ model: 'air-station', x, y, turn: 0 }))
  let props: THREE.Group | null = null
  void createProps([...furniture, ...alarms, ...stations]).then((made) => {
    props = made
    if (mission.airRooms) chill(props, openables.cold)
    fade(props, opacity)
    group.add(props)
  })

  return {
    group,
    refence: (cut, now) => {
      if (now.extraction !== shownExit) {
        shownExit = now.extraction
        group.remove(exit)
        exit = exitOf(now)
        group.add(exit)
        catchUp()
      }
      group.remove(openables.group)
      release(openables.group)
      openables = openablesOf(now, cut, catchUp)
      group.add(openables.group)
      if (props && now.airRooms) chill(props, openables.cold)
    },
    update: mission.links.some(({ kind }) => kind === 'airlock') ? airlocks.update : undefined,
    view: (viewed, tall) => {
      opacity = level.index > viewed ? 0.16 : 1
      fade(group, opacity)
      for (const veil of openables.veils) veil.visible = level.index <= viewed
      for (const { top, mesh } of openables.walls) {
        // Just short of the floor above, which would otherwise show their tops.
        const height = level.index < viewed ? top - 0.02 : tall ? top : Math.min(top, CUT_HEIGHT)
        mesh.scale.y = height
        mesh.position.y = height / 2
      }
    },
  }
}

// The ceilings of the rooms that have no floor above them, seen only from higher up.
export const createCeilings = (mission: Mission): LevelMesh[] =>
  mission.levels.map((level) => {
    const group = new THREE.Group()
    group.position.y = level.base + LEVEL_HEIGHT - 0.02
    for (const { points } of level.rooms) {
      for (const piece of openedOver(points, mission, level.index + 1)) {
        group.add(slab(piece, COLOURS.ceiling, 0, SLAB - 0.04))
      }
    }
    return {
      group,
      view: (viewed) => {
        group.visible = level.index < viewed
      },
    }
  })
