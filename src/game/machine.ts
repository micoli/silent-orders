import * as THREE from 'three'
import { heightOf } from '../shared/world/body'
import type { Guard } from '../shared/world/guard'
import { DOG_JOINTS, type DogStance, dogPoseOf } from './dogPose'
import { Fading } from './fading'
import { loadModel } from './models'

// Of the drone, below its eye.
const HANGS = 0.9
const BROKEN_TILT = { camera: 0.35, drone: 0.5 }

// Of a dog: how high it is carried, and how long it stands still before it sits.
const SHOULDERED = 1.35
const SITS_AFTER = 3
// It stands on what it eats: drawn backing off until its muzzle is over it.
const BACKS_OFF = 0.55
const BACKS_OFF_SECONDS = 0.3

// A dog, a camera, a drone or a vehicle: it only moves as a whole.
export class Machine {
  readonly group = new THREE.Group()
  private readonly fading = new Fading()
  private stoodAt: number | null = null
  private ateAt: number | null = null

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

  pose(guard: Guard, time: number, isEating = false): void {
    if (guard.kind === 'dog') return this.lay(guard, time, isEating)
    const { kind, level, z, condition, ...at } = guard
    const isUp = condition === 'up'
    const hovers = kind === 'drone' && isUp
    this.place(at, hovers ? z + HANGS + Math.sin(time * 2) * 0.05 : heightOf(level))
    if (!isUp) this.group.rotation.z = BROKEN_TILT[kind === 'drone' ? 'drone' : 'camera']
  }

  private lay({ z, condition, carried, moving, state, ...at }: Guard, time: number, isEating: boolean): void {
    this.place(at, z + (carried ? SHOULDERED : 0))
    const isStill = condition === 'up' && !moving && state === 'calm'
    this.stoodAt = isStill ? (this.stoodAt ?? time) : null
    this.ateAt = isEating ? (this.ateAt ?? time) : null
    const backed = this.ateAt === null ? 0 : BACKS_OFF * Math.min(1, (time - this.ateAt) / BACKS_OFF_SECONDS)
    this.strike(isEating ? 'eat' : this.dogStanceOf({ condition, moving, state }, time), time, backed)
  }

  private dogStanceOf({ condition, moving, state }: Pick<Guard, 'condition' | 'moving' | 'state'>, time: number): DogStance {
    if (condition !== 'up') return 'asleep'
    if (moving) return 'walk'
    if (state === 'alert') return 'attack'
    return this.stoodAt !== null && time - this.stoodAt > SITS_AFTER ? 'sit' : 'idle'
  }

  private strike(stance: DogStance, time: number, backed: number): void {
    const { body, joints } = dogPoseOf(stance, time)
    const hips = this.group.getObjectByName('body')
    if (!hips) return
    hips.position.set(0, body.y, body.z - backed)
    hips.rotation.set(0, 0, body.roll)
    for (const joint of DOG_JOINTS) this.group.getObjectByName(joint)?.rotation.set(...joints[joint])
  }

  fade(opacity: number, isMemory = false): void {
    this.fading.fade(opacity, isMemory)
  }

  dispose(): void {
    this.fading.dispose()
  }
}
