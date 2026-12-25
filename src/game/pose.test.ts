import * as THREE from 'three'
import { expect, it } from 'vitest'
import { HIP, JOINTS, type Motion, type Pose, poseOf, type Stance } from './pose'

const UPRIGHT: Stance[] = ['stand', 'ready', 'aim', 'hide', 'work', 'strike', 'talk', 'throw', 'carry', 'climb']
const LYING: Stance[] = ['crawl', 'carried', 'down', 'tied', 'struggle']
const motion = (stance: Stance, more: Partial<Motion> = {}): Motion => ({
  stance,
  gait: 'still',
  phase: 0,
  time: 0,
  armed: 'rifle',
  soft: false,
  ...more,
})

const lowestOf = ({ joints, height }: Pose, side: 'left' | 'right') => {
  const bone = (length: number, ...turns: THREE.Quaternion[]) =>
    turns.reduceRight((at, turn) => at.applyQuaternion(turn), new THREE.Vector3(0, -length, 0)).y
  const thigh = joints[`leg-${side}`]
  const knee = height + bone(0.39, thigh)
  return Math.min(knee - 0.07, knee + bone(0.38, thigh, joints[`shin-${side}`]) - 0.09)
}

it('gives every joint a turn in every stance', () => {
  for (const stance of [...UPRIGHT, ...LYING]) {
    for (const armed of ['rifle', 'pistol'] as const) {
      const { joints, height } = poseOf(motion(stance, { armed, phase: 2, time: 3 }))
      for (const joint of JOINTS) expect(joints[joint].length(), `${stance} ${joint}`).toBeCloseTo(1)
      expect(height).toBeGreaterThan(0)
      expect(height).toBeLessThanOrEqual(HIP + 0.01)
    }
  }
})

it('keeps a foot or a knee on the ground at every step', () => {
  for (const stance of UPRIGHT) {
    for (let phase = 0; phase < Math.PI * 2; phase += 0.3) {
      for (const soft of [true, false]) {
        const pose = poseOf(motion(stance, { gait: 'walk', phase, soft }))
        expect(Math.min(lowestOf(pose, 'left'), lowestOf(pose, 'right')), `${stance} ${phase}`).toBeCloseTo(0, 1)
      }
    }
  }
})

const crawling = Array.from({ length: 40 }, (_, step) => poseOf(motion('crawl', { gait: 'walk', phase: (step / 40) * Math.PI * 2 })))
const degrees = THREE.MathUtils.radToDeg

it('crawls within what hips, knees and a spine can do', () => {
  for (const { joints } of crawling) {
    for (const side of ['left', 'right'] as const) {
      const hip = joints[`leg-${side}`]
      const thigh = new THREE.Vector3(0, -1, 0).applyQuaternion(hip)
      const outwards = side === 'left' ? 1 : -1
      const flexion = degrees(Math.atan2(thigh.z, -thigh.y))
      const abduction = degrees(Math.asin(thigh.x * outwards))
      const rotation = degrees(2 * Math.atan2(hip.y, hip.w)) * outwards
      const knee = degrees(2 * Math.atan2(joints[`shin-${side}`].x, joints[`shin-${side}`].w))
      const said = `${side} ${[flexion, abduction, rotation, knee].map(Math.round)}`
      expect(flexion, said).toBeGreaterThan(-20)
      expect(flexion, said).toBeLessThan(120)
      expect(abduction, said).toBeGreaterThan(-20)
      expect(abduction, said).toBeLessThan(50)
      expect(rotation, said).toBeGreaterThan(-35)
      expect(rotation, said).toBeLessThan(60)
      expect(knee, said).toBeGreaterThanOrEqual(0)
      expect(knee, said).toBeLessThan(135)
    }
    expect(Math.abs(degrees(2 * Math.atan2(joints.torso.y, joints.torso.w)))).toBeLessThan(45)
  }
})

it('crawls with knees and ankles on the ground, never through it', () => {
  for (const { joints, height, pitch, roll } of crawling) {
    const lying = new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, roll, 0))
    for (const side of ['left', 'right'] as const) {
      const thigh = lying.clone().multiply(joints[`leg-${side}`])
      const hip = new THREE.Vector3(side === 'left' ? 0.092 : -0.092, 0, 0).applyQuaternion(lying)
      const knee = hip.add(new THREE.Vector3(0, -0.39, 0).applyQuaternion(thigh))
      const ankle = knee.clone().add(new THREE.Vector3(0, -0.38, 0).applyQuaternion(thigh.multiply(joints[`shin-${side}`])))
      for (const { y } of [knee, ankle]) {
        expect(height + y).toBeGreaterThan(0.05)
        expect(height + y).toBeLessThan(0.16)
      }
    }
  }
})
