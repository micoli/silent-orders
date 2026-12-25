import * as THREE from 'three'
import { expect, it } from 'vitest'
import { HIP, JOINTS, type Motion, type Pose, poseOf, type Stance } from './pose'

const UPRIGHT: Stance[] = ['stand', 'ready', 'aim', 'hide', 'work', 'strike', 'talk', 'throw', 'carry', 'climb']
const LYING: Stance[] = ['crawl', 'carried', 'down']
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
