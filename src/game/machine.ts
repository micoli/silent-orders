import * as THREE from 'three'
import { heightOf } from '../shared/world/body'
import type { Guard } from '../shared/world/guard'
import { Fading } from './fading'
import { loadModel } from './models'

// Of the drone, below its eye.
const HANGS = 0.9
const BROKEN_TILT = { camera: 0.35, drone: 0.5 }

// A camera, a drone or a vehicle: it only moves as a whole.
export class Machine {
  readonly group = new THREE.Group()
  private readonly fading = new Fading()

  constructor(model: string) {
    void loadModel(model).then((shared) => {
      const own = shared.clone()
      this.fading.dress(own)
      this.group.add(own)
    })
  }

  place({ x, y, facing }: { x: number; y: number; facing: number }, z: number): void {
    this.group.position.set(x, z, y)
    this.group.rotation.set(0, Math.PI / 2 - facing, 0)
  }

  pose({ kind, level, z, condition, ...at }: Guard, time: number): void {
    const isUp = condition === 'up'
    const hovers = kind === 'drone' && isUp
    this.place(at, hovers ? z + HANGS + Math.sin(time * 2) * 0.05 : heightOf(level))
    if (!isUp) this.group.rotation.z = BROKEN_TILT[kind === 'drone' ? 'drone' : 'camera']
  }

  fade(opacity: number, isMemory = false): void {
    this.fading.fade(opacity, isMemory)
  }

  dispose(): void {
    this.fading.dispose()
  }
}
