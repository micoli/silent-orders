import * as THREE from 'three'
import { insideAny } from '../shared/geometry/polygon'
import type { Mission } from '../shared/mission/compile'
import { canSee } from '../shared/space/sight'
import { RIFLE } from '../shared/world/rules'
import { chestAt, eyeOf, type Specialist, sightOf } from '../shared/world/specialist'

const SAMPLE = 0.5
const SAMPLES_PER_FRAME = 700

const snap = (value: number) => Math.floor(value / SAMPLE) * SAMPLE + SAMPLE / 2

// The ground a specialist sees, on every level: where someone standing would be visible to them. Worked out over a few frames.
export class VisibleArea {
  readonly mesh: THREE.InstancedMesh
  private readonly matrix = new THREE.Matrix4()
  private scan: Generator<void> | null = null

  constructor(public mission: Mission) {
    const geometry = new THREE.PlaneGeometry(SAMPLE * 0.8, SAMPLE * 0.8).rotateX(-Math.PI / 2)
    const material = new THREE.MeshBasicMaterial({ color: 0xffe9a0, transparent: true, opacity: 0.34, depthWrite: false })
    this.mesh = new THREE.InstancedMesh(geometry, material, ((RIFLE.sight * 2) / SAMPLE + 2) ** 2 * mission.levels.length)
    this.mesh.frustumCulled = false
    this.mesh.visible = false
  }

  update(who: Specialist, viewed: number): void {
    this.scan ??= this.sample(who, viewed)
    for (let i = 0; i < SAMPLES_PER_FRAME; i++) {
      if (!this.scan.next().done) continue
      this.scan = null
      return
    }
  }

  private *sample(who: Specialist, viewed: number): Generator<void> {
    const eye = eyeOf(who)
    const reach = sightOf(who)
    const seen: THREE.Vector3[] = []
    const { width, height, levels } = this.mission
    for (const { index, base, floors } of levels.slice(0, viewed + 1)) {
      for (let y = Math.max(SAMPLE / 2, snap(who.y - reach)); y < Math.min(height, who.y + reach); y += SAMPLE) {
        for (let x = Math.max(SAMPLE / 2, snap(who.x - reach)); x < Math.min(width, who.x + reach); x += SAMPLE) {
          yield
          if (!insideAny(floors, { x, y }) || !canSee(this.mission, eye, chestAt({ level: index, x, y }), reach)) continue
          seen.push(new THREE.Vector3(x, base + 0.05, y))
        }
      }
    }
    seen.forEach(({ x, y, z }, i) => this.mesh.setMatrixAt(i, this.matrix.makeTranslation(x, y, z)))
    this.mesh.count = seen.length
    this.mesh.instanceMatrix.needsUpdate = true
  }
}
