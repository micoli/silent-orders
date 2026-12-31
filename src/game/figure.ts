import * as THREE from 'three'
import { angleGap } from '../shared/geometry/angle'
import type { Faction, GuardKind, MissionJson, SpecialistKind, WardLook } from '../shared/mission/schema'
import type { Body } from '../shared/world/body'
import { inEra } from './eras'
import { Fading } from './fading'
import { loadModel } from './models'
import { GEAR, HIP, JOINTS, type Joint, type Motion, mix, PACE, type Pose, poseOf, postureOf, type Stance } from './pose'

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

export type PasserLook = 'passer-coat' | 'passer-dress' | 'passer-worker'
export type Look = SpecialistKind | GuardKind | WardLook | PasserLook

const isGuard = (kind: Look): kind is GuardKind => kind === 'sentry' || kind === 'patroller' || kind === 'officer'

// The faction and the suit of a guard only show in 2350.
export const modelOf = (kind: Look, era: MissionJson['era'], faction: Faction = 'alliance', suited = false) => {
  if (!isGuard(kind)) return inEra(kind, era)
  const rank = kind === 'officer' ? 'officer' : 'guard'
  if (era !== '2350') return `${rank}-${era}`
  return `${rank}-${faction}${suited ? '-suit' : ''}-${era}`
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

// Around the head, over the mouth: how far above the neck, then half the width and half the depth.
const GAG = { above: 0.08, width: 0.102, depth: 0.114 }
// Over a closed helmet, which hides the mouth.
const HELMET_GAG = { above: 0.12, width: 0.224, depth: 0.242 }

const gagAround = ({ above, width, depth }: typeof GAG): THREE.Mesh => {
  const gag = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.045, 12), new THREE.MeshStandardMaterial({ color: 0xe8e2d0 }))
  gag.scale.set(width, 1, depth)
  gag.position.y = above
  return gag
}

const smooth = (t: number) => t * t * (3 - 2 * t)

const approach = (from: number, to: number, step: number) => from + THREE.MathUtils.clamp(to - from, -step, step)

export class Figure {
  readonly group = new THREE.Group()
  private readonly posture = new THREE.Group()
  private readonly joints = new Map<Joint, THREE.Object3D>()
  private ropes: THREE.Mesh[] = []
  private gag: THREE.Mesh | null = null
  private kind: Look | null = null
  private isSuited = false
  private isTied = false
  private isGagged = false
  private rifle: THREE.Object3D | undefined
  private pistol: THREE.Object3D | undefined
  private knife: THREE.Object3D | undefined
  private readonly fading = new Fading()
  private isMemory = false
  private model = ''
  private stance: Stance = 'stand'
  private shown: Pose | null = null
  // The pose left behind when the stance changed, and how long ago.
  private left: { pose: Pose; age: number } | null = null
  private phase = 0
  stride = 1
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
    private readonly faction?: Faction,
    suited = false,
  ) {
    this.soft = !isGuard(kind) && !kind.startsWith('passer')
    this.group.add(this.posture)
    this.wear(kind, suited)
  }

  // Also changes the outfit of someone who takes a uniform, or a guard who puts on a suit.
  wear(kind: Look, suited = false): void {
    if (kind === this.kind && suited === this.isSuited) return
    this.kind = kind
    this.isSuited = suited
    const model = modelOf(kind, this.era, this.faction, suited)
    if (model === this.model) return
    this.model = model
    void loadModel(model).then((shared) => {
      if (model === this.model) this.dress(shared.clone())
    })
  }

  private dress(model: THREE.Object3D): void {
    this.dispose()
    this.posture.clear()
    this.fading.dress(model)
    for (const joint of JOINTS) this.joints.set(joint, model.getObjectByName(joint)!)
    this.ropes = ROPES.map((rope) => {
      const mesh = ropeAround(rope)
      mesh.visible = this.isTied
      this.joints.get(rope[0])!.add(mesh)
      return mesh
    })
    this.gag = gagAround(this.era === '2350' && this.isSuited ? HELMET_GAG : GAG)
    this.gag.visible = this.isGagged
    this.joints.get('head')!.add(this.gag)
    this.rifle = model.getObjectByName('rifle')
    this.pistol = model.getObjectByName('pistol')
    this.knife = model.getObjectByName('knife')
    this.posture.add(model)
  }

  tie(tied: boolean, gagged: boolean): void {
    this.isTied = tied
    this.isGagged = gagged
    if (this.gag) this.gag.visible = gagged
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
    if (!first && gap < JUMP) this.phase += gap * (stance === 'climb' || stance === 'crawl' ? CLIMB_PACE : pace * this.stride)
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

  private show(pose: Pose): void {
    const { joints, rifle } = pose
    for (const [joint, object] of this.joints) object.quaternion.copy(joints[joint])
    this.rifle?.position.copy(rifle.grip)
    this.rifle?.quaternion.copy(rifle.turn)
    if (this.rifle) this.rifle.visible = GEAR.rifle(this.stance)
    if (this.pistol) this.pistol.visible = GEAR.pistol(this.stance)
    if (this.knife) this.knife.visible = GEAR.knife(this.stance)
    const { position, turn } = postureOf(pose)
    this.posture.quaternion.copy(turn)
    this.posture.position.copy(position)
    if (this.stance === 'carried') this.posture.position.x = CARRIED.aside
  }

  // A guard out of sight, drawn where the team last saw them.
  fade(opacity: number, isMemory = false): void {
    this.isMemory = isMemory
    this.fading.fade(opacity, isMemory)
  }

  dispose(): void {
    for (const rope of this.ropes) rope.geometry.dispose()
    this.ropes = []
    this.gag?.geometry.dispose()
    this.gag = null
    this.fading.dispose()
  }
}
