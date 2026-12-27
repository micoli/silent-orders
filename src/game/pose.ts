import * as THREE from 'three'

export type Stance =
  | 'stand'
  // Rifle down but ready, looking for someone.
  | 'ready'
  | 'aim'
  | 'hide'
  | 'work'
  | 'strike'
  | 'talk'
  | 'throw'
  | 'crawl'
  | 'climb'
  // In a vehicle, at the wheel or not.
  | 'drive'
  | 'sit'
  | 'carry'
  | 'carried'
  | 'down'
  | 'tied'
  // Tied and awake.
  | 'struggle'

export type Gait = 'still' | 'walk' | 'run'

type Side = 'left' | 'right'
export type Joint = 'torso' | 'head' | `${'arm' | 'forearm' | 'leg' | 'shin' | 'foot'}-${Side}`

type Angles = readonly [number, number, number]

export interface Pose {
  joints: Record<Joint, THREE.Quaternion>
  // Of the hips above the ground.
  height: number
  // Turns the whole body, from upright to lying on its front.
  pitch: number
  // Turns the hips around the length of the body, belly to the left.
  roll: number
  rifle: { grip: THREE.Vector3; turn: THREE.Quaternion }
}

export interface Motion {
  stance: Stance
  gait: Gait
  // Of the step, in radians, two steps to a turn.
  phase: number
  time: number
  armed: 'rifle' | 'pistol'
  // Specialists tread softly, guards walk upright.
  soft: boolean
  // Seconds spent standing without a thing to do.
  rest: number
  // Tells people apart, so that they do not all fidget together.
  seed: number
}

// Lengths of `tools/props/models/people.ts`.
export const HIP = 0.86
const THIGH = 0.39
const SHIN = 0.38
const SOLE = 0.09
const UPPER_ARM = 0.28
const FOREARM = 0.31
const SHOULDER = { x: 0.222, y: 0.46 }
const HIP_ASIDE = 0.092
const WAIST = 0.04

export const JOINTS: Joint[] = [
  'torso',
  'head',
  ...(['left', 'right'] as const).flatMap((side) =>
    (['arm', 'forearm', 'leg', 'shin', 'foot'] as const).map((part) => `${part}-${side}` as const),
  ),
]

const { sin, cos, max, sqrt, PI } = Math
const { clamp, lerp, smoothstep } = THREE.MathUtils
const FRONT = new THREE.Vector3(0, 0, 1)
// Left is on +x for who looks to +z.
const signOf = (side: Side) => (side === 'left' ? 1 : -1)
const turned = ([x, y, z]: Angles) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ'))
const at = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)

// No closer to the shoulder, which an elbow could not fold to.
const NEAREST_HAND = 0.16

// Bends an arm so that its hand gets to a point given from the waist, the elbow swung outwards by `out`.
const reach = (side: Side, point: THREE.Vector3, out = 0.4) => {
  const gap = point.clone().sub(at(signOf(side) * SHOULDER.x, SHOULDER.y, 0))
  const length = clamp(gap.length(), NEAREST_HAND, UPPER_ARM + FOREARM - 0.002)
  const bend = PI - Math.acos((UPPER_ARM ** 2 + FOREARM ** 2 - length ** 2) / (2 * UPPER_ARM * FOREARM))
  const hand = at(0, -UPPER_ARM - FOREARM * cos(bend), FOREARM * sin(bend)).normalize()
  const towards = gap.normalize()
  const arm = new THREE.Quaternion().setFromAxisAngle(towards, -signOf(side) * out)
  arm.multiply(new THREE.Quaternion().setFromUnitVectors(hand, towards))
  return { arm, forearm: turned([-bend, 0, 0]) }
}

class Draft implements Pose {
  joints = Object.fromEntries(JOINTS.map((joint) => [joint, new THREE.Quaternion()])) as Pose['joints']
  height = HIP
  pitch = 0
  roll = 0
  rifle = { grip: at(0, 0, 0), turn: new THREE.Quaternion() }
  private readonly bends = { left: [0, 0], right: [0, 0] }

  turn(joint: Joint, x: number, y = 0, z = 0): this {
    this.joints[joint] = turned([x, y, z])
    return this
  }

  // A thigh lifts to the front, a knee bends to the back, and the sole stays level unless told otherwise.
  leg(side: Side, thigh: number, knee: number, { heel = 0, apart = 0.03 } = {}): this {
    this.bends[side] = [thigh, knee]
    return this.turn(`leg-${side}`, -thigh, 0, signOf(side) * apart)
      .turn(`shin-${side}`, knee)
      .turn(`foot-${side}`, thigh - knee + heel)
  }

