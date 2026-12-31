import * as THREE from 'three'
import type { Mission } from '../shared/mission/compile'
import type { Spot } from '../shared/mission/schema'
import { bodyAt, heightOf } from '../shared/world/body'
import { Figure, type PasserLook } from './figure'
import { meshesOf } from './models'

const LOOKS: PasserLook[] = ['passer-coat', 'passer-dress', 'passer-worker']
// A pistol is part of every model, and nobody here draws one.
const GEAR = ['pistol', 'rifle', 'knife']
const HIDDEN = new THREE.Matrix4().makeScale(0, 0, 0)

const isShown = (mesh: THREE.Object3D): boolean => {
  for (let each: THREE.Object3D | null = mesh; each; each = each.parent) if (!each.visible || GEAR.includes(each.name)) return false
  return true
}

// How someone carries themself.
export interface Gait {
  // Above 1, shorter and quicker steps.
  stride: number
  stoop: number
  sway: number
  height: number
}

// In the order of the ways of walking of the strollers.
export const GAITS: Gait[] = [
  // Ambling.
  { stride: 0.85, stoop: 0, sway: 0.03, height: 1 },
  // Small quick steps.
  { stride: 1.45, stoop: 0.05, sway: 0.01, height: 0.93 },
  // Rolling.
  { stride: 0.9, stoop: 0, sway: 0.1, height: 1.05 },
  // Old and bent.
  { stride: 1.2, stoop: 0.24, sway: 0.04, height: 0.9 },
  // Upright and long-legged.
  { stride: 0.75, stoop: -0.05, sway: 0.015, height: 1.08 },
  // Children: trotting, then skipping.
  { stride: 1.8, stoop: 0, sway: 0.04, height: 0.62 },
  { stride: 1.5, stoop: -0.04, sway: 0.12, height: 0.54 },
]

export interface Walking extends Spot {
  facing: number
  moving: boolean
  gait?: number
}

interface Member {
  figure: Figure
  // Empty until the model has arrived.
  parts: THREE.Mesh[]
}

const SWAY_RATE = 5

const lean = (group: THREE.Group, { stoop, sway, height }: Gait, phase: number): void => {
  // Turned before being tilted, so that both tilts stay their own whichever way they face.
  group.rotation.order = 'YXZ'
  group.rotation.x = stoop
  group.rotation.z = Math.sin(phase * SWAY_RATE) * sway
  group.scale.setScalar(height)
}

// The passers-by, posed as anyone else but drawn in one call for each part of each look, however many they are.
export class Passers {
  readonly group = new THREE.Group()
  private readonly members: Member[]
  private readonly drawn = new Map<PasserLook, THREE.InstancedMesh[]>()
  private readonly counts: Map<PasserLook, number>

  constructor(total: number, era: Mission['era']) {
    this.members = Array.from({ length: total }, (_, i) => ({
      figure: new Figure(LOOKS[i % LOOKS.length]!, era, i * 7.3),
      parts: [],
    }))
    this.counts = new Map(LOOKS.map((look, first) => [look, Math.ceil((total - first) / LOOKS.length)]))
  }

  update(passers: Walking[], viewed: number, time: number): void {
    passers.forEach((passer, i) => {
      const member = this.members[i]!
      const { figure } = member
      const gait = passer.gait === undefined ? undefined : GAITS[passer.gait]
      if (gait) figure.stride = gait.stride
      figure.pose({ ...bodyAt(passer, passer.facing), z: heightOf(passer.level), moving: passer.moving }, 'stand', false, time)
      if (!member.parts.length) member.parts = meshesOf(figure.group).filter(isShown)
      if (!member.parts.length) return
      if (gait) lean(figure.group, gait, passer.moving ? time * gait.stride : 0)
      figure.group.updateMatrixWorld(true)
      const look = LOOKS[i % LOOKS.length]!
      const meshes = this.drawn.get(look) ?? this.add(look, member.parts)
      const place = Math.floor(i / LOOKS.length)
      meshes.forEach((mesh, part) => {
        mesh.setMatrixAt(place, passer.level <= viewed ? member.parts[part]!.matrixWorld : HIDDEN)
        mesh.instanceMatrix.needsUpdate = true
      })
    })
  }

  private add(look: PasserLook, parts: THREE.Mesh[]): THREE.InstancedMesh[] {
    const meshes = parts.map(({ geometry, material }) => {
      const mesh = new THREE.InstancedMesh(geometry, material, this.counts.get(look)!)
      for (let i = 0; i < mesh.count; i++) mesh.setMatrixAt(i, HIDDEN)
      mesh.castShadow = true
      // Its bounds would be those of where they first stood.
      mesh.frustumCulled = false
      return mesh
    })
    this.group.add(...meshes)
    this.drawn.set(look, meshes)
    return meshes
  }
}
