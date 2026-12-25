import * as THREE from 'three'
import { insideAny } from '../shared/geometry/polygon'
import type { Mission } from '../shared/mission/compile'
import { canSee } from '../shared/space/sight'
import { SIGHT_RANGE } from '../shared/world/rules'
import { chestAt, eyeOf, type Specialist } from '../shared/world/world'

const SAMPLE = 0.5

// The ground a specialist sees, on every level: where someone standing would be visible to them.
export class VisibleArea {
  readonly mesh: THREE.InstancedMesh
  private readonly matrix = new THREE.Matrix4()

  constructor(private readonly mission: Mission) {
    const geometry = new THREE.PlaneGeometry(SAMPLE * 0.8, SAMPLE * 0.8).rotateX(-Math.PI / 2)
    const material = new THREE.MeshBasicMaterial({ color: 0xffe9a0, transparent: true, opacity: 0.34, depthWrite: false })
    this.mesh = new THREE.InstancedMesh(geometry, material, ((SIGHT_RANGE * 2) / SAMPLE + 1) ** 2 * mission.levels.length)
    this.mesh.frustumCulled = false
    this.mesh.visible = false
  }

  update(who: Specialist, viewed: number): void {
    const eye = eyeOf(who)
    let count = 0
    for (const { index, base, floors } of this.mission.levels) {
      if (index > viewed) continue
      for (
        let y = Math.max(SAMPLE / 2, this.snap(who.y - SIGHT_RANGE));
        y < Math.min(this.mission.height, who.y + SIGHT_RANGE);
        y += SAMPLE
      ) {
        for (
          let x = Math.max(SAMPLE / 2, this.snap(who.x - SIGHT_RANGE));
          x < Math.min(this.mission.width, who.x + SIGHT_RANGE);
          x += SAMPLE
        ) {
          if (!insideAny(floors, { x, y })) continue
          if (!canSee(this.mission, eye, chestAt({ level: index, x, y }), SIGHT_RANGE)) continue
          this.mesh.setMatrixAt(count++, this.matrix.makeTranslation(x, base + 0.05, y))
        }
      }
    }
    this.mesh.count = count
    this.mesh.instanceMatrix.needsUpdate = true
  }

  private snap(value: number): number {
    return Math.floor(value / SAMPLE) * SAMPLE + SAMPLE / 2
  }
}