  // Lowers the hips until the lowest foot, or the lowest knee, is on the ground. `blur` rounds the moment the weight changes legs.
  settle(lift = 0, blur = 0): this {
    const [left, right] = Object.values(this.bends).map(([thigh, knee]) => {
      const bent = THIGH * cos(thigh!)
      return max(bent + 0.07, bent + SHIN * cos(thigh! - knee!) + SOLE)
    }) as [number, number]
    this.height = (left + right + Math.hypot(left - right, blur)) / 2 + lift
    return this
  }

  hand(side: Side, x: number, y: number, z: number, out?: number): this {
    const { arm, forearm } = reach(side, at(x, y, z), out)
    this.joints[`arm-${side}`] = arm
    this.joints[`forearm-${side}`] = forearm
    return this
  }

  // Moves a hand part of the way to a point, from 0 to 1.
  bring(side: Side, t: number, x: number, y: number, z: number, out?: number): this {
    const { arm, forearm } = reach(side, at(x, y, z), out)
    this.joints[`arm-${side}`].slerp(arm, t)
    this.joints[`forearm-${side}`].slerp(forearm, t)
    return this
  }

  // Turns a joint further than it is.
  add(joint: Joint, x: number, y = 0, z = 0): this {
    this.joints[joint].multiply(turned([x, y, z]))
    return this
  }

  arm(side: Side, forward: number, bend: number, apart = 0.1): this {
    return this.turn(`arm-${side}`, -forward, 0, signOf(side) * apart).turn(`forearm-${side}`, -bend)
  }

  // Both hands on the rifle.
  hold(grip: Angles, towards: Angles, out = 0.5): this {
    const [x, y, z] = grip
    const barrel = at(...towards).normalize()
    this.rifle = { grip: at(x, y, z), turn: new THREE.Quaternion().setFromUnitVectors(FRONT, barrel) }
    const fore = at(x, y, z).addScaledVector(barrel, 0.27)
    return this.hand('right', x, y - 0.04, z - 0.02, out).hand('left', fore.x, fore.y - 0.02, fore.z, 0.2)
  }
}

const GAITS = {
  walk: { swing: 0.42, lift: 0.75, knee: 0.1, lean: 0.05, arms: 0.45, bend: 0.25, twist: 0.08, hips: 0.07 },
  run: { swing: 0.8, lift: 1.5, knee: 0.3, lean: 0.24, arms: 0.85, bend: 1.45, twist: 0.16, hips: 0.11 },
}
const WEIGHT_BLUR = 0.03
const SOFT = { crouch: 0.32, lean: 0.17 }

const step = (draft: Draft, { gait, phase, time, soft }: Motion): Draft => {
  const crouch = soft ? SOFT.crouch : 0
  if (gait === 'still') {
    const breath = sin(time * 1.7) * 0.014
    const bent = crouch * 0.6
    // The weight goes from one leg to the other, and the knee without it gives way.
    const sway = Math.tanh(sin(time * 0.4) * 3)
    const [left, right] = [(1 - sway) / 2, (1 + sway) / 2]
    draft
      .leg('left', bent + 0.03 + left * 0.1, bent * 2 + 0.02 + left * 0.2, { apart: 0.09 })
      .leg('right', bent - 0.05 + right * 0.1, bent * 2 + 0.02 + right * 0.2, { apart: 0.09 })
    return draft
      .turn('torso', breath + (soft ? 0.1 : 0.01), 0, -sway * 0.025)
      .turn('head', -breath - (soft ? 0.08 : 0), sin(time * 0.45) * 0.3)
      .settle(0, WEIGHT_BLUR / 3)
  }
  const { swing, lift, knee, lean, twist, hips } = GAITS[gait]
  for (const side of ['left', 'right'] as const) {
    const own = phase + (side === 'left' ? 0 : PI)
    const passing = max(0, cos(own)) ** 2
    const pushing = max(0, -sin(own) - 0.3) ** 2 / 0.7
    const striking = max(0, sin(own) - 0.4) ** 2 * 0.8
    draft.leg(side, sin(own) * swing + crouch + lean * 0.4, knee + crouch * 1.6 + lift * passing, { heel: pushing * 0.7 - striking })
  }
  // The hip goes forward with its leg and the opposite shoulder with its arm, the head staying on the way ahead.
  const pelvis = -sin(phase) * hips
  const shoulders = sin(phase) * twist
  draft.roll = pelvis
  const bow = lean + (soft ? SOFT.lean : 0)
  return draft
    .turn('torso', bow, shoulders - pelvis, cos(phase) * 0.03)
    .turn('head', -bow * 0.8, -shoulders)
    .settle(gait === 'run' ? cos(phase) ** 2 * 0.07 : 0, WEIGHT_BLUR)
}

