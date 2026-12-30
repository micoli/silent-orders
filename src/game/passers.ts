import * as THREE from 'three'
import type { Mission } from '../shared/mission/compile'
import { bodyAt, heightOf } from '../shared/world/body'
import type { Passer } from '../shared/world/crowd'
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

interface Member {
  figure: Figure
  // Empty until the model has arrived.
  parts: THREE.Mesh[]
}

// The passers-by, posed as anyone else but drawn in one call for each part of each look, however many they are.
export class Passers {
  readonly group = new THREE.Group()
  private readonly members: Member[]
  private readonly drawn = new Map<PasserLook, THREE.InstancedMesh[]>()
  private readonly counts: Map<PasserLook, number>

  constructor({ crowds, era }: Mission) {
    const total = crowds.reduce((sum, { members }) => sum + members, 0)
    this.members = Array.from({ length: total }, (_, i) => ({
      figure: new Figure(LOOKS[i % LOOKS.length]!, era, i * 7.3),
      parts: [],
    }))
    this.counts = new Map(LOOKS.map((look, first) => [look, Math.ceil((total - first) / LOOKS.length)]))
  }

  update(passers: Passer[], viewed: number, time: number): void {
    passers.forEach((passer, i) => {
      const member = this.members[i]!
      const { figure } = member
      figure.pose({ ...bodyAt(passer, passer.facing), z: heightOf(passer.level), moving: passer.moving }, 'stand', false, time)
      if (!member.parts.length) member.parts = meshesOf(figure.group).filter(isShown)
      if (!member.parts.length) return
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
