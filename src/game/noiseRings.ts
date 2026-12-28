import * as THREE from 'three'
import { compartmentAt, isInVacuum, type Mission } from '../shared/mission/compile'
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

const TEXELS_PER_CELL = 4

// The compartment of each place, level after level down the image: its number plus one, 0 in the vacuum.
export const compartmentMask = (mission: Mission) => {
  const width = mission.width * TEXELS_PER_CELL
  const rows = mission.height * TEXELS_PER_CELL
  const height = rows * mission.levels.length
  const data = new Uint8Array(width * height)
  for (let i = 0; i < data.length; i++) {
    const row = Math.floor(i / width)
    const spot = {
      level: Math.floor(row / rows),
      x: ((i % width) + 0.5) / TEXELS_PER_CELL,
      y: ((row % rows) + 0.5) / TEXELS_PER_CELL,
    }
    data[i] = (compartmentAt(mission, spot) ?? -1) + 1
  }
  return { data, width, height }
}

// Keeps the rings of a mission without air inside the compartment their noise was made in.
export class RingClip {
  private readonly texture: THREE.DataTexture
  private readonly size = { value: new THREE.Vector3() }
  private readonly kept = new Map<THREE.Material, { compartment: { value: number }; level: { value: number } }>()
  private mission: Mission

  constructor(mission: Mission, materials: THREE.Material[]) {
    this.mission = mission
    const { data, width, height } = compartmentMask(mission)
    this.texture = new THREE.DataTexture(data, width, height, THREE.RedFormat)
    this.texture.needsUpdate = true
    this.size.value.set(mission.width, mission.height, mission.levels.length)
    for (const material of materials) this.clip(material)
  }

  private clip(material: THREE.Material): void {
    const own = { compartment: { value: 0 }, level: { value: 0 } }
    this.kept.set(material, own)
    material.customProgramCacheKey = () => 'clipped-ring'
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, { rooms: { value: this.texture }, plan: this.size, ...own })
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec2 planAt;')
        .replace('#include <project_vertex>', '#include <project_vertex>\nplanAt = (modelMatrix * vec4(transformed, 1.0)).xz;')
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          varying vec2 planAt;
          uniform sampler2D rooms;
          uniform vec3 plan;
          uniform float compartment;
          uniform float level;`,
        )
        .replace(
          '#include <map_fragment>',
          `#include <map_fragment>
          if (compartment > 0.5) {
            vec2 at = planAt / plan.xy;
            if (abs(texture2D(rooms, vec2(at.x, (at.y + level) / plan.z)).r * 255.0 - compartment) > 0.5) discard;
          }`,
        )
    }
  }

  // Once a breach has emptied a compartment.
  show(mission: Mission): void {
    if (mission === this.mission) return
    this.mission = mission
    ;(this.texture.image.data as Uint8Array).set(compartmentMask(mission).data)
    this.texture.needsUpdate = true
  }

  // A noise of the vacuum, drawn dashed, is left whole.
  keep(material: THREE.Material, noise: Spot): void {
    const own = this.kept.get(material)!
    own.compartment.value = (compartmentAt(this.mission, noise) ?? -1) + 1
    own.level.value = noise.level
  }

  dispose(): void {
    this.texture.dispose()
  }
}