const swingArms = (draft: Draft, { gait, phase, time, soft }: Motion): Draft => {
  if (gait === 'still') {
    const sway = sin(time * 1.7) * 0.02
    const bend = soft ? 0.55 : 0.18
    return draft.arm('left', 0.05 + sway, bend, 0.13).arm('right', 0.05 + sway, bend, 0.13)
  }
  const { arms, bend } = GAITS[gait]
  const more = soft ? 0.5 : 0
  // The elbow folds as the hand comes forward.
  for (const side of ['left', 'right'] as const) {
    const forward = -sin(phase) * signOf(side)
    draft.arm(side, forward * arms, bend + more + max(0, forward) ** 2 * 0.45)
  }
  return draft
}

type Gesture = (draft: Draft, amount: number, time: number) => Draft

const rollNeck: Gesture = (draft, amount, time) => draft.add('head', amount * 0.12, 0, amount * sin(time * 2.6) * 0.3)
const lookBack: Gesture = (draft, amount) => draft.add('torso', 0, amount * 0.25).add('head', 0, amount * 0.6)
const stretch: Gesture = (draft, amount) => draft.add('torso', -amount * 0.16).add('head', -amount * 0.18)
const checkWatch: Gesture = (draft, amount) => draft.bring('left', amount, 0.04, 0.3, 0.3, 0.9).add('head', amount * 0.4, amount * 0.12)
const scratchNape: Gesture = (draft, amount, time) =>
  draft.bring('right', amount, -0.15, 0.69 + sin(time * 14) * 0.015, -0.035, -0.5).add('head', amount * 0.22, amount * 0.12)
const wipeBrow: Gesture = (draft, amount, time) =>
  draft.bring('left', amount, 0.03 + sin(time * 4) * 0.05, 0.66, 0.25, 0.9).add('head', amount * 0.1)
const heftRifle: Gesture = (draft, amount) => {
  const { grip } = draft.rifle
  const lift = amount * 0.06
  grip.y += lift
  for (const side of ['left', 'right'] as const) draft.add(`arm-${side}`, -lift * 1.6).add(`forearm-${side}`, -lift * 1.2)
  return draft.add('torso', -amount * 0.05)
}

const GESTURES = {
  pistol: [rollNeck, checkWatch, stretch, scratchNape, lookBack, wipeBrow],
  // One hand always keeps the rifle.
  rifle: [rollNeck, heftRifle, lookBack, wipeBrow, stretch],
}
const GESTURE_EVERY = 8
const GESTURE_SECONDS = 2.6
const GESTURE_EASE = 0.7

const chance = (seed: number): number => THREE.MathUtils.euclideanModulo(sin(seed * 12.9898) * 43758.5453, 1)

// Now and then, someone with nothing to do makes a small gesture.
const fidget = (draft: Draft, { gait, armed, rest, seed, time }: Motion): Draft => {
  if (gait !== 'still') return draft
  const turn = Math.floor(rest / GESTURE_EVERY)
  const start = 2 + chance(seed + turn) * (GESTURE_EVERY - GESTURE_SECONDS - 2)
  const since = rest - turn * GESTURE_EVERY - start
  if (since <= 0 || since >= GESTURE_SECONDS) return draft
  const amount = smoothstep(since, 0, GESTURE_EASE) * (1 - smoothstep(since, GESTURE_SECONDS - GESTURE_EASE, GESTURE_SECONDS))
  const known = GESTURES[armed]
  return known[Math.floor(chance(seed + turn + 0.5) * known.length)]!(draft, amount, time)
}

const aim = (draft: Draft, { armed }: Motion): Draft => {
  // The barrel stays on its mark while the legs go.
  draft.roll = 0
  draft.turn('head', 0.05, 0, armed === 'rifle' ? -0.12 : 0)
  if (armed === 'rifle') return draft.hold([-0.12, 0.5, 0.2], [0.02, 0, 1], 0.9)
  return draft.hand('right', -0.04, 0.47, 0.5).hand('left', -0.01, 0.43, 0.48)
}

