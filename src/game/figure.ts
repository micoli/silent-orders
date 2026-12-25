import * as THREE from 'three'
import type { SpecialistKind } from '../shared/mission/schema'
import type { Specialist } from '../shared/world/world'

const COLOURS: Record<SpecialistKind, { coat: number; hat: number }> = {
  infiltrator: { coat: 0x3f6b52, hat: 0x24382d },
  marksman: { coat: 0x6b6a3f, hat: 0x3a3922 },
  sapper: { coat: 0x9a5a34, hat: 0x5a3018 },
  diver: { coat: 0x2f4f6e, hat: 0x1a2c3f },
  spy: { coat: 0x5c5468, hat: 0x2f2a38 },
  technician: { coat: 0x4a6f7a, hat: 0xc59a3a },
}

const BODY = new THREE.CylinderGeometry(0.2, 0.27, 0.8, 7)
const HEAD = new THREE.IcosahedronGeometry(0.19, 1)
const HAT = new THREE.CylinderGeometry(0.19, 0.22, 0.14, 8)
const NOSE = new THREE.BoxGeometry(0.12, 0.08, 0.08)

export interface Figure {
  group: THREE.Group
  pose: (who: Specialist, time: number) => void
}

export const createFigure = (kind: SpecialistKind): Figure => {
  const { coat, hat } = COLOURS[kind]
  const group = new THREE.Group()
  const posture = new THREE.Group()
  const add = (geometry: THREE.BufferGeometry, color: number, x: number, y: number) => {
    const mesh = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ color }))
    mesh.position.set(x, y, 0)
    mesh.castShadow = true
    posture.add(mesh)
  }
  add(BODY, coat, 0, 0.45)
  add(HEAD, 0xe0b48c, 0, 1)
  add(HAT, hat, 0, 1.15)
  add(NOSE, 0xe0b48c, 0.2, 1)
  group.add(posture)
  return {
    group,
    pose: ({ crawling, moving, climbed }, time) => {
      const flat = crawling && !climbed
      posture.rotation.z = flat ? -Math.PI / 2 : 0
      const bounce = moving ? Math.abs(Math.sin(time * 11)) * 0.07 : 0
      posture.position.set(flat ? -0.5 : 0, flat ? 0.25 : bounce, 0)
    },
  }
}
