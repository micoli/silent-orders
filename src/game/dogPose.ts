export type DogStance = 'idle' | 'walk' | 'sit' | 'attack' | 'eat' | 'asleep'

export const DOG_STANCES: DogStance[] = ['idle', 'walk', 'sit', 'attack', 'eat', 'asleep']

// The joints of `tools/props/dog.ts`.
export const DOG_JOINTS = ['trunk', 'neck', 'jaw', 'tail', 'foreL', 'foreR', 'hindL', 'hindR', 'hockL', 'hockR'] as const

type Turn = readonly [x: number, y: number, z: number]

export interface DogPose {
  // Where the hips are, and how far the dog is rolled onto its side.
  body: { y: number; z: number; roll: number }
  joints: Record<(typeof DOG_JOINTS)[number], Turn>
}

const STANDING = { y: 0.47, z: -0.24, roll: 0 }
const { sin, max, PI } = Math

// A positive turn around X lowers what is ahead of the joint, and raises what is behind it.
const pitch = (x: number): Turn => [x, 0, 0]

const posed = (body: Partial<DogPose['body']>, joints: Partial<DogPose['joints']>): DogPose => ({
  body: { ...STANDING, ...body },
  joints: { ...(Object.fromEntries(DOG_JOINTS.map((joint) => [joint, pitch(0)])) as DogPose['joints']), ...joints },
})

const POSES: Record<DogStance, (time: number) => DogPose> = {
  idle: (time) =>
    posed(
      {},
      {
        trunk: pitch(sin(time * 2.4) * 0.012),
        neck: [sin(time * 2.4) * 0.03, sin(time * 0.7) ** 3 * 0.5, 0],
        jaw: pitch(0.12 + max(0, sin(time * 7)) * 0.08),
        tail: [0, sin(time * 2) * 0.15, 0],
      },
    ),
  walk: (time) => {
    const step = time * 9
    const swing = (offset: number) => sin(step + offset) * 0.42
    const bend = (offset: number) => max(0, -Math.cos(step + offset)) * 0.55
    return posed(
      { y: STANDING.y + Math.abs(sin(step)) * 0.015 },
      {
        neck: pitch(0.12 + sin(step * 2) * 0.04),
        jaw: pitch(0.12),
        tail: [0.25, sin(step) * 0.2, 0],
        foreL: pitch(swing(0)),
        foreR: pitch(swing(PI)),
        hindL: pitch(swing(PI)),
        hindR: pitch(swing(0)),
        hockL: pitch(bend(PI)),
        hockR: pitch(bend(0)),
      },
    )
  },
  sit: (time) =>
    posed(
      { y: 0.18 },
      {
        trunk: pitch(-0.63),
        neck: [0.5, sin(time * 0.6) ** 3 * 0.45, 0],
        jaw: pitch(0.14 + max(0, sin(time * 7)) * 0.08),
        tail: [1.4, sin(time * 1.7) * 0.25, 0],
        foreL: pitch(0.63),
        foreR: pitch(0.63),
        hindL: pitch(-0.94),
        hindR: pitch(-0.94),
        hockL: pitch(-0.63),
        hockR: pitch(-0.63),
      },
    ),
  // Reared up on its hind legs, one paw held out towards its target.
  attack: (time) => {
    const lunge = max(0, sin(time * 7)) ** 2
    return posed(
      { z: STANDING.z + lunge * 0.06 },
      {
        trunk: pitch(-PI / 4 + lunge * 0.08),
        neck: pitch(0.7 - lunge * 0.08),
        jaw: pitch(0.15 + lunge * 0.5),
        tail: [1.3, sin(time * 3) * 0.1, 0],
        foreR: pitch(-0.65 - lunge * 0.13),
        foreL: pitch(0.3),
        hindL: pitch(-0.12),
        hindR: pitch(0.18),
        hockL: pitch(0.1),
      },
    )
  },
  // Bowed over the ground, chewing and now and then tugging at it.
  eat: (time) => {
    const chew = max(0, sin(time * 11))
    const tug = sin(time * 2.1) ** 7
    return posed(
      {},
      {
        trunk: pitch(0.35),
        neck: [0.85 - chew * 0.07 - max(0, tug) * 0.12, tug * 0.35, 0],
        jaw: pitch(0.08 + chew * 0.4),
        tail: [0.5, sin(time * 5) * 0.35, 0],
        foreL: pitch(-1.2),
        foreR: pitch(-1.2),
      },
    )
  },
  asleep: (time) =>
    posed(
      { y: 0.14, roll: PI / 2 },
      {
        trunk: pitch(sin(time * 1.6) * 0.025),
        neck: [0.45, sin(time * 1.6) * 0.02, 0],
        tail: pitch(0.5),
        foreL: pitch(-0.75),
        foreR: pitch(-0.45),
        hindL: pitch(-0.5),
        hindR: pitch(-0.25),
        hockL: pitch(0.5),
        hockR: pitch(0.3),
      },
    ),
}

export const dogPoseOf = (stance: DogStance, time: number): DogPose => POSES[stance](time)
