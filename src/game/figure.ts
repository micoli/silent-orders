import * as THREE from 'three'
import type { GuardKind, SpecialistKind } from '../shared/mission/schema'
import type { Body } from '../shared/world/body'

interface Look {
  coat: number
  hat: number
  armed?: boolean
}

const LOOKS: Record<SpecialistKind | GuardKind, Look> = {
  infiltrator: { coat: 0x3f6b52, hat: 0x24382d },
  marksman: { coat: 0x6b6a3f, hat: 0x3a3922 },
  sapper: { coat: 0x9a5a34, hat: 0x5a3018 },
  diver: { coat: 0x2f4f6e, hat: 0x1a2c3f },
  spy: { coat: 0x5c5468, hat: 0x2f2a38 },
  technician: { coat: 0x4a6f7a, hat: 0xc59a3a },
  sentry: { coat: 0x857a5c, hat: 0x4d452f, armed: true },
  patroller: { coat: 0x857a5c, hat: 0x4d452f, armed: true },
  officer: { coat: 0x6f6650, hat: 0xa8322a, armed: true },
}

const BODY = new THREE.CylinderGeometry(0.2, 0.27, 0.8, 7)
const HEAD = new THREE.IcosahedronGeometry(0.19, 1)
const HAT = new THREE.CylinderGeometry(0.19, 0.22, 0.14, 8)
const NOSE = new THREE.BoxGeometry(0.12, 0.08, 0.08)
const GUN = new THREE.BoxGeometry(0.55, 0.08, 0.08)
const SKIN = 0xe0b48c
const SHOULDER = 1.15

export type Posture = 'standing' | 'low' | 'carried'

export class Figure {
  readonly group = new THREE.Group()
  private readonly posture = new THREE.Group()
  private readonly materials: THREE.MeshLambertMaterial[] = []

  constructor(kind: SpecialistKind | GuardKind) {
    const { coat, hat, armed } = LOOKS[kind]
    this.add(BODY, coat, 0, 0.45)
    this.add(HEAD, SKIN, 0, 1)
    this.add(HAT, hat, 0, 1.15)
    this.add(NOSE, SKIN, 0.2, 1)
    if (armed) this.add(GUN, 0x22221f, 0.25, 0.62, 0.14)
    this.group.add(this.posture)
  }

  private add(geometry: THREE.BufferGeometry, color: number, x: number, y: number, z = 0): void {
    const material = new THREE.MeshLambertMaterial({ color })
    const mesh = new THREE.Mesh(geometry, material)
    mesh.position.set(x, y, z)
    mesh.castShadow = true
    this.materials.push(material)
    this.posture.add(mesh)
  }

  pose({ x, y, z, facing, moving }: Body, posture: Posture, time: number): void {
    const carried = posture === 'carried'
    this.group.position.set(x, z + (carried ? SHOULDER : 0), y)
    this.group.rotation.y = -(carried ? facing + Math.PI / 2 : facing)
    const flat = posture !== 'standing'
    this.posture.rotation.z = flat ? -Math.PI / 2 : 0
    this.posture.position.set(flat ? -0.5 : 0, flat ? 0.25 : moving ? Math.abs(Math.sin(time * 11)) * 0.07 : 0, 0)
  }

  // A guard out of sight, drawn where the team last saw them.
  remember(remembered: boolean): void {
    for (const material of this.materials) {
      material.transparent = remembered
      material.opacity = remembered ? 0.35 : 1
    }
  }

  dispose(): void {
    for (const material of this.materials) material.dispose()
  }
}
