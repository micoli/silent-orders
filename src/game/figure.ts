import * as THREE from 'three'
import type { GuardKind, MissionJson, SpecialistKind } from '../shared/mission/schema'
import type { Body } from '../shared/world/body'
import { loadModel, meshesOf } from './models'

export type Posture = 'standing' | 'low' | 'carried'

const SHOULDER = 1.35
const HALF_HEIGHT = 0.85
const THICKNESS = 0.16
const LIMBS = ['leg-left', 'leg-right', 'arm-left', 'arm-right'] as const
const STRIDE: Record<(typeof LIMBS)[number], number> = { 'leg-left': 0.6, 'leg-right': -0.6, 'arm-left': -0.45, 'arm-right': 0.3 }

const isGuard = (kind: SpecialistKind | GuardKind): kind is GuardKind => kind === 'sentry' || kind === 'patroller' || kind === 'officer'

const modelOf = (kind: SpecialistKind | GuardKind, era: MissionJson['era']) => {
  if (!isGuard(kind)) return kind
  return `${kind === 'officer' ? 'officer' : 'guard'}-${era}`
}

export class Figure {
  readonly group = new THREE.Group()
  private readonly posture = new THREE.Group()
  private readonly limbs = new Map<keyof typeof STRIDE, THREE.Object3D>()
  private readonly materials: THREE.Material[] = []
  private remembered = false
  private model = ''

  constructor(
    kind: SpecialistKind | GuardKind,
    private readonly era: MissionJson['era'],
  ) {
    this.group.add(this.posture)
    this.wear(kind)
  }

  // Also changes the outfit of someone who takes a uniform.
  wear(kind: SpecialistKind | GuardKind): void {
    const model = modelOf(kind, this.era)
    if (model === this.model) return
    this.model = model
    void loadModel(model).then((shared) => {
      if (model === this.model) this.dress(shared.clone())
    })
  }

  private dress(model: THREE.Object3D): void {
    this.dispose()
    this.posture.clear()
    for (const mesh of meshesOf(model)) {
      const material = (mesh.material as THREE.Material).clone()
      mesh.material = material
      mesh.castShadow = true
      this.materials.push(material)
    }
    for (const limb of LIMBS) this.limbs.set(limb, model.getObjectByName(limb)!)
    this.posture.add(model)
    this.fade()
  }

  pose({ x, y, z, facing, moving }: Body, posture: Posture, time: number): void {
    const carried = posture === 'carried'
    const flat = posture !== 'standing'
    this.group.position.set(x, z + (carried ? SHOULDER : 0), y)
    this.group.rotation.y = Math.PI / 2 - (carried ? facing + Math.PI / 2 : facing)
    this.posture.rotation.x = flat ? Math.PI / 2 : 0
    this.posture.position.set(0, flat ? THICKNESS : 0, flat ? -HALF_HEIGHT : 0)
    const swing = moving && !carried ? Math.sin(time * (flat ? 6 : 10)) : 0
    for (const [limb, object] of this.limbs) object.rotation.x = swing * STRIDE[limb] * (flat ? 0.5 : 1)
  }

  // A guard out of sight, drawn where the team last saw them.
  remember(remembered: boolean): void {
    if (remembered === this.remembered) return
    this.remembered = remembered
    this.fade()
  }

  private fade(): void {
    for (const material of this.materials) {
      material.transparent = this.remembered
      material.opacity = this.remembered ? 0.35 : 1
      material.needsUpdate = true
    }
  }

  dispose(): void {
    for (const material of this.materials) material.dispose()
    this.materials.length = 0
  }
}
