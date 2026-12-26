import * as THREE from 'three'
import { angleGap } from '../shared/geometry/angle'
import type { GuardKind, MissionJson, SpecialistKind } from '../shared/mission/schema'
import type { Body } from '../shared/world/body'
import { inEra } from './eras'
import { loadModel, meshesOf } from './models'
import { HIP, JOINTS, type Joint, type Motion, mix, PACE, type Pose, poseOf, type Stance } from './pose'

const CARRIED = { height: 1.47, aside: 0.16 }
const CLIMB_PACE = 5
const BLEND_SECONDS = 0.22
// To set off, to stop, and to go from a walk to a run.
const GAIT_SECONDS = 0.25
const FALL_SECONDS = 0.45
const STRIKE_SECONDS = 0.45
// Beyond this between two frames, someone did not walk there.
const JUMP = 1.5
// How fast a body follows the way it faces.
const TURN_RATE = 14

type Look = SpecialistKind | GuardKind

const isGuard = (kind: Look): kind is GuardKind => kind === 'sentry' || kind === 'patroller' || kind === 'officer'

export const modelOf = (kind: Look, era: MissionJson['era']) => {
  if (!isGuard(kind)) return inEra(kind, era)
  return `${kind === 'officer' ? 'officer' : 'guard'}-${era}`
}

// How far down the joint, then half the width and half the depth.
const ROPES: [Joint, number, number, number][] = [
  ['torso', -0.26, 0.25, 0.18],
  ['torso', -0.12, 0.23, 0.18],
  ['forearm-left', 0.24, 0.065, 0.065],
  ['forearm-right', 0.24, 0.065, 0.065],
  ['shin-left', 0.26, 0.09, 0.09],
  ['shin-right', 0.26, 0.09, 0.09],
]

const ropeAround = ([, along, width, depth]: (typeof ROPES)[number]): THREE.Mesh => {
  const rope = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.06, 10), new THREE.MeshStandardMaterial({ color: 0xe08a2e }))
  rope.scale.set(width, 1, depth)
  rope.position.y = -along
  return rope
}

const smooth = (t: number) => t * t * (3 - 2 * t)

const approach = (from: number, to: number, step: number) => from + THREE.MathUtils.clamp(to - from, -step, step)

export class Figure {
  readonly group = new THREE.Group()
  private readonly posture = new THREE.Group()
  private readonly joints = new Map<Joint, THREE.Object3D>()
  private ropes: THREE.Mesh[] = []
  private isTied = false
  private rifle: THREE.Object3D | undefined
  private pistol: THREE.Object3D | undefined
  private knife: THREE.Object3D | undefined
  private readonly materials: THREE.Material[] = []
  private readonly meshes: THREE.Mesh[] = []
  // Plain, so that nobody takes a memory for a guard.
  private readonly memory = new THREE.MeshBasicMaterial({ color: 0x2f6fff, transparent: true })
  private opacity = 1
  private isMemory = false
  private model = ''
  private stance: Stance = 'stand'
  private shown: Pose | null = null
  // The pose left behind when the stance changed, and how long ago.
  private left: { pose: Pose; age: number } | null = null
  private phase = 0
  // How much they walk rather than stand, and run rather than walk, from 0 to 1.
  private walking = 0
  private running = 0
  private rest = 0
  private time: number | null = null
  private facing = 0
  private strikeUntil = 0
  private readonly soft: boolean

  constructor(
    kind: Look,
    private readonly era: MissionJson['era'],
    private readonly seed = Math.random() * 100,
  ) {
    this.soft = !isGuard(kind)
    this.group.add(this.posture)
    this.wear(kind)
  }

  // Also changes the outfit of someone who takes a uniform.
  wear(kind: Look): void {
    const model = modelOf(kind, this.era)
    if (model === this.model) return
    this.model = model
    void loadModel(model).then((shared) => {
      if (model === this.model) this.dress(shared.clone())
    })
  }

  private dress(model: THREE.Object3D): void {
    this.dispose()
    this.posture.clear()
    for (const joint of JOINTS) this.joints.set(joint, model.getObjectByName(joint)!)
    this.ropes = ROPES.map((rope) => {
      const mesh = ropeAround(rope)
      mesh.visible = this.isTied
      this.joints.get(rope[0])!.add(mesh)
      return mesh
    })
    for (const mesh of meshesOf(model)) {
      const material = (mesh.material as THREE.Material).clone()
      mesh.material = material
      mesh.castShadow = true
      this.materials.push(material)
      this.meshes.push(mesh)
    }
    this.rifle = model.getObjectByName('rifle')
    this.pistol = model.getObjectByName('pistol')
    this.knife = model.getObjectByName('knife')
    this.posture.add(model)
    this.applyOpacity()
  }

