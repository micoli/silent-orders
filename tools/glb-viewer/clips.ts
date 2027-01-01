import * as THREE from 'three'
import { SWAYS } from '../../src/game/beasts'
import { DOG_JOINTS, DOG_STANCES, type DogStance, dogPoseOf } from '../../src/game/dogPose'
import { type Gait, GEAR, JOINTS, type Motion, poseOf, postureOf, type Stance } from '../../src/game/pose'

export const POSTURE = 'posture'

const FRAMES_PER_SECOND = 24
// Long enough to see several of the gestures made at rest.
const STILL_SECONDS = 32
const STEPS_SECONDS: Record<Exclude<Gait, 'still'>, number> = { walk: 1, run: 0.7 }

const STILL: Stance[] = [
  'stand',
  'ready',
  'aim',
  'hide',
  'work',
  'strike',
  'talk',
  'throw',
  'drive',
  'sit',
  'carry',
  'down',
  'tied',
  'struggle',
]
const WALKED: Stance[] = ['stand', 'ready', 'aim', 'talk', 'carry', 'crawl', 'climb', 'carried']
const RUN: Stance[] = ['stand', 'ready', 'aim', 'carry']

const MOVES: [Stance, Gait][] = [
  ...STILL.map((stance): [Stance, Gait] => [stance, 'still']),
  ...WALKED.map((stance): [Stance, Gait] => [stance, 'walk']),
  ...RUN.map((stance): [Stance, Gait] => [stance, 'run']),
]

const timesOf = (seconds: number) => {
  const frames = Math.round(seconds * FRAMES_PER_SECOND)
  return Array.from({ length: frames + 1 }, (_, i) => (i / frames) * seconds)
}

const turns = (node: string, times: number[], values: THREE.Quaternion[]) =>
  new THREE.QuaternionKeyframeTrack(
    `${node}.quaternion`,
    times,
    values.flatMap((value) => value.toArray()),
  )

const moves = (node: string, times: number[], values: THREE.Vector3[]) =>
  new THREE.VectorKeyframeTrack(
    `${node}.position`,
    times,
    values.flatMap((value) => value.toArray()),
  )

const personClip = (stance: Stance, gait: Gait, model: THREE.Object3D, soft: boolean): THREE.AnimationClip => {
  const seconds = gait === 'still' ? STILL_SECONDS : STEPS_SECONDS[gait]
  const times = timesOf(seconds)
  const armed: Motion['armed'] = model.getObjectByName('rifle') ? 'rifle' : 'pistol'
  const poses = times.map((time) =>
    poseOf({
      stance,
      gait,
      phase: gait === 'still' ? 0 : (time / seconds) * 2 * Math.PI,
      // Breathing would jump at every turn of so short a loop.
      time: gait === 'still' ? time : 0,
      armed,
      soft,
      rest: gait === 'still' ? time : 0,
      seed: 0,
    }),
  )
  const postures = poses.map(postureOf)
  const tracks: THREE.KeyframeTrack[] = [
    moves(
      POSTURE,
      times,
      postures.map(({ position }) => position),
    ),
    turns(
      POSTURE,
      times,
      postures.map(({ turn }) => turn),
    ),
    ...JOINTS.map((joint) =>
      turns(
        joint,
        times,
        poses.map(({ joints }) => joints[joint]),
      ),
    ),
  ]
  if (armed === 'rifle') {
    tracks.push(
      moves(
        'rifle',
        times,
        poses.map(({ rifle }) => rifle.grip),
      ),
      turns(
        'rifle',
        times,
        poses.map(({ rifle }) => rifle.turn),
      ),
    )
  }
  for (const [item, isShown] of Object.entries(GEAR)) {
    if (model.getObjectByName(item)) tracks.push(new THREE.BooleanKeyframeTrack(`${item}.visible`, [0], [isShown(stance)]))
  }
  const name = gait === 'still' ? stance : `${stance}-${gait}`
  return new THREE.AnimationClip(name, seconds, tracks)
}

const beastClip = (): THREE.AnimationClip => {
  const times = timesOf(STILL_SECONDS)
  const tracks = Object.entries(SWAYS).map(([joint, sway]) =>
    turns(
      joint,
      times,
      times.map((time) => new THREE.Quaternion().setFromEuler(new THREE.Euler(...sway(time)))),
    ),
  )
  return new THREE.AnimationClip('sway', STILL_SECONDS, tracks)
}

const dogClip = (stance: DogStance): THREE.AnimationClip => {
  const times = timesOf(STILL_SECONDS)
  const poses = times.map((time) => dogPoseOf(stance, time))
  const turned = (turn: readonly [number, number, number]) => new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn))
  return new THREE.AnimationClip(stance, STILL_SECONDS, [
    moves(
      'body',
      times,
      poses.map(({ body }) => new THREE.Vector3(0, body.y, body.z)),
    ),
    turns(
      'body',
      times,
      poses.map(({ body }) => turned([0, 0, body.roll])),
    ),
    ...DOG_JOINTS.map((joint) =>
      turns(
        joint,
        times,
        poses.map(({ joints }) => turned(joints[joint])),
      ),
    ),
  ])
}

// The game moves its models in code, so the clips are sampled from that code.
export const clipsOf = (key: string, model: THREE.Object3D): THREE.AnimationClip[] => {
  if (JOINTS.every((joint) => model.getObjectByName(joint))) {
    const soft = !/^(guard|officer)-/.test(key)
    return MOVES.map(([stance, gait]) => personClip(stance, gait, model, soft))
  }
  if (['body', ...DOG_JOINTS].every((joint) => model.getObjectByName(joint))) return DOG_STANCES.map(dogClip)
  if (Object.keys(SWAYS).every((joint) => model.getObjectByName(joint))) return [beastClip()]
  return []
}
