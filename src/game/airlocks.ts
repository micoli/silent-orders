import * as THREE from 'three'
import { distance } from '../shared/geometry/polygon'
import { isThrough, type Link, type Mission } from '../shared/mission/compile'
import type { Body } from '../shared/world/body'
import type { World } from '../shared/world/world'
import { isHeard } from '../sound/earshot'
import { loadModel, meshesOf } from './models'

// Where whoever is going through stands: near one end, whose hatch is then open, or between the two shut ones.
export type Occupancy = 'empty' | 'from' | 'middle' | 'to'

const HATCH_SHARE = 1 / 3

const stageOf = (link: Link, body: Body): Occupancy => {
  const share = distance(link.from, body) / distance(link.from, link.to)
  if (share < HATCH_SHARE) return 'from'
  return share > 1 - HATCH_SHARE ? 'to' : 'middle'
}

const isInside = (link: Link, body: Body) => body.climbed > 0 && isThrough(link, body)

// A guard is only shown going through when the team would hear them.
export const occupancyOf = (world: World, link: Link): Occupancy => {
  for (const who of world.specialists) if (isInside(link, who)) return stageOf(link, who)
  for (const guard of world.guards) if (isInside(link, guard) && isHeard(world, guard)) return stageOf(link, guard)
  return 'empty'
}

// The length of the model, two cells, and how far down an open hatch sinks.
const LENGTH = 2
const SUNK = 1.25

interface Shown {
  // Its place among the links of the mission, which locking does not change.
  link: number
  front: THREE.Object3D
  back: THREE.Object3D
  bar: THREE.Object3D
  beacon: THREE.Object3D
}

export const showAirlock = ({ front, back, bar, beacon }: Omit<Shown, 'link'>, locked: boolean, occupancy: Occupancy): void => {
  // The front of the model is at the `to` end.
  front.position.y = occupancy === 'to' ? -SUNK : 0
  back.position.y = occupancy === 'from' ? -SUNK : 0
  bar.visible = locked
  beacon.visible = occupancy !== 'empty'
}

export const airlockTransform = ({ from, to }: Link) => ({
  x: (from.x + to.x) / 2,
  z: (from.y + to.y) / 2,
  turn: Math.atan2(to.x - from.x, to.y - from.y),
  stretch: distance(from, to) / LENGTH,
})

export interface Airlocks {
  group: THREE.Group
  update: (world: World) => void
}

// The airlocks of a level; `onLoad` is called once they are there to be faded like the rest.
export const createAirlocks = (mission: Mission, level: number, onLoad: () => void): Airlocks => {
  const group = new THREE.Group()
  const links = mission.links.flatMap(({ kind, from }, i) => (kind === 'airlock' && from.level === level ? [i] : []))
  const shown: Shown[] = []
  const materials = new Map<THREE.Material, THREE.Material>()
  const own = (material: THREE.Material) => {
    const known = materials.get(material) ?? material.clone()
    materials.set(material, known)
    return known
  }
  if (links.length) {
    void loadModel('airlock').then((model) => {
      for (const link of links) {
        const copy = model.clone(true)
        const { x, z, turn, stretch } = airlockTransform(mission.links[link]!)
        copy.position.set(x, 0, z)
        copy.rotation.y = turn
        copy.scale.z = stretch
        for (const mesh of meshesOf(copy)) {
          mesh.material = own(mesh.material as THREE.Material)
          mesh.castShadow = true
          mesh.receiveShadow = true
          mesh.userData.casts = true
        }
        const part = (name: string) => copy.getObjectByName(name)!
        const parts = { front: part('hatch-front'), back: part('hatch-back'), bar: part('bar'), beacon: part('beacon') }
        showAirlock(parts, !!mission.links[link]!.locked, 'empty')
        shown.push({ link, ...parts })
        group.add(copy)
      }
      onLoad()
    })
  }
  return {
    group,
    update: (world) => {
      for (const each of shown) {
        const link = world.mission.links[each.link]!
        showAirlock(each, !!link.locked, occupancyOf(world, link))
      }
    },
  }
}