const kneel = (draft: Draft): Draft => draft.leg('left', 1.5, 1.55, { apart: 0.12 }).leg('right', -0.12, 1.5, { heel: -0.6 }).settle()

// Lying down, places are given from the hips: x to the left, y ahead and z to the ground.
interface Limb {
  upper: 'arm' | 'leg'
  lower: 'forearm' | 'shin'
  lengths: readonly [number, number]
  // How far from the ground the skin keeps the knee or the elbow.
  thick: number
}
const LEG: Limb = { upper: 'leg', lower: 'shin', lengths: [THIGH, SHIN], thick: 0.068 }
const ARM: Limb = { upper: 'arm', lower: 'forearm', lengths: [UPPER_ARM, FOREARM], thick: 0.055 }

// Bends a limb from its root to a point, the knee or the elbow as low as the ground lets it, and outwards for the rest.
const lay = (draft: Draft, side: Side, limb: Limb, trunk: THREE.Quaternion, root: THREE.Vector3, end: THREE.Vector3): void => {
  const [upper, lower] = limb.lengths
  const isLeg = limb === LEG
  const axis = end.clone().sub(root)
  const length = clamp(axis.length(), 0.2, upper + lower - 0.002)
  axis.normalize()
  const along = (upper ** 2 - lower ** 2 + length ** 2) / (2 * length)
  const off = sqrt(upper ** 2 - along ** 2)
  const down = at(0, 0, 1).addScaledVector(axis, -axis.z).normalize()
  const outwards = new THREE.Vector3().crossVectors(axis, down).multiplyScalar(isLeg ? -signOf(side) : signOf(side))
  const low = clamp((draft.height - limb.thick - root.z - axis.z * along) / (off * down.z), -1, 1)
  const cap = down.multiplyScalar(low).addScaledVector(outwards, sqrt(1 - low ** 2))
  const back = axis.clone().multiplyScalar(-along).addScaledVector(cap, -off).normalize()
  const front = cap
    .addScaledVector(back, -cap.dot(back))
    .normalize()
    .multiplyScalar(isLeg ? 1 : -1)
  const aside = new THREE.Vector3().crossVectors(back, front)
  const turn = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(aside, back, front))
  draft.joints[`${limb.upper}-${side}`] = trunk.clone().invert().multiply(turn)
  const bend = PI - Math.acos((upper ** 2 + lower ** 2 - length ** 2) / (2 * upper * lower))
  draft.turn(`${limb.lower}-${side}`, isLeg ? bend : -bend)
}

const DRAW = 0.2
const PUSH = 0.34
// How far a limb is drawn up: quickly forward, then pushing while the body passes over it, then left to trail.
const drawnAt = (phase: number): number => {
  const turn = THREE.MathUtils.euclideanModulo(phase / (2 * PI), 1)
  if (turn < DRAW) return smoothstep(turn / DRAW, 0, 1)
  const pushed = clamp((turn - DRAW) / PUSH, 0, 1)
  return 1 - lerp(pushed, smoothstep(pushed, 0, 1), 0.5)
}

// The hips roll away from the leg drawn up, which no hip could bring that far flat on its belly.
const crawl = (draft: Draft, { gait, phase, time }: Motion): Draft => {
  const drawn = { left: drawnAt(phase), right: drawnAt(phase + PI) }
  const lean = sin((drawn.left * PI) / 2) - sin((drawn.right * PI) / 2)
  draft.pitch = PI / 2
  draft.roll = lean * 0.64
  draft.height = 0.14 + Math.abs(lean) * 0.045
  draft
    .turn('torso', -0.2 + sin(time * 1.7) * 0.01, -draft.roll * 0.8, -lean * 0.12)
    .turn('head', -0.7, gait === 'still' ? sin(time * 0.6) * 0.35 : 0, lean * 0.1)
  const hips = turned([0, draft.roll, 0])
  const chest = hips.clone().multiply(draft.joints.torso)
  for (const side of ['left', 'right'] as const) {
    const sign = signOf(side)
    const up = drawn[side]
    const ankle = at(sign * lerp(0.13, 0.2, up), lerp(-0.766, -0.34, up), draft.height - lerp(0.1, 0.065, up))
    lay(draft, side, LEG, hips, at(sign * HIP_ASIDE, 0, 0).applyQuaternion(hips), ankle)
    draft.turn(`foot-${side}`, lerp(0.95, 0.45, up))
    const reached = drawn[side === 'left' ? 'right' : 'left']
    const shoulder = at(sign * SHOULDER.x, SHOULDER.y, 0)
      .applyQuaternion(chest)
      .add(at(0, WAIST, 0))
    lay(draft, side, ARM, chest, shoulder, at(sign * lerp(0.2, 0.24, reached), lerp(0.62, 1, reached), draft.height - 0.05))
  }
  return draft
}

