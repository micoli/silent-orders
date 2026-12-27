import * as THREE from 'three'

type Sway = (time: number) => readonly [x: number, y: number, z: number]

const { sin, max } = Math

// Turns of the joints of the animals, around the pivots of `tools/props/beasts.ts`.
export const SWAYS: Record<string, Sway> = {
  // Looks around, and now and then lowers its head to graze.
  neck: (time) => [max(0, sin(time * 0.23)) ** 8 * 0.55 + sin(time * 1.3) * 0.02, sin(time * 0.37) ** 3 * 0.35, 0],
  // Swats flies in bursts.
  tail: (time) => [0.05, 0, sin(time * 7) * max(0, sin(time * 0.6)) ** 3 * 0.45],
}

const turn = new THREE.Matrix4()
const euler = new THREE.Euler()
const posed = new THREE.Matrix4()

// Moves every instance around the pivot of its joint, each animal in its own time.
export const sway = (instances: THREE.InstancedMesh, placed: THREE.Matrix4[], pivot: THREE.Matrix4, motion: Sway) => {
  instances.onBeforeRender = () => {
    const time = performance.now() / 1000
    placed.forEach((at, i) => {
      turn.makeRotationFromEuler(euler.set(...motion(time + i * 7.3)))
      instances.setMatrixAt(i, posed.multiplyMatrices(at, pivot).multiply(turn))
    })
    instances.instanceMatrix.needsUpdate = true
  }
}