  tie(tied: boolean): void {
    this.isTied = tied
    for (const rope of this.ropes) rope.visible = tied
  }

  // A blow too quick for the rules to show.
  strike(): void {
    this.strikeUntil = (this.time ?? 0) + STRIKE_SECONDS
  }

  pose({ x, y, z, facing, moving }: Body, asked: Stance, running: boolean, time: number): void {
    const seconds = this.time === null ? 0 : Math.max(0, time - this.time)
    const first = this.time === null
    this.time = time
    const stance = time < this.strikeUntil && asked !== 'down' ? 'strike' : asked
    const gap = Math.hypot(x - this.group.position.x, y - this.group.position.z, z + this.lift(stance) - this.group.position.y)
    const change = first ? 1 : seconds / GAIT_SECONDS
    this.walking = approach(this.walking, moving ? 1 : 0, change)
    if (moving) this.running = approach(this.running, running ? 1 : 0, change)
    // Goes on while they set off, for a gesture to fade rather than stop short.
    this.rest = this.walking === 1 || stance !== 'stand' || this.isMemory ? 0 : this.rest + seconds
    const pace = THREE.MathUtils.lerp(PACE.walk, PACE.run, smooth(this.running))
    if (!first && gap < JUMP) this.phase += gap * (stance === 'climb' || stance === 'crawl' ? CLIMB_PACE : pace)
    this.facing = first || gap >= JUMP ? facing : this.facing + angleGap(facing, this.facing) * Math.min(1, seconds * TURN_RATE)
    this.group.position.set(x, z + this.lift(stance), y)
    this.group.rotation.y = Math.PI / 2 - this.facing + (stance === 'carried' ? Math.PI : 0)

    if (stance !== this.stance && this.shown) this.left = { pose: this.shown, age: 0 }
    this.stance = stance
    const pose = this.gaitPose({
      stance,
      phase: this.phase,
      time: time + this.seed,
      armed: this.rifle ? 'rifle' : 'pistol',
      soft: this.soft,
      rest: this.rest,
      seed: this.seed,
    })
    this.shown = pose
    if (this.left) this.blend(this.left, pose, seconds)
    this.show(pose)
  }

  private gaitPose(motion: Omit<Motion, 'gait'>): Pose {
    const { walking, running } = this
    if (walking === 0) return poseOf({ ...motion, gait: 'still' })
    const pose = poseOf({ ...motion, gait: running === 1 ? 'run' : 'walk' })
    if (running > 0 && running < 1) mix(pose, poseOf({ ...motion, gait: 'run' }), smooth(running))
    if (walking < 1) mix(pose, poseOf({ ...motion, gait: 'still' }), 1 - smooth(walking))
    return pose
  }

  private lift(stance: Stance): number {
    return stance === 'carried' ? CARRIED.height - HIP : 0
  }

  private blend(left: { pose: Pose; age: number }, pose: Pose, seconds: number): void {
    left.age += seconds
    const done = left.age / (this.stance === 'down' || this.stance === 'tied' ? FALL_SECONDS : BLEND_SECONDS)
    if (done >= 1) {
      this.left = null
      return
    }
    mix(pose, left.pose, 1 - smooth(done))
  }

  private show({ joints, height, pitch, roll, rifle }: Pose): void {
    for (const [joint, object] of this.joints) object.quaternion.copy(joints[joint])
    this.rifle?.position.copy(rifle.grip)
    this.rifle?.quaternion.copy(rifle.turn)
    if (this.rifle) this.rifle.visible = this.stance !== 'carried'
    if (this.pistol) this.pistol.visible = this.stance === 'aim'
    if (this.knife) this.knife.visible = this.stance === 'strike'
    // Turned around the hips, and centred on where they lie.
    this.posture.rotation.set(pitch, roll, 0)
    this.posture.position.set(this.stance === 'carried' ? CARRIED.aside : 0, height - HIP * Math.cos(pitch), -HIP * Math.sin(pitch))
  }

  // A guard out of sight, drawn where the team last saw them.
  fade(opacity: number, isMemory = false): void {
    if (opacity === this.opacity && isMemory === this.isMemory) return
    this.opacity = opacity
    this.isMemory = isMemory
    this.applyOpacity()
  }

  private applyOpacity(): void {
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
    for (const rope of this.ropes) rope.geometry.dispose()
    this.ropes = []
    this.materials.length = 0
    this.meshes.length = 0
    this.memory.dispose()
  }
}
