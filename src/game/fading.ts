import * as THREE from 'three'
import { meshesOf } from './models'

// Makes a model fade, and shows as plain what is only remembered, so that nobody takes a memory for the real thing.
export class Fading {
  private readonly materials: THREE.Material[] = []
  private readonly meshes: THREE.Mesh[] = []
  private readonly memory = new THREE.MeshBasicMaterial({ color: 0x2f6fff, transparent: true })
  private opacity = 1
  private isMemory = false

  // Takes over a model that nobody else uses.
  dress(model: THREE.Object3D): void {
    this.dispose()
    for (const mesh of meshesOf(model)) {
      const material = (mesh.material as THREE.Material).clone()
      mesh.material = material
      mesh.castShadow = true
      this.materials.push(material)
      this.meshes.push(mesh)
    }
    this.apply()
  }

  fade(opacity: number, isMemory: boolean): void {
    if (opacity === this.opacity && isMemory === this.isMemory) return
    this.opacity = opacity
    this.isMemory = isMemory
    this.apply()
  }

  private apply(): void {
    for (const material of this.materials) {
      const transparent = this.opacity < 1
      if (material.transparent !== transparent) material.needsUpdate = true
      material.transparent = transparent
      material.opacity = this.opacity
    }
    this.memory.opacity = this.opacity
    this.meshes.forEach((mesh, i) => {
      mesh.material = this.isMemory ? this.memory : this.materials[i]!
      mesh.castShadow = !this.isMemory
    })
  }

  dispose(): void {
    for (const material of this.materials) material.dispose()
    this.materials.length = 0
    this.meshes.length = 0
    this.memory.dispose()
  }
}
