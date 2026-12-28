import * as THREE from 'three'
import { isInVacuum, type Mission } from '../shared/mission/compile'
import type { Spot } from '../shared/mission/schema'

// Drawn at one cell and scaled to the reach of the noise, hence so thin.
export const noiseRing = () => {
  const geometry = new THREE.RingGeometry(0.985, 1, 64).rotateX(-Math.PI / 2)
  const material = new THREE.MeshBasicMaterial({ color: 0x9cc7ff, transparent: true, depthWrite: false })
  return new THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>(geometry, material)
}

export const DASHES = 28

// The ring of a noise nobody can hear.
export const dashedRing = (): THREE.BufferGeometry => {
  const corners: number[] = []
  for (let i = 0; i < DASHES; i++) {
    const arc = new THREE.RingGeometry(0.975, 1, 3, 1, (i * Math.PI * 2) / DASHES, Math.PI / DASHES)
    const piece = arc.rotateX(-Math.PI / 2).toNonIndexed()
    corners.push(...(piece.getAttribute('position').array as Float32Array))
    piece.dispose()
    arc.dispose()
  }
  return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(corners, 3))
}

export const isUnheard = (mission: Mission, noise: Spot): boolean => isInVacuum(mission, noise)