const climb = (draft: Draft, { phase }: Motion): Draft => {
  for (const side of ['left', 'right'] as const) {
    const up = sin(phase) * signOf(side)
    draft.hand(side, signOf(side) * 0.17, 0.62 + up * 0.16, 0.32).leg(side, 0.75 + up * 0.45, 1.3 + up * 0.5)
  }
  return draft.turn('torso', 0.08).turn('head', -0.35).settle()
}

// The hips rest on the seat, from which the height is given.
const sit = (draft: Draft, { time }: Motion): Draft => {
  draft.leg('left', 1.45, 1.3, { apart: 0.1 }).leg('right', 1.45, 1.3, { apart: 0.1 })
  draft.height = 0.1
  return draft.turn('torso', 0.02 + sin(time * 1.7) * 0.01)
}

// On their back, wrists and ankles together, `effort` being how much they fight the ropes.
const bound = (draft: Draft, time: number, effort: number): Draft => {
  const heave = max(0, sin(time * 5)) * effort
  for (const side of ['left', 'right'] as const) {
    const sign = signOf(side)
    draft.leg(side, 0.12 + heave * 0.5, 0.2 + heave * 0.9, { apart: -0.08 }).hand(side, sign * 0.05, 0.1, 0.22 + heave * 0.04)
  }
  draft.height = 0.13
  draft.pitch = -PI / 2
  draft
    .turn('torso', 0.02 + heave * 0.25, sin(time * 3) * 0.12 * effort)
    .turn('head', 0.05 + heave * 0.3, 0.3 + sin(time * 4) * 0.4 * effort)
  draft.rifle = { grip: at(0.55, 0.2, -0.02), turn: turned([-1.4, 0.2, 0.1]) }
  return draft
}

