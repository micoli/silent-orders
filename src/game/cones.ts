import * as THREE from 'three'
import { radians } from '../shared/geometry/angle'
import type { Mission } from '../shared/mission/compile'
import { MAX_GUARDS, MAX_MACHINES } from '../shared/mission/schema'
import { visibleStretches } from '../shared/space/stretches'
import { coneOf, type Guard, guardEye, TOUCHING } from '../shared/world/guard'
import { CHEST, CLOSE } from '../shared/world/rules'

const RAYS = 28
// For the rest of the turn, where a guard only notices who is right beside them.
const SIDE_RAYS = 116
const FLOATS_PER_PIECE = 18
const CAPACITY = (MAX_GUARDS + MAX_MACHINES) * (RAYS * 6 + SIDE_RAYS * 2) * FLOATS_PER_PIECE
const LIFT = 0.05
// With more cones than this, they are redrawn ten times a second instead of at every frame.
const MANY = 6
const REST_SECONDS = 0.1

const zoneMesh = (color: number, opacity: number) => {
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(CAPACITY), 3).setUsage(THREE.DynamicDrawUsage))
  const material = new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide })
  const mesh = new THREE.Mesh(geometry, material)
  mesh.frustumCulled = false
  mesh.renderOrder = 1
  return { mesh, used: 0 }
}

// What guards would notice of a specialist, drawn on the ground of each level: for who crawls, the far zone is harmless and low cover hides.
export class Cones {
  private readonly near = zoneMesh(0xff5a3c, 0.38)
  private readonly far = zoneMesh(0xf0c04a, 0.24)
  private age = Number.POSITIVE_INFINITY
  private drawn = ''

  // As it is now, since an open door hides nothing.
  constructor(public mission: Mission) {}

  get meshes(): THREE.Mesh[] {
    return [this.near.mesh, this.far.mesh]
  }

  update(guards: Guard[], viewed: number, crawling: boolean, seconds: number): void {
    this.age += seconds
    const key = `${guards.map(({ id }) => id)}|${viewed}|${crawling}`
    if (key === this.drawn && guards.length > MANY && this.age < REST_SECONDS) return
    this.age = 0
    this.drawn = key
    this.near.used = 0
    this.far.used = 0
    const chest = crawling ? CHEST.crawling : CHEST.standing
    for (const guard of guards) {
      const eye = guardEye(guard)
      const { near, far, degrees } = coneOf(guard)
      const wedge = radians(degrees) / RAYS
      for (let i = 0; i < RAYS; i++) {
        const angle = guard.facing + (i + 0.5 - RAYS / 2) * wedge
        for (let level = 0; level <= viewed; level++) {
          for (const [from, to] of visibleStretches(this.mission, eye, angle, level, chest, crawling ? near : far)) {
            const height = this.mission.levels[level]!.base + LIFT
            this.piece(this.near, guard, angle, wedge, height, from, Math.min(to, near))
            this.piece(this.far, guard, angle, wedge, height, Math.max(from, near), to)
          }
        }
      }
      if (guard.level <= viewed && !guard.machine) this.drawAround(guard, chest, crawling ? TOUCHING : CLOSE)
    }
    for (const { mesh, used } of [this.near, this.far]) {
      mesh.geometry.setDrawRange(0, used / 3)
      mesh.geometry.getAttribute('position').needsUpdate = true
    }
  }

  private drawAround(guard: Guard, chest: number, range: number): void {
    const height = this.mission.levels[guard.level]!.base + LIFT
    const cone = radians(coneOf(guard).degrees)
    const wedge = (Math.PI * 2 - cone) / SIDE_RAYS
    for (let i = 0; i < SIDE_RAYS; i++) {
      const angle = guard.facing + cone / 2 + (i + 0.5) * wedge
      for (const [from, to] of visibleStretches(this.mission, guardEye(guard), angle, guard.level, chest, range)) {
        this.piece(this.near, guard, angle, wedge, height, from, Math.min(to, TOUCHING))
        this.piece(this.far, guard, angle, wedge, height, Math.max(from, TOUCHING), to)
      }
    }
  }

  private piece(
    zone: { mesh: THREE.Mesh; used: number },
    { x, y }: Guard,
    angle: number,
    wedge: number,
    z: number,
    from: number,
    to: number,
  ): void {
    if (to <= from || zone.used + FLOATS_PER_PIECE > CAPACITY) return
    const positions = (zone.mesh.geometry.getAttribute('position') as THREE.BufferAttribute).array as Float32Array
    const corner = (side: number, reach: number) => {
      const at = angle + (side * wedge) / 2
      positions.set([x + Math.cos(at) * reach, z, y + Math.sin(at) * reach], zone.used)
      zone.used += 3
    }
    corner(-1, from)
    corner(-1, to)
    corner(1, to)
    corner(-1, from)
    corner(1, to)
    corner(1, from)
  }
}