const POSES: Record<Stance, (draft: Draft, motion: Motion) => Draft> = {
  stand: (draft, motion) => {
    step(draft, motion)
    if (motion.armed === 'rifle') return fidget(draft.hold([-0.13, 0.17, 0.2], [0.7, 0.5, 0.22]), motion)
    if (motion.soft || motion.gait !== 'still') return fidget(swingArms(draft, motion), motion)
    // An officer at rest.
    return fidget(draft.hand('left', 0.04, 0.02, -0.19, -0.5).hand('right', -0.04, 0.05, -0.2, -0.5), motion)
  },
  ready: (draft, motion) => {
    step(draft, { ...motion, soft: true })
    if (motion.armed === 'rifle') return draft.hold([-0.15, 0.26, 0.2], [0.18, -0.25, 1])
    return draft.hand('right', -0.08, 0.2, 0.36).hand('left', 0, 0.17, 0.34)
  },
  aim: (draft, motion) => aim(step(draft, motion).turn('torso', motion.gait === 'still' ? 0.04 : 0.14), motion),
  hide: (draft, { time }) => {
    const breath = sin(time * 1.6) * 0.015
    kneel(draft)
      .turn('torso', 0.3 + breath)
      .turn('head', -0.22, sin(time * 0.6) * 0.5)
    return draft.hand('left', 0.12, 0.14, 0.3).hand('right', -0.18, 0.06, 0.26)
  },
  work: (draft, { time }) => {
    kneel(draft).turn('torso', 0.45).turn('head', 0.1)
    return draft
      .hand('left', 0.09 + sin(time * 5) * 0.02, 0.12, 0.38 + cos(time * 5) * 0.03)
      .hand('right', -0.09, 0.14 + sin(time * 9) * 0.04, 0.38)
  },
  strike: (draft) =>
    draft
      .leg('left', 0.65, 0.75)
      .leg('right', -0.4, 0.35, { heel: 0.5 })
      .settle()
      .turn('torso', 0.3, 0.45)
      .turn('head', -0.2, -0.3)
      .hand('right', 0.02, 0.42, 0.52)
      .hand('left', 0.12, 0.5, 0.34),
  talk: (draft, motion) => {
    step(draft, { ...motion, soft: false }).turn('head', sin(motion.time * 2.3) * 0.08, sin(motion.time * 1.1) * 0.12)
    const { time } = motion
    return draft
      .hand('right', -0.24 + sin(time * 2.1) * 0.05, 0.27 + sin(time * 3.4) * 0.07, 0.32)
      .hand('left', 0.22, 0.12 + sin(time * 1.7) * 0.05, 0.26)
  },
  throw: (draft) =>
    draft
      .leg('left', 0.45, 0.35)
      .leg('right', -0.35, 0.25, { heel: 0.3 })
      .settle()
      .turn('torso', -0.12, -0.5)
      .turn('head', 0, 0.45)
      .hand('right', -0.32, 0.72, -0.16)
      .hand('left', 0.2, 0.45, 0.42),
  crawl,
  climb,
  drive: (draft, motion) => sit(draft, motion).hand('left', 0.18, 0.26, 0.42).hand('right', -0.18, 0.26, 0.42),
  sit: (draft, motion) => sit(draft, motion).hold([-0.13, 0.2, 0.22], [0.7, 0.5, 0.22]),
  carry: (draft, motion) => {
    step(draft, motion).turn('torso', 0.2, 0, 0.08)
    draft.hand('right', -0.2, 0.52, 0.27, 0.9)
    return motion.gait === 'still' ? draft.arm('left', 0.1, 0.3, 0.2) : draft.arm('left', -sin(motion.phase) * 0.4, 0.4, 0.2)
  },
  // Over a shoulder: the hips on it, the chest and arms hanging behind.
  carried: (draft, { phase }) => {
    const dangle = sin(phase) * 0.07
    draft.turn('torso', 2.3 + dangle).turn('head', 0.35)
    for (const side of ['left', 'right'] as const) {
      draft
        .arm(side, 2.4 + dangle, 0.15)
        .turn(`leg-${side}`, 0.15 - dangle)
        .turn(`shin-${side}`, 0.3)
        .turn(`foot-${side}`, 0.6)
    }
    return draft
  },
  down: (draft) => {
    draft.height = 0.13
    draft.pitch = -PI / 2
    draft.turn('torso', 0.02, 0.1).turn('head', 0.05, 0.7).turn('leg-left', -0.02, 0.3, 0.22).turn('shin-left', 0.05)
    draft.turn('leg-right', -0.35, -0.5, -0.2).turn('shin-right', 0.75).turn('foot-left', 0.5).turn('foot-right', 0.5)
    draft
      .turn('arm-left', 0.05, 0, 1.15)
      .turn('forearm-left', -0.1, 0, 0.6)
      .turn('arm-right', 0.05, 0, -0.55)
      .turn('forearm-right', -0.1, 0, 0.7)
    draft.rifle = { grip: at(0.42, 0.2, -0.02), turn: turned([-1.4, 0.2, 0.1]) }
    return draft
  },
  tied: (draft, { time }) => bound(draft, time, 0),
  struggle: (draft, { time }) => bound(draft, time, 1),
}

// Moves a pose towards another, from 0 to 1.
export const mix = (pose: Pose, other: Pose, t: number): void => {
  for (const joint of JOINTS) pose.joints[joint].slerp(other.joints[joint], t)
  pose.height = lerp(pose.height, other.height, t)
  pose.pitch = lerp(pose.pitch, other.pitch, t)
  pose.roll = lerp(pose.roll, other.roll, t)
  pose.rifle.grip.lerp(other.rifle.grip, t)
  pose.rifle.turn.slerp(other.rifle.turn, t)
}

export const poseOf = (motion: Motion): Pose => POSES[motion.stance](new Draft(), motion)

// How much of a turn of the steps a cell walked takes, so that feet do not slide.
export const PACE: Record<Gait, number> = { still: 0, walk: 4.9, run: 2.7 }

// The body turned around the hips, and centred on where they lie.
export const postureOf = ({ height, pitch, roll }: Pose) => ({
  position: at(0, height - HIP * cos(pitch), -HIP * sin(pitch)),
  turn: new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, roll, 0)),
})

export const GEAR = {
  rifle: (stance: Stance) => stance !== 'carried' && stance !== 'drive',
  pistol: (stance: Stance) => stance === 'aim',
  knife: (stance: Stance) => stance === 'strike',
}
